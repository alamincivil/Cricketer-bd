import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { HISTORIC_MATCHES } from '../data/historicMatches';
import { useLanguage } from './LanguageContext';
import { useData } from './DataContext';
import { Language } from '../i18n/translations';
import {
  RadioScriptItem,
  buildLiveBulletinQueue,
  pickBestSpeechVoice,
  playRadioChime,
} from '../utils/radioCommentary';

const STORAGE_KEY = 'cricketer_bd_radio_prefs_v1';

interface RadioPrefs {
  rate: number;
  speechEnabled: boolean;
  chimeEnabled: boolean;
}

const DEFAULT_PREFS: RadioPrefs = {
  rate: 1,
  speechEnabled: true,
  chimeEnabled: true,
};

function loadPrefs(): RadioPrefs {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PREFS;
    const parsed = JSON.parse(raw) as Partial<RadioPrefs>;
    return {
      rate:
        typeof parsed.rate === 'number' && [0.85, 1, 1.15, 1.3].includes(parsed.rate)
          ? parsed.rate
          : DEFAULT_PREFS.rate,
      speechEnabled:
        typeof parsed.speechEnabled === 'boolean'
          ? parsed.speechEnabled
          : DEFAULT_PREFS.speechEnabled,
      chimeEnabled:
        typeof parsed.chimeEnabled === 'boolean'
          ? parsed.chimeEnabled
          : DEFAULT_PREFS.chimeEnabled,
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

interface RadioContextValue {
  isOpen: boolean;
  isPlaying: boolean;
  queue: RadioScriptItem[];
  currentIndex: number;
  currentItem: RadioScriptItem | null;
  stationTitleEn: string;
  stationTitleBn: string;
  radioLang: Language;
  setRadioLang: (next: Language) => void;
  rate: number;
  setRate: (next: number) => void;
  speechEnabled: boolean;
  setSpeechEnabled: (next: boolean) => void;
  chimeEnabled: boolean;
  setChimeEnabled: (next: boolean) => void;
  hasSpeechSupport: boolean;
  hasNativeLangVoice: boolean;
  speechMode: 'voice' | 'ticker' | 'muted';
  speechPulseRef: React.RefObject<number>;
  refreshVoices: () => void;
  openDefaultBulletin: () => void;
  playStream: (
    items: RadioScriptItem[],
    titleEn: string,
    titleBn: string,
    startIndex?: number
  ) => void;
  togglePlayPause: () => void;
  next: () => void;
  prev: () => void;
  jumpTo: (index: number) => void;
  stop: () => void;
  closeRadio: () => void;
}

const RadioContext = createContext<RadioContextValue | null>(null);

export function RadioProvider({ children }: { children: React.ReactNode }) {
  const { lang } = useLanguage();
  const { players } = useData();

  const initialPrefs = useMemo(() => (typeof window !== 'undefined' ? loadPrefs() : DEFAULT_PREFS), []);

  const [isOpen, setIsOpen] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [queue, setQueue] = useState<RadioScriptItem[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [stationTitleEn, setStationTitleEn] = useState('Cricketer.bd Live Radio');
  const [stationTitleBn, setStationTitleBn] = useState('ক্রিকেটার.বিডি লাইভ রেডিও');
  const [radioLang, setRadioLangState] = useState<Language>(lang);
  const [rate, setRateState] = useState<number>(initialPrefs.rate);
  const [speechEnabled, setSpeechEnabledState] = useState<boolean>(initialPrefs.speechEnabled);
  const [chimeEnabled, setChimeEnabledState] = useState<boolean>(initialPrefs.chimeEnabled);
  const [voicesTick, setVoicesTick] = useState(0);
  const [bnVoiceFailed, setBnVoiceFailed] = useState(false);

  const fallbackTimerRef = useRef<number | null>(null);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const speechPulseRef = useRef<number>(0);

  // Save prefs locally (zero Firestore)
  useEffect(() => {
    try {
      const payload: RadioPrefs = { rate, speechEnabled, chimeEnabled };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [rate, speechEnabled, chimeEnabled]);

  // Listen for browser voice list population (needed on Chrome/Safari/Android)
  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const handleVoicesChanged = () => {
      setVoicesTick((n) => n + 1);
      setBnVoiceFailed(false);
    };
    window.speechSynthesis.addEventListener?.('voiceschanged', handleVoicesChanged);
    // Prime voice registry lazily
    const t1 = window.setTimeout(handleVoicesChanged, 280);
    const t2 = window.setTimeout(handleVoicesChanged, 950);
    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', handleVoicesChanged);
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, []);

  const voiceInfo = useMemo(
    () => pickBestSpeechVoice(radioLang),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [radioLang, voicesTick]
  );

  const totalBrowserVoices =
    typeof window !== 'undefined' && 'speechSynthesis' in window
      ? window.speechSynthesis.getVoices().length
      : 0;

  const canAttemptSpeech =
    speechEnabled &&
    voiceInfo.supported &&
    (radioLang === 'en' ||
      voiceInfo.hasNativeVoice ||
      (totalBrowserVoices === 0 && !bnVoiceFailed));

  const speechMode: 'voice' | 'ticker' | 'muted' = !speechEnabled
    ? 'muted'
    : canAttemptSpeech
      ? 'voice'
      : 'ticker';

  const cancelPlayback = useCallback(() => {
    if (fallbackTimerRef.current !== null) {
      window.clearTimeout(fallbackTimerRef.current);
      fallbackTimerRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore
      }
    }
    utteranceRef.current = null;
  }, []);

  const currentItem = queue[currentIndex] ?? null;

  // Speak or simulate reading whenever playing / currentItem / language / rate changes
  useEffect(() => {
    cancelPlayback();
    if (!isOpen || !isPlaying || !currentItem) return;

    const text = radioLang === 'bn' ? currentItem.scriptBn : currentItem.scriptEn;

    const advance = () => {
      setCurrentIndex((prev) => {
        if (queue.length === 0) return 0;
        const nextIdx = (prev + 1) % queue.length;
        if (chimeEnabled) {
          playRadioChime(queue[nextIdx]?.category === 'milestone' ? 'boundary' : 'next');
        }
        speechPulseRef.current = performance.now();
        return nextIdx;
      });
    };

    if (canAttemptSpeech) {
      try {
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = radioLang === 'bn' ? 'bn-BD' : 'en-GB';
        utterance.rate = rate;
        if (voiceInfo.voice) {
          utterance.voice = voiceInfo.voice;
        }
        utterance.onstart = () => {
          speechPulseRef.current = performance.now();
        };
        utterance.onboundary = () => {
          speechPulseRef.current = performance.now();
        };
        utterance.onend = () => {
          if (utteranceRef.current === utterance) {
            fallbackTimerRef.current = window.setTimeout(advance, 650);
          }
        };
        utterance.onerror = (ev) => {
          if (ev.error === 'canceled' || ev.error === 'interrupted') return;
          if (utteranceRef.current === utterance) {
            if (radioLang === 'bn' && !voiceInfo.hasNativeVoice) {
              setBnVoiceFailed(true);
            }
            const readMs = Math.max(3800, Math.min(7200, Math.round((text.length * 48) / rate)));
            fallbackTimerRef.current = window.setTimeout(advance, readMs);
          }
        };
        utteranceRef.current = utterance;
        window.speechSynthesis.speak(utterance);
        return () => cancelPlayback();
      } catch {
        if (radioLang === 'bn' && !voiceInfo.hasNativeVoice) {
          setBnVoiceFailed(true);
        }
      }
    }

    // Simulated live radio broadcast pacing when voice is muted or unavailable
    const readMs = Math.max(3800, Math.min(8200, Math.round((text.length * 52) / rate)));
    fallbackTimerRef.current = window.setTimeout(advance, readMs);
    return () => cancelPlayback();
  }, [
    isOpen,
    isPlaying,
    currentItem,
    radioLang,
    rate,
    canAttemptSpeech,
    chimeEnabled,
    voiceInfo.voice,
    voiceInfo.hasNativeVoice,
    queue,
    cancelPlayback,
  ]);

  useEffect(() => () => cancelPlayback(), [cancelPlayback]);

  const refreshVoices = useCallback(() => {
    setBnVoiceFailed(false);
    setSpeechEnabledState(true);
    setVoicesTick((n) => n + 1);
    speechPulseRef.current = performance.now();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window && currentItem) {
      try {
        window.speechSynthesis.cancel();
        const selection = pickBestSpeechVoice(radioLang);
        const text = radioLang === 'bn' ? currentItem.scriptBn : currentItem.scriptEn;
        const utt = new SpeechSynthesisUtterance(text);
        utt.lang = radioLang === 'bn' ? 'bn-BD' : 'en-GB';
        utt.rate = rate;
        if (selection.voice) {
          utt.voice = selection.voice;
        }
        utt.onboundary = () => {
          speechPulseRef.current = performance.now();
        };
        utt.onstart = () => {
          speechPulseRef.current = performance.now();
        };
        utt.onerror = (ev) => {
          if (ev.error === 'canceled' || ev.error === 'interrupted') return;
          if (radioLang === 'bn' && !selection.hasNativeVoice) {
            setBnVoiceFailed(true);
          }
        };
        utteranceRef.current = utt;
        setIsPlaying(true);
        window.speechSynthesis.speak(utt);
      } catch {
        if (radioLang === 'bn') setBnVoiceFailed(true);
      }
    }
  }, [currentItem, radioLang, rate]);

  const setRadioLang = useCallback((next: Language) => {
    setBnVoiceFailed(false);
    setRadioLangState(next);
    speechPulseRef.current = performance.now();
  }, []);

  const setRate = useCallback((next: number) => {
    setRateState(next);
  }, []);

  const setSpeechEnabled = useCallback((next: boolean) => {
    setSpeechEnabledState(next);
  }, []);

  const setChimeEnabled = useCallback((next: boolean) => {
    setChimeEnabledState(next);
  }, []);

  const playStream = useCallback(
    (items: RadioScriptItem[], titleEn: string, titleBn: string, startIndex = 0) => {
      if (items.length === 0) return;
      setQueue(items);
      setStationTitleEn(titleEn);
      setStationTitleBn(titleBn);
      setCurrentIndex(Math.min(Math.max(0, startIndex), items.length - 1));
      setRadioLangState(lang);
      setBnVoiceFailed(false);
      setIsOpen(true);
      setIsPlaying(true);
      speechPulseRef.current = performance.now();
      if (chimeEnabled) {
        playRadioChime('onair');
      }
    },
    [lang, chimeEnabled]
  );

  const openDefaultBulletin = useCallback(() => {
    if (isOpen && isPlaying) {
      setIsPlaying(false);
      cancelPlayback();
      return;
    }
    if (queue.length > 0 && isOpen) {
      setIsPlaying(true);
      speechPulseRef.current = performance.now();
      if (chimeEnabled) playRadioChime('onair');
      return;
    }
    const items = buildLiveBulletinQueue(HISTORIC_MATCHES, players);
    playStream(
      items,
      'Cricketer.bd Live Radio',
      'ক্রিকেটার.বিডি লাইভ রেডিও',
      0
    );
  }, [isOpen, isPlaying, queue.length, players, playStream, cancelPlayback, chimeEnabled]);

  const togglePlayPause = useCallback(() => {
    setIsPlaying((prev) => {
      const next = !prev;
      if (next) {
        speechPulseRef.current = performance.now();
        if (chimeEnabled) playRadioChime('onair');
      }
      return next;
    });
  }, [chimeEnabled]);

  const next = useCallback(() => {
    if (queue.length === 0) return;
    setCurrentIndex((prev) => (prev + 1) % queue.length);
    setIsPlaying(true);
    speechPulseRef.current = performance.now();
    if (chimeEnabled) playRadioChime('next');
  }, [queue.length, chimeEnabled]);

  const prev = useCallback(() => {
    if (queue.length === 0) return;
    setCurrentIndex((prevIdx) => (prevIdx - 1 + queue.length) % queue.length);
    setIsPlaying(true);
    speechPulseRef.current = performance.now();
    if (chimeEnabled) playRadioChime('next');
  }, [queue.length, chimeEnabled]);

  const jumpTo = useCallback(
    (index: number) => {
      if (index < 0 || index >= queue.length) return;
      setCurrentIndex(index);
      setIsPlaying(true);
      speechPulseRef.current = performance.now();
      if (chimeEnabled) playRadioChime('next');
    },
    [queue.length, chimeEnabled]
  );

  const stop = useCallback(() => {
    setIsPlaying(false);
    cancelPlayback();
  }, [cancelPlayback]);

  const closeRadio = useCallback(() => {
    setIsPlaying(false);
    setIsOpen(false);
    cancelPlayback();
  }, [cancelPlayback]);

  const value = useMemo<RadioContextValue>(
    () => ({
      isOpen,
      isPlaying,
      queue,
      currentIndex,
      currentItem,
      stationTitleEn,
      stationTitleBn,
      radioLang,
      setRadioLang,
      rate,
      setRate,
      speechEnabled,
      setSpeechEnabled,
      chimeEnabled,
      setChimeEnabled,
      hasSpeechSupport: voiceInfo.supported,
      hasNativeLangVoice: voiceInfo.hasNativeVoice,
      speechMode,
      speechPulseRef,
      refreshVoices,
      openDefaultBulletin,
      playStream,
      togglePlayPause,
      next,
      prev,
      jumpTo,
      stop,
      closeRadio,
    }),
    [
      isOpen,
      isPlaying,
      queue,
      currentIndex,
      currentItem,
      stationTitleEn,
      stationTitleBn,
      radioLang,
      setRadioLang,
      rate,
      setRate,
      speechEnabled,
      setSpeechEnabled,
      chimeEnabled,
      setChimeEnabled,
      voiceInfo.supported,
      voiceInfo.hasNativeVoice,
      speechMode,
      refreshVoices,
      openDefaultBulletin,
      playStream,
      togglePlayPause,
      next,
      prev,
      jumpTo,
      stop,
      closeRadio,
    ]
  );

  return <RadioContext.Provider value={value}>{children}</RadioContext.Provider>;
}

export function useRadio(): RadioContextValue {
  const ctx = useContext(RadioContext);
  if (!ctx) {
    throw new Error('useRadio must be used inside RadioProvider');
  }
  return ctx;
}
