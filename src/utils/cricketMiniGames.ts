import { BANGLADESH_DIVISIONS, BangladeshDivisionId, findDistrictGeo } from '../data/bangladeshGeo';
import { computeCareerDeeperStats, getPlayerRoleCategory } from '../services/players';
import { Player } from '../types/player';

// ============================================================================
// Web Audio Synthesized Game Sound FX (gentle, optional, zero external files)
// ============================================================================

const SOUND_STORAGE_KEY = 'cricketer_bd_games_sound_v1';
const SOUND_VOLUME_STORAGE_KEY = 'cricketer_bd_games_volume_v1';

let sharedAudioCtx: AudioContext | null = null;
let sharedNoiseBuffer: AudioBuffer | null = null;

export function getGameSoundEnabled(): boolean {
  try {
    const raw = window.localStorage.getItem(SOUND_STORAGE_KEY);
    return raw !== '0';
  } catch {
    return true;
  }
}

export function setGameSoundEnabled(enabled: boolean): void {
  try {
    window.localStorage.setItem(SOUND_STORAGE_KEY, enabled ? '1' : '0');
  } catch {
    // Ignore storage errors
  }
}

export function getGameSoundVolume(): number {
  try {
    const raw = window.localStorage.getItem(SOUND_VOLUME_STORAGE_KEY);
    if (!raw) return 0.75;
    const parsed = Number(raw);
    if (!Number.isFinite(parsed)) return 0.75;
    return Math.max(0.1, Math.min(1, parsed));
  } catch {
    return 0.75;
  }
}

export function setGameSoundVolume(volume: number): void {
  try {
    const clamped = Math.max(0.1, Math.min(1, volume));
    window.localStorage.setItem(SOUND_VOLUME_STORAGE_KEY, clamped.toFixed(2));
  } catch {
    // Ignore storage errors
  }
}

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new AudioCtx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    void sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

function getNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (sharedNoiseBuffer && sharedNoiseBuffer.sampleRate === ctx.sampleRate) {
    return sharedNoiseBuffer;
  }
  const length = Math.floor(ctx.sampleRate * 1.4);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  sharedNoiseBuffer = buffer;
  return buffer;
}

export type GameSoundKind =
  | 'correct'
  | 'close'
  | 'wrong'
  | 'win'
  | 'lose'
  | 'click'
  | 'tab'
  | 'reset'
  | 'share'
  | 'duplicate'
  | 'bat_hit'
  | 'immaculate'
  | 'leaderboard_post'
  | 'podium';

export interface PlayGameSoundOptions {
  /** Optional 0..1 intensity scalar for pitch/energy escalation (e.g. streak or rarity). */
  intensity?: number;
  /** Optional explicit volume override (0.1..1). Defaults to saved user volume. */
  volume?: number;
}

export function playGameSound(
  kind: GameSoundKind,
  enabled = true,
  options?: PlayGameSoundOptions
): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const volScale =
      typeof options?.volume === 'number'
        ? Math.max(0.05, Math.min(1, options.volume))
        : getGameSoundVolume();
    const intensity = Math.max(0, Math.min(1, options?.intensity ?? 0));

    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(volScale, now);
    masterGain.connect(ctx.destination);

    const playTone = (
      freq: number,
      startOffset: number,
      duration: number,
      volume: number,
      type: OscillatorType = 'sine',
      endFreq?: number
    ) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now + startOffset);
      if (typeof endFreq === 'number') {
        osc.frequency.exponentialRampToValueAtTime(
          Math.max(40, endFreq),
          now + startOffset + duration
        );
      }
      gain.gain.setValueAtTime(0.0001, now + startOffset);
      gain.gain.exponentialRampToValueAtTime(volume, now + startOffset + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + duration);
      osc.connect(gain);
      gain.connect(masterGain);
      osc.start(now + startOffset);
      osc.stop(now + startOffset + duration + 0.03);
    };

    const playFilteredNoise = (
      startOffset: number,
      duration: number,
      volume: number,
      filterType: BiquadFilterType,
      freqStart: number,
      freqEnd?: number,
      q = 1.2
    ) => {
      const src = ctx.createBufferSource();
      src.buffer = getNoiseBuffer(ctx);
      const filter = ctx.createBiquadFilter();
      filter.type = filterType;
      filter.Q.setValueAtTime(q, now + startOffset);
      filter.frequency.setValueAtTime(freqStart, now + startOffset);
      if (typeof freqEnd === 'number') {
        filter.frequency.exponentialRampToValueAtTime(
          Math.max(80, freqEnd),
          now + startOffset + duration
        );
      }
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now + startOffset);
      gain.gain.exponentialRampToValueAtTime(volume, now + startOffset + Math.min(0.08, duration * 0.25));
      gain.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + duration);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(masterGain);
      src.start(now + startOffset);
      src.stop(now + startOffset + duration + 0.03);
    };

    switch (kind) {
      case 'click':
        playTone(460, 0, 0.06, 0.05, 'triangle');
        break;
      case 'tab':
        playTone(540, 0, 0.045, 0.045, 'sine', 640);
        playFilteredNoise(0, 0.025, 0.025, 'highpass', 2400);
        break;
      case 'reset':
        playFilteredNoise(0, 0.16, 0.045, 'bandpass', 600, 1900, 1.5);
        playTone(360, 0.02, 0.12, 0.04, 'sine', 520);
        break;
      case 'share':
        playTone(659.25, 0, 0.1, 0.05, 'sine');
        playTone(880, 0.06, 0.14, 0.05, 'triangle');
        playTone(1174.66, 0.12, 0.22, 0.06, 'sine');
        break;
      case 'duplicate':
        playTone(230, 0, 0.075, 0.06, 'square');
        playTone(210, 0.095, 0.09, 0.06, 'square');
        break;
      case 'bat_hit': {
        // Crisp English willow "toc!" transient + rising celebratory harmonic
        const boost = 1 + intensity * 0.28;
        playFilteredNoise(0, 0.055, 0.14, 'bandpass', 1450, 620, 2.2);
        playTone(195, 0, 0.075, 0.14, 'triangle', 92);
        playTone(523.25 * boost, 0.045, 0.12, 0.08, 'triangle');
        playTone(659.25 * boost, 0.115, 0.18, 0.085, 'triangle');
        if (intensity >= 0.6) {
          playTone(783.99 * boost, 0.18, 0.22, 0.075, 'sine');
        }
        break;
      }
      case 'correct': {
        const pitch = 1 + intensity * 0.22;
        playTone(523.25 * pitch, 0, 0.12, 0.085, 'triangle');
        playTone(659.25 * pitch, 0.085, 0.17, 0.09, 'triangle');
        break;
      }
      case 'close':
        playTone(440, 0, 0.12, 0.065, 'sine');
        playTone(493.88, 0.09, 0.13, 0.065, 'sine');
        break;
      case 'wrong':
        playFilteredNoise(0, 0.08, 0.07, 'lowpass', 480);
        playTone(270, 0, 0.14, 0.08, 'triangle', 220);
        playTone(205, 0.11, 0.22, 0.08, 'triangle', 165);
        break;
      case 'win':
        playTone(523.25, 0, 0.12, 0.09, 'triangle');
        playTone(659.25, 0.095, 0.12, 0.09, 'triangle');
        playTone(783.99, 0.19, 0.16, 0.095, 'triangle');
        playTone(1046.5, 0.3, 0.3, 0.1, 'sine');
        playFilteredNoise(0.26, 0.45, 0.04, 'bandpass', 950, 1450, 0.8);
        break;
      case 'immaculate':
        // 9/9 Immaculate Grid stadium roar + triumphant brassy chord
        playFilteredNoise(0, 0.06, 0.16, 'bandpass', 1600, 700, 2.0);
        playTone(200, 0, 0.08, 0.15, 'triangle', 95);
        playTone(523.25, 0.06, 0.15, 0.09, 'triangle');
        playTone(659.25, 0.15, 0.15, 0.095, 'triangle');
        playTone(783.99, 0.24, 0.18, 0.1, 'triangle');
        playTone(1046.5, 0.34, 0.45, 0.11, 'triangle');
        playTone(1318.51, 0.4, 0.48, 0.085, 'sine');
        playFilteredNoise(0.25, 0.95, 0.07, 'bandpass', 720, 1550, 0.7);
        break;
      case 'leaderboard_post':
        // Stamp/upload confirm + rising anthem chord
        playFilteredNoise(0, 0.045, 0.08, 'highpass', 1800);
        playTone(440, 0.03, 0.09, 0.075, 'triangle');
        playTone(554.37, 0.1, 0.11, 0.08, 'triangle');
        playTone(659.25, 0.17, 0.13, 0.085, 'triangle');
        playTone(880, 0.25, 0.34, 0.095, 'sine');
        playFilteredNoise(0.22, 0.55, 0.045, 'bandpass', 900, 1700, 0.9);
        break;
      case 'podium':
        // Sparkling Top-3 Global Rank fanfare
        playTone(659.25, 0, 0.1, 0.085, 'triangle');
        playTone(783.99, 0.08, 0.1, 0.085, 'triangle');
        playTone(987.77, 0.16, 0.12, 0.09, 'triangle');
        playTone(1318.51, 0.25, 0.36, 0.1, 'sine');
        playTone(1567.98, 0.34, 0.42, 0.08, 'sine');
        playFilteredNoise(0.2, 0.75, 0.055, 'bandpass', 1000, 2100, 0.8);
        break;
      case 'lose':
        playTone(349.23, 0, 0.16, 0.075, 'triangle');
        playTone(311.13, 0.14, 0.16, 0.075, 'triangle');
        playTone(261.63, 0.28, 0.3, 0.075, 'sine', 235);
        break;
    }
  } catch {
    // Audio playback blocked or unavailable
  }
}

// ============================================================================
// Guess the Tiger (Wordle-Style Daily & Endless Puzzle Engine)
// ============================================================================

export const MAX_GUESS_ATTEMPTS = 6;
const GUESS_STORAGE_KEY = 'cricketer_bd_guess_tiger_v1';

export type MatchStatus = 'exact' | 'close' | 'miss';
export type NumericDirection = 'higher' | 'lower' | 'equal';

export interface GuessEvaluation {
  guess: Player;
  isWin: boolean;
  role: {
    value: string;
    category: string;
    status: MatchStatus;
  };
  district: {
    value: string;
    divisionId: BangladeshDivisionId | null;
    divisionEn: string;
    divisionBn: string;
    status: MatchStatus;
  };
  era: {
    decade: number;
    label: string;
    status: MatchStatus;
    direction: NumericDirection;
  };
  formats: {
    list: string[];
    status: MatchStatus;
  };
  matches: {
    value: number;
    status: MatchStatus;
    direction: NumericDirection;
  };
  runs: {
    value: number;
    status: MatchStatus;
    direction: NumericDirection;
  };
}

export interface DailyGuessRecord {
  dateKey: string;
  targetId: string;
  guessIds: string[];
  status: 'playing' | 'won' | 'lost';
  hintRevealed: boolean;
}

export interface DailyHistoryEntry {
  status: 'won' | 'lost';
  attempts: number;
}

export interface GuessTigerStore {
  daily: DailyGuessRecord | null;
  dailyStreak: number;
  bestDailyStreak: number;
  lastWonDateKey: string | null;
  totalSolved: number;
  dailyPlayed: number;
  guessDistribution: [number, number, number, number, number, number];
  dailyHistory: Record<string, DailyHistoryEntry>;
  reportedDates: string[];
  endlessStreak: number;
  bestEndlessStreak: number;
}

const DEFAULT_GUESS_STORE: GuessTigerStore = {
  daily: null,
  dailyStreak: 0,
  bestDailyStreak: 0,
  lastWonDateKey: null,
  totalSolved: 0,
  dailyPlayed: 0,
  guessDistribution: [0, 0, 0, 0, 0, 0],
  dailyHistory: {},
  reportedDates: [],
  endlessStreak: 0,
  bestEndlessStreak: 0,
};

export function getLocalDateKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getYesterdayDateKey(date = new Date()): string {
  const prev = new Date(date.getFullYear(), date.getMonth(), date.getDate() - 1);
  return getLocalDateKey(prev);
}

export function getRecentDateKeys(days = 14, now = new Date()): string[] {
  const list: string[] = [];
  for (let offset = days - 1; offset >= 0; offset -= 1) {
    const dt = new Date(now.getFullYear(), now.getMonth(), now.getDate() - offset);
    list.push(getLocalDateKey(dt));
  }
  return list;
}

export function getNextDailyCountdown(now = new Date()): {
  hours: number;
  minutes: number;
  seconds: number;
  formatted: string;
} {
  const nextMidnight = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + 1,
    0,
    0,
    0,
    0
  );
  const diffSec = Math.max(0, Math.floor((nextMidnight.getTime() - now.getTime()) / 1000));
  const hours = Math.floor(diffSec / 3600);
  const minutes = Math.floor((diffSec % 3600) / 60);
  const seconds = diffSec % 60;
  const pad2 = (n: number) => String(n).padStart(2, '0');
  return {
    hours,
    minutes,
    seconds,
    formatted: `${pad2(hours)}:${pad2(minutes)}:${pad2(seconds)}`,
  };
}

export function getDailyPuzzleNumber(dateKey: string): number {
  const [y, m, d] = dateKey.split('-').map(Number);
  if (!y || !m || !d) return 1;
  const epochUtc = Date.UTC(2026, 0, 1);
  const currentUtc = Date.UTC(y, m - 1, d);
  const diffDays = Math.floor((currentUtc - epochUtc) / 86400000);
  return Math.max(1, diffDays + 1);
}

function hashStringFNV1a(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function getEligibleGuessTargets(players: Player[]): Player[] {
  const filtered = players.filter((p) => {
    const agg = computeCareerDeeperStats(p.statsSummary);
    return agg.matches >= 15 || (Boolean(p.featured) && agg.matches >= 5);
  });
  const pool = filtered.length >= 10 ? filtered : players;
  return [...pool].sort((a, b) => a.id.localeCompare(b.id));
}

export function pickDailyTiger(players: Player[], dateKey: string): Player | null {
  const pool = getEligibleGuessTargets(players);
  if (pool.length === 0) return null;
  const idx = hashStringFNV1a(`cricketerbd-daily-tiger-${dateKey}`) % pool.length;
  return pool[idx];
}

export function pickRandomEndlessTiger(
  players: Player[],
  excludeIds: string[] = []
): Player | null {
  const pool = getEligibleGuessTargets(players);
  if (pool.length === 0) return null;
  const excludeSet = new Set(excludeIds);
  const fresh = pool.filter((p) => !excludeSet.has(p.id));
  const candidates = fresh.length > 0 ? fresh : pool;
  const idx = Math.floor(Math.random() * candidates.length);
  return candidates[idx] ?? null;
}

export function getPlayerPrimaryDecade(player: Player): number {
  const decadeNumbers: number[] = [];
  for (const tag of player.eraTags || []) {
    const m = /^(\d{4})s$/.exec(tag.trim());
    if (m) {
      decadeNumbers.push(Number(m[1]));
    } else if (/pre-2000/i.test(tag)) {
      decadeNumbers.push(1990);
    }
  }
  if (decadeNumbers.length > 0) {
    return Math.min(...decadeNumbers);
  }
  const dobMatch = /^(\d{4})/.exec(player.dob || '');
  if (dobMatch) {
    const estDebutYear = Number(dobMatch[1]) + 21;
    const rounded = Math.floor(estDebutYear / 10) * 10;
    return Math.max(1980, Math.min(2020, rounded));
  }
  return 2010;
}

export function getPlayerIntlFormats(player: Player): string[] {
  const order = ['Test', 'ODI', 'T20I'];
  const present = order.filter((fmt) => player.formats.includes(fmt));
  if (present.length > 0) return present;
  return player.formats.length > 0 ? [player.formats[0]] : ['Domestic'];
}

export function getDivisionInfo(district?: string): {
  id: BangladeshDivisionId | null;
  nameEn: string;
  nameBn: string;
} {
  if (!district) return { id: null, nameEn: '', nameBn: '' };
  const geo = findDistrictGeo(district);
  if (!geo) return { id: null, nameEn: '', nameBn: '' };
  const div = BANGLADESH_DIVISIONS.find((d) => d.id === geo.division);
  return {
    id: geo.division,
    nameEn: div ? div.nameEn.replace(/\s+Division$/i, '') : geo.division,
    nameBn: div ? div.nameBn.replace(/\s+বিভাগ$/, '') : geo.division,
  };
}

function normalizeDistrictKey(district?: string): string {
  const geo = district ? findDistrictGeo(district) : undefined;
  return (geo?.id || district || '').trim().toLowerCase();
}

export function evaluateTigerGuess(guess: Player, target: Player): GuessEvaluation {
  const isWin = guess.id === target.id;

  // 1. Role comparison
  const guessRoleCat = getPlayerRoleCategory(guess.role);
  const targetRoleCat = getPlayerRoleCategory(target.role);
  let roleStatus: MatchStatus = 'miss';
  if (guessRoleCat === targetRoleCat) {
    roleStatus = 'exact';
  } else if (
    (guessRoleCat === 'All-rounder' &&
      (targetRoleCat === 'Batsman' || targetRoleCat === 'Bowler')) ||
    (targetRoleCat === 'All-rounder' &&
      (guessRoleCat === 'Batsman' || guessRoleCat === 'Bowler')) ||
    (guessRoleCat === 'Wicketkeeper Batsman' && targetRoleCat === 'Batsman') ||
    (targetRoleCat === 'Wicketkeeper Batsman' && guessRoleCat === 'Batsman')
  ) {
    roleStatus = 'close';
  }

  // 2. District + Division comparison
  const guessDistKey = normalizeDistrictKey(guess.district);
  const targetDistKey = normalizeDistrictKey(target.district);
  const guessDiv = getDivisionInfo(guess.district);
  const targetDiv = getDivisionInfo(target.district);

  let districtStatus: MatchStatus = 'miss';
  if (guessDistKey && guessDistKey === targetDistKey) {
    districtStatus = 'exact';
  } else if (guessDiv.id && targetDiv.id && guessDiv.id === targetDiv.id) {
    districtStatus = 'close';
  }

  // 3. Era decade comparison
  const guessDecade = getPlayerPrimaryDecade(guess);
  const targetDecade = getPlayerPrimaryDecade(target);
  const decadeDiff = targetDecade - guessDecade;
  const eraDirection: NumericDirection =
    decadeDiff === 0 ? 'equal' : decadeDiff > 0 ? 'higher' : 'lower';
  const eraStatus: MatchStatus =
    decadeDiff === 0 ? 'exact' : Math.abs(decadeDiff) <= 10 ? 'close' : 'miss';

  // 4. Formats comparison
  const guessFormats = getPlayerIntlFormats(guess);
  const targetFormats = getPlayerIntlFormats(target);
  const targetFmtSet = new Set(targetFormats);
  const overlapCount = guessFormats.filter((f) => targetFmtSet.has(f)).length;
  let formatsStatus: MatchStatus = 'miss';
  if (
    guessFormats.length === targetFormats.length &&
    overlapCount === targetFormats.length
  ) {
    formatsStatus = 'exact';
  } else if (overlapCount > 0) {
    formatsStatus = 'close';
  }

  // 5. Career Intl Matches comparison
  const guessStats = computeCareerDeeperStats(guess.statsSummary);
  const targetStats = computeCareerDeeperStats(target.statsSummary);

  const matchDiff = targetStats.matches - guessStats.matches;
  const matchDirection: NumericDirection =
    matchDiff === 0 ? 'equal' : matchDiff > 0 ? 'higher' : 'lower';
  const matchCloseThreshold = Math.max(20, Math.round(targetStats.matches * 0.22));
  const matchStatus: MatchStatus =
    matchDiff === 0
      ? 'exact'
      : Math.abs(matchDiff) <= matchCloseThreshold
        ? 'close'
        : 'miss';

  // 6. Career Intl Runs comparison
  const runsDiff = targetStats.runs - guessStats.runs;
  const runsDirection: NumericDirection =
    runsDiff === 0 ? 'equal' : runsDiff > 0 ? 'higher' : 'lower';
  const runsCloseThreshold = Math.max(600, Math.round(targetStats.runs * 0.25));
  const runsStatus: MatchStatus =
    runsDiff === 0
      ? 'exact'
      : Math.abs(runsDiff) <= runsCloseThreshold
        ? 'close'
        : 'miss';

  return {
    guess,
    isWin,
    role: {
      value: guess.role,
      category: guessRoleCat,
      status: roleStatus,
    },
    district: {
      value: guess.district || 'Dhaka',
      divisionId: guessDiv.id,
      divisionEn: guessDiv.nameEn,
      divisionBn: guessDiv.nameBn,
      status: districtStatus,
    },
    era: {
      decade: guessDecade,
      label: `${guessDecade}s`,
      status: eraStatus,
      direction: eraDirection,
    },
    formats: {
      list: guessFormats,
      status: formatsStatus,
    },
    matches: {
      value: guessStats.matches,
      status: matchStatus,
      direction: matchDirection,
    },
    runs: {
      value: guessStats.runs,
      status: runsStatus,
      direction: runsDirection,
    },
  };
}

function statusToSquare(status: MatchStatus): string {
  if (status === 'exact') return '🟩';
  if (status === 'close') return '🟨';
  return '⬜';
}

export function buildGuessShareText(params: {
  mode: 'daily' | 'endless';
  puzzleNumber: number;
  won: boolean;
  evaluations: GuessEvaluation[];
  lang: 'en' | 'bn';
  streak?: number;
}): string {
  const { mode, puzzleNumber, won, evaluations, lang, streak } = params;
  const scoreText = won ? `${evaluations.length}/${MAX_GUESS_ATTEMPTS}` : `X/${MAX_GUESS_ATTEMPTS}`;
  const streakLine =
    mode === 'daily' && typeof streak === 'number' && streak > 0
      ? lang === 'bn'
        ? `\n🔥 দৈনিক ধারা: ${streak} দিন`
        : `\n🔥 Daily Streak: ${streak} day${streak === 1 ? '' : 's'}`
      : '';

  const header =
    lang === 'bn'
      ? mode === 'daily'
        ? `🏏 Cricketer.bd — দৈনিক টাইগার চ্যালেঞ্জ #${puzzleNumber} (${scoreText})`
        : `🏏 Cricketer.bd — টাইগার চেনো অবিরাম মোড (${scoreText})`
      : mode === 'daily'
        ? `🏏 Cricketer.bd — Daily Mystery Tiger #${puzzleNumber} (${scoreText})`
        : `🏏 Cricketer.bd — Guess the Tiger Endless (${scoreText})`;

  const gridLines = evaluations.map((ev) =>
    [
      statusToSquare(ev.role.status),
      statusToSquare(ev.district.status),
      statusToSquare(ev.era.status),
      statusToSquare(ev.formats.status),
      statusToSquare(ev.matches.status),
      statusToSquare(ev.runs.status),
    ].join('')
  );

  const shareUrl =
    mode === 'daily' ? 'https://cricketer.bd/daily' : 'https://cricketer.bd/games?game=guess';

  return `${header}${streakLine}\n\n${gridLines.join('\n')}\n\n${shareUrl}`;
}

export function loadGuessTigerStore(): GuessTigerStore {
  try {
    const raw = window.localStorage.getItem(GUESS_STORAGE_KEY);
    if (!raw) return DEFAULT_GUESS_STORE;
    const parsed = JSON.parse(raw) as Partial<GuessTigerStore>;

    const distRaw = Array.isArray(parsed.guessDistribution) ? parsed.guessDistribution : [];
    const guessDistribution: [number, number, number, number, number, number] = [
      typeof distRaw[0] === 'number' ? distRaw[0] : 0,
      typeof distRaw[1] === 'number' ? distRaw[1] : 0,
      typeof distRaw[2] === 'number' ? distRaw[2] : 0,
      typeof distRaw[3] === 'number' ? distRaw[3] : 0,
      typeof distRaw[4] === 'number' ? distRaw[4] : 0,
      typeof distRaw[5] === 'number' ? distRaw[5] : 0,
    ];

    const dailyHistory: Record<string, DailyHistoryEntry> = {};
    if (parsed.dailyHistory && typeof parsed.dailyHistory === 'object') {
      for (const [k, v] of Object.entries(parsed.dailyHistory)) {
        if (
          /^\d{4}-\d{2}-\d{2}$/.test(k) &&
          v &&
          (v.status === 'won' || v.status === 'lost') &&
          typeof v.attempts === 'number'
        ) {
          dailyHistory[k] = { status: v.status, attempts: v.attempts };
        }
      }
    }

    const reportedDates = Array.isArray(parsed.reportedDates)
      ? parsed.reportedDates.filter((d): d is string => typeof d === 'string').slice(-60)
      : [];

    const dailyStreak = typeof parsed.dailyStreak === 'number' ? parsed.dailyStreak : 0;
    const bestDailyStreak =
      typeof parsed.bestDailyStreak === 'number'
        ? Math.max(parsed.bestDailyStreak, dailyStreak)
        : dailyStreak;
    const totalSolved = typeof parsed.totalSolved === 'number' ? parsed.totalSolved : 0;
    const dailyPlayed =
      typeof parsed.dailyPlayed === 'number'
        ? Math.max(parsed.dailyPlayed, Object.keys(dailyHistory).length, totalSolved)
        : Math.max(Object.keys(dailyHistory).length, totalSolved);

    return {
      daily: parsed.daily && typeof parsed.daily.dateKey === 'string' ? parsed.daily : null,
      dailyStreak,
      bestDailyStreak,
      lastWonDateKey:
        typeof parsed.lastWonDateKey === 'string' ? parsed.lastWonDateKey : null,
      totalSolved,
      dailyPlayed,
      guessDistribution,
      dailyHistory,
      reportedDates,
      endlessStreak: typeof parsed.endlessStreak === 'number' ? parsed.endlessStreak : 0,
      bestEndlessStreak:
        typeof parsed.bestEndlessStreak === 'number' ? parsed.bestEndlessStreak : 0,
    };
  } catch {
    return DEFAULT_GUESS_STORE;
  }
}

export function saveGuessTigerStore(store: GuessTigerStore): void {
  try {
    // Keep dailyHistory bounded to latest 60 dates
    const historyEntries = Object.entries(store.dailyHistory)
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-60);
    const trimmed: GuessTigerStore = {
      ...store,
      dailyHistory: Object.fromEntries(historyEntries),
      reportedDates: store.reportedDates.slice(-60),
    };
    window.localStorage.setItem(GUESS_STORAGE_KEY, JSON.stringify(trimmed));
  } catch {
    // Ignore storage errors
  }
}

// ============================================================================
// Stat Duel (Higher or Lower Streak Engine)
// ============================================================================

export type StatDuelMetric = 'runs' | 'wickets' | 'matches' | 'hundreds';
export type StatDuelCategory = 'all' | StatDuelMetric;
export type StatDuelFormat = 'All' | 'Test' | 'ODI' | 'T20I';

const DUEL_BEST_STORAGE_KEY = 'cricketer_bd_stat_duel_best_v1';

export type DuelBestMap = Record<string, number>;

export function makeDuelBestKey(category: StatDuelCategory, format: StatDuelFormat): string {
  return `${category}__${format}`;
}

export function loadDuelBestMap(): DuelBestMap {
  try {
    const raw = window.localStorage.getItem(DUEL_BEST_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const clean: DuelBestMap = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (typeof v === 'number' && Number.isFinite(v) && v >= 0) {
        clean[k] = Math.floor(v);
      }
    }
    return clean;
  } catch {
    return {};
  }
}

export function saveDuelBestMap(map: DuelBestMap): void {
  try {
    window.localStorage.setItem(DUEL_BEST_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage errors
  }
}

export function getPlayerDuelMetricValue(
  player: Player,
  metric: StatDuelMetric,
  format: StatDuelFormat
): number {
  const fmt = format === 'All' ? undefined : format;
  const agg = computeCareerDeeperStats(player.statsSummary, fmt);
  switch (metric) {
    case 'runs':
      return agg.runs;
    case 'wickets':
      return agg.wickets;
    case 'matches':
      return agg.matches;
    case 'hundreds':
      return agg.hundreds;
  }
}

export function getEligibleDuelPool(
  players: Player[],
  metric: StatDuelMetric,
  format: StatDuelFormat
): Player[] {
  const fmt = format === 'All' ? undefined : format;
  const withFormat = players.filter((p) => {
    const agg = computeCareerDeeperStats(p.statsSummary, fmt);
    return agg.matches > 0;
  });

  let filtered: Player[] = [];
  if (metric === 'runs') {
    const minRuns = format === 'T20I' ? 60 : 120;
    filtered = withFormat.filter(
      (p) => computeCareerDeeperStats(p.statsSummary, fmt).runs >= minRuns
    );
  } else if (metric === 'wickets') {
    const minWkts = format === 'T20I' ? 4 : 8;
    filtered = withFormat.filter(
      (p) => computeCareerDeeperStats(p.statsSummary, fmt).wickets >= minWkts
    );
  } else if (metric === 'matches') {
    filtered = withFormat.filter(
      (p) => computeCareerDeeperStats(p.statsSummary, fmt).matches >= 5
    );
  } else {
    // Centuries: combine century-makers + prominent batters so 0 vs 1+ duels stay fair & crisp
    const centurions = withFormat.filter(
      (p) => computeCareerDeeperStats(p.statsSummary, fmt).hundreds >= 1
    );
    const prominentBatters = withFormat.filter((p) => {
      const agg = computeCareerDeeperStats(p.statsSummary, fmt);
      return agg.hundreds === 0 && agg.runs >= (format === 'T20I' ? 350 : 600);
    });
    filtered = [...centurions, ...prominentBatters.slice(0, Math.max(6, centurions.length))];
  }

  return filtered.length >= 4 ? filtered : withFormat;
}

export function pickDuelMetricForRound(
  category: StatDuelCategory,
  format: StatDuelFormat,
  roundIndex: number
): StatDuelMetric {
  if (category !== 'all') {
    // T20I has very few Bangladesh centurions; keep centuries playable in All/Test/ODI
    if (category === 'hundreds' && format === 'T20I') {
      return 'runs';
    }
    return category;
  }
  const rotation: StatDuelMetric[] =
    format === 'T20I'
      ? ['runs', 'wickets', 'matches']
      : ['runs', 'wickets', 'matches', 'hundreds'];
  return rotation[roundIndex % rotation.length];
}

export interface DuelPair {
  benchmark: Player;
  challenger: Player;
  metric: StatDuelMetric;
  benchmarkValue: number;
  challengerValue: number;
}

export function createDuelPair(params: {
  players: Player[];
  category: StatDuelCategory;
  format: StatDuelFormat;
  streak: number;
  carryBenchmark?: Player | null;
  recentIds?: string[];
}): DuelPair | null {
  const { players, category, format, streak, carryBenchmark, recentIds = [] } = params;
  const metric = pickDuelMetricForRound(category, format, streak);
  const pool = getEligibleDuelPool(players, metric, format);
  if (pool.length < 2) return null;

  const recentSet = new Set(recentIds.slice(-8));

  // Choose benchmark (prefer carrying over previous challenger if eligible in this metric pool)
  let benchmark: Player;
  if (carryBenchmark && pool.some((p) => p.id === carryBenchmark.id)) {
    benchmark = carryBenchmark;
  } else {
    const freshBenchmarks = pool.filter((p) => !recentSet.has(p.id));
    const benchmarkCandidates = freshBenchmarks.length > 0 ? freshBenchmarks : pool;
    benchmark =
      benchmarkCandidates[Math.floor(Math.random() * benchmarkCandidates.length)];
  }

  const benchmarkValue = getPlayerDuelMetricValue(benchmark, metric, format);

  // Challengers must have a strictly different stat value so there are never ambiguous ties
  const distinctPool = pool.filter(
    (p) =>
      p.id !== benchmark.id &&
      getPlayerDuelMetricValue(p, metric, format) !== benchmarkValue
  );
  if (distinctPool.length === 0) {
    // Fallback: pick any two players from pool with different metric values
    for (let i = 0; i < pool.length; i += 1) {
      const aVal = getPlayerDuelMetricValue(pool[i], metric, format);
      for (let j = i + 1; j < pool.length; j += 1) {
        const bVal = getPlayerDuelMetricValue(pool[j], metric, format);
        if (aVal !== bVal) {
          return {
            benchmark: pool[i],
            challenger: pool[j],
            metric,
            benchmarkValue: aVal,
            challengerValue: bVal,
          };
        }
      }
    }
    return null;
  }

  const freshChallengers = distinctPool.filter((p) => !recentSet.has(p.id));
  const candidates = freshChallengers.length >= 3 ? freshChallengers : distinctPool;

  // Dynamic matchmaking: closer stat gaps as streak grows
  const sortedByGap = [...candidates].sort((a, b) => {
    const gapA = Math.abs(getPlayerDuelMetricValue(a, metric, format) - benchmarkValue);
    const gapB = Math.abs(getPlayerDuelMetricValue(b, metric, format) - benchmarkValue);
    return gapA - gapB;
  });

  let sliceStart = 0;
  let sliceEnd = sortedByGap.length;
  if (streak >= 7 && sortedByGap.length >= 6) {
    sliceEnd = Math.max(4, Math.ceil(sortedByGap.length * 0.35));
  } else if (streak >= 3 && sortedByGap.length >= 6) {
    sliceStart = Math.floor(sortedByGap.length * 0.1);
    sliceEnd = Math.max(sliceStart + 4, Math.ceil(sortedByGap.length * 0.65));
  }

  const band = sortedByGap.slice(sliceStart, sliceEnd);
  const challenger = band[Math.floor(Math.random() * band.length)] ?? sortedByGap[0];
  const challengerValue = getPlayerDuelMetricValue(challenger, metric, format);

  return {
    benchmark,
    challenger,
    metric,
    benchmarkValue,
    challengerValue,
  };
}
