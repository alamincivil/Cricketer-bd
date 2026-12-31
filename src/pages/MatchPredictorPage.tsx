import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowLeftRight,
  ArrowUpDown,
  Bookmark,
  Languages,
  Play,
  Radio,
  RotateCcw,
  Shuffle,
  Trash2,
} from 'lucide-react';
import { VenuePitchArchetype } from '../data/venues';
import { useLanguage } from '../contexts/LanguageContext';
import { useRadio } from '../contexts/RadioContext';
import { buildSimulatedMatchRadioQueue } from '../utils/radioCommentary';
import { formatNumber } from '../i18n/translations';
import {
  DEFAULT_SIM_CONDITIONS,
  PITCH_ARCHETYPE_DEFAULTS,
  SIM_OPPONENTS,
  SIM_VENUES,
  SIMULATOR_PRESETS,
  SavedScenario,
  SimFormat,
  SimulatorConditions,
  TossDecision,
  TossWinner,
  VenueContext,
  MatchTiming,
  RainRisk,
  getBaselineTeamStrength,
  getOpponentById,
  getVenueById,
  loadPredictorState,
  loadSavedScenarios,
  predictMatchConditions,
  runMonteCarlo,
  savePredictorState,
  saveScenariosToStorage,
  simulateSingleMatch,
} from '../utils/matchSimulator';
import SEOHead from '../components/SEOHead';
import WinProbabilityGauge from '../components/predictor/WinProbabilityGauge';
import MatchTrajectoryChart from '../components/predictor/MatchTrajectoryChart';
import ScenarioScorecard from '../components/predictor/ScenarioScorecard';

interface SliderRowProps {
  id: string;
  label: string;
  valueText: string;
  min: number;
  max: number;
  step?: number;
  value: number;
  minLabel: string;
  maxLabel: string;
  onChange: (next: number) => void;
}

function SliderRow({
  id,
  label,
  valueText,
  min,
  max,
  step = 1,
  value,
  minLabel,
  maxLabel,
  onChange,
}: SliderRowProps) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2 text-xs">
        <label htmlFor={id} className="font-semibold text-slate-800 dark:text-slate-200">
          {label}
        </label>
        <span className="font-semibold text-flag-600 dark:text-emerald-400 tabular-nums">
          {valueText}
        </span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full h-2 rounded-lg appearance-none cursor-pointer bg-slate-200 dark:bg-slate-700 accent-flag-500 dark:accent-emerald-500"
      />
      <div className="flex justify-between text-[10px] text-slate-500 dark:text-slate-400">
        <span>{minLabel}</span>
        <span>{maxLabel}</span>
      </div>
    </div>
  );
}

export default function MatchPredictorPage() {
  const { lang, setLang } = useLanguage();
  const { playStream } = useRadio();
  const isBn = lang === 'bn';

  const initialPersisted = useMemo(() => loadPredictorState(), []);
  const [conditions, setConditions] = useState<SimulatorConditions>(
    () => initialPersisted?.conditions ?? DEFAULT_SIM_CONDITIONS
  );
  const [simIterations, setSimIterations] = useState<200 | 500 | 1000>(
    () => initialPersisted?.simIterations ?? 500
  );
  const [simSeed, setSimSeed] = useState<number>(() => initialPersisted?.simSeed ?? 20261224);
  const [singleSeed, setSingleSeed] = useState<number>(() => initialPersisted?.singleSeed ?? 99173);
  const [savedScenarios, setSavedScenarios] = useState<SavedScenario[]>(() => loadSavedScenarios());
  const [saveFeedback, setSaveFeedback] = useState<string>('');
  const [scenarioFormatFilter, setScenarioFormatFilter] = useState<'all' | SimFormat>('all');
  const [scenarioSort, setScenarioSort] = useState<'newest' | 'win_desc' | 'win_asc' | 'par_desc'>('newest');
  const [compareSlotA, setCompareSlotA] = useState<'current' | string>('current');
  const [compareSlotB, setCompareSlotB] = useState<string>('');

  useEffect(() => {
    savePredictorState({ conditions, simIterations, simSeed, singleSeed });
  }, [conditions, simIterations, simSeed, singleSeed]);

  const opponent = useMemo(() => getOpponentById(conditions.opponentId), [conditions.opponentId]);
  const venue = useMemo(() => getVenueById(conditions.venueId), [conditions.venueId]);
  const baselineStrength = useMemo(
    () => getBaselineTeamStrength(conditions.format, conditions.opponentId),
    [conditions.format, conditions.opponentId]
  );
  const activeBdStrength = conditions.bdStrength ?? baselineStrength.bd;
  const activeOppStrength = conditions.oppStrength ?? baselineStrength.opp;
  const activePitchWear = conditions.pitchWear ?? 3;
  const activeBounce = conditions.bounce ?? 3;
  const strengthDelta = activeBdStrength - activeOppStrength;
  const hasStrengthOverride =
    conditions.bdStrength !== undefined || conditions.oppStrength !== undefined;

  const pitchSummaryLabel = useMemo(() => {
    if (conditions.spin >= 4 && activePitchWear >= 4) {
      return isBn ? 'তীব্র স্পিন-ফাঁদ' : 'Sharp turner';
    }
    if (conditions.pace >= 4 && activeBounce >= 4) {
      return isBn ? 'বাউন্সি সিম ট্র্যাক' : 'Bouncy seam deck';
    }
    if (conditions.batting >= 4 && conditions.spin <= 2 && conditions.pace <= 2) {
      return isBn ? 'রান-সহায়ক পাটা উইকেট' : 'High-scoring road';
    }
    if (conditions.spin >= 4) {
      return isBn ? 'স্পিন সহায়ক' : 'Spin-friendly';
    }
    if (conditions.pace >= 4) {
      return isBn ? 'পেস সহায়ক' : 'Pace-friendly';
    }
    return isBn ? 'ভারসাম্যপূর্ণ উইকেট' : 'Balanced surface';
  }, [conditions.spin, conditions.pace, conditions.batting, activePitchWear, activeBounce, isBn]);

  const prediction = useMemo(() => predictMatchConditions(conditions), [conditions]);

  const monteCarlo = useMemo(
    () => runMonteCarlo(conditions, prediction, simIterations, simSeed),
    [conditions, prediction, simIterations, simSeed]
  );

  const latestMatch = useMemo(
    () => simulateSingleMatch(conditions, prediction, singleSeed),
    [conditions, prediction, singleSeed]
  );

  const filteredScenarios = useMemo(() => {
    const list = savedScenarios.filter(
      (scn) => scenarioFormatFilter === 'all' || scn.conditions.format === scenarioFormatFilter
    );
    if (scenarioSort === 'win_desc') {
      return [...list].sort((a, b) => b.bdWinPct - a.bdWinPct);
    }
    if (scenarioSort === 'win_asc') {
      return [...list].sort((a, b) => a.bdWinPct - b.bdWinPct);
    }
    if (scenarioSort === 'par_desc') {
      return [...list].sort((a, b) => b.expectedBdPar - a.expectedBdPar);
    }
    return list;
  }, [savedScenarios, scenarioFormatFilter, scenarioSort]);

  const currentSnapshot = useMemo(
    () => ({
      id: 'current',
      label: isBn
        ? `বর্তমান সেটআপ · ${conditions.format === 'ODI' ? 'ওয়ানডে' : 'টি-টোয়েন্টি'} বনাম ${opponent.opponentBn}`
        : `Current Setup · ${conditions.format} vs ${opponent.opponentEn}`,
      format: conditions.format,
      venueLabel: isBn ? venue.labelBn : venue.labelEn,
      bdWinPct: prediction.bdWinPct,
      expectedBdPar: prediction.expectedBdPar,
      expectedOppPar: prediction.expectedOppPar,
      tossLabel: isBn
        ? `${conditions.tossWinner === 'bangladesh' ? 'বাংলাদেশ' : 'প্রতিপক্ষ'} · ${conditions.tossDecision === 'bat' ? 'ব্যাটিং' : 'বোলিং'}`
        : `${conditions.tossWinner === 'bangladesh' ? 'BD' : 'Opp'} · ${conditions.tossDecision === 'bat' ? 'Bat' : 'Bowl'}`,
      savedAt: isBn ? 'লাইভ' : 'Live',
    }),
    [isBn, conditions.format, conditions.tossWinner, conditions.tossDecision, opponent, venue, prediction]
  );

  const toCompareEntry = (scn: SavedScenario) => {
    const scnVenue = getVenueById(scn.conditions.venueId);
    return {
      id: scn.id,
      label: scn.label,
      format: scn.conditions.format,
      venueLabel: isBn ? scnVenue.labelBn : scnVenue.labelEn,
      bdWinPct: scn.bdWinPct,
      expectedBdPar: scn.expectedBdPar,
      expectedOppPar: scn.expectedOppPar,
      tossLabel: isBn
        ? `${scn.conditions.tossWinner === 'bangladesh' ? 'বাংলাদেশ' : 'প্রতিপক্ষ'} · ${scn.conditions.tossDecision === 'bat' ? 'ব্যাটিং' : 'বোলিং'}`
        : `${scn.conditions.tossWinner === 'bangladesh' ? 'BD' : 'Opp'} · ${scn.conditions.tossDecision === 'bat' ? 'Bat' : 'Bowl'}`,
      savedAt: scn.savedAt,
    };
  };

  const scenarioComparison = useMemo(() => {
    if (savedScenarios.length === 0) return null;
    const entryA =
      compareSlotA === 'current'
        ? currentSnapshot
        : (() => {
            const matchA = savedScenarios.find((s) => s.id === compareSlotA);
            return matchA ? toCompareEntry(matchA) : currentSnapshot;
          })();
    const matchB =
      savedScenarios.find((s) => s.id === compareSlotB) ||
      savedScenarios.find((s) => s.id !== entryA.id) ||
      savedScenarios[0];
    const entryB = toCompareEntry(matchB);
    return {
      a: entryA,
      b: entryB,
      winDelta: entryA.bdWinPct - entryB.bdWinPct,
      bdParDelta: entryA.expectedBdPar - entryB.expectedBdPar,
      oppParDelta: entryA.expectedOppPar - entryB.expectedOppPar,
    };
  }, [savedScenarios, compareSlotA, compareSlotB, currentSnapshot, isBn]);

  const updateCondition = <K extends keyof SimulatorConditions>(
    key: K,
    value: SimulatorConditions[K]
  ) => {
    setConditions((prev) => ({ ...prev, [key]: value }));
    setSaveFeedback('');
  };

  const handleVenueChange = (venueId: string) => {
    const nextVenue = getVenueById(venueId);
    setConditions((prev) => ({
      ...prev,
      venueId,
      venueContext: nextVenue.isCustom ? prev.venueContext : nextVenue.contextDefault,
      pitchArchetype: nextVenue.isCustom ? prev.pitchArchetype : nextVenue.archetype,
      spin: nextVenue.isCustom ? prev.spin : nextVenue.spin,
      pace: nextVenue.isCustom ? prev.pace : nextVenue.pace,
      batting: nextVenue.isCustom ? prev.batting : nextVenue.batting,
      dew: nextVenue.isCustom ? prev.dew : nextVenue.dew,
      boundaryAvgMeters: nextVenue.isCustom ? prev.boundaryAvgMeters : nextVenue.boundaryAvgMeters,
    }));
    setSaveFeedback('');
  };

  const handlePitchArchetypeChange = (archetype: VenuePitchArchetype) => {
    const defaults = PITCH_ARCHETYPE_DEFAULTS[archetype];
    setConditions((prev) => ({
      ...prev,
      pitchArchetype: archetype,
      spin: defaults.spin,
      pace: defaults.pace,
      batting: defaults.batting,
    }));
    setSaveFeedback('');
  };

  const handleRunSimulation = () => {
    const nextSeed = Math.floor(Math.random() * 1_000_000_000);
    setSimSeed(nextSeed);
    setSingleSeed(nextSeed + 37);
  };

  const handleSimulateOne = () => {
    setSingleSeed(Math.floor(Math.random() * 1_000_000_000));
  };

  const handleRandomScenario = () => {
    const randomOpp = SIM_OPPONENTS[Math.floor(Math.random() * SIM_OPPONENTS.length)];
    const randomVenue = SIM_VENUES.filter((v) => !v.isCustom)[
      Math.floor(Math.random() * (SIM_VENUES.length - 1))
    ];
    const randomFormat: SimFormat = Math.random() > 0.5 ? 'ODI' : 'T20I';
    const randomTiming: MatchTiming = (['day', 'day-night', 'night'] as const)[
      Math.floor(Math.random() * 3)
    ];
    const randomTossWinner: TossWinner = Math.random() > 0.5 ? 'bangladesh' : 'opponent';
    const randomDecision: TossDecision = Math.random() > 0.5 ? 'bat' : 'bowl';
    const bdForm = Math.floor(Math.random() * 15) - 6;
    const oppForm = Math.floor(Math.random() * 15) - 6;

    setConditions({
      format: randomFormat,
      opponentId: randomOpp.id,
      venueId: randomVenue.id,
      venueContext: randomVenue.contextDefault,
      pitchArchetype: randomVenue.archetype,
      spin: randomVenue.spin,
      pace: randomVenue.pace,
      batting: randomVenue.batting,
      dew: randomVenue.dew,
      boundaryAvgMeters: randomVenue.boundaryAvgMeters,
      pitchWear: Math.floor(Math.random() * 5) + 1,
      bounce: Math.floor(Math.random() * 5) + 1,
      bdFormDelta: bdForm,
      oppFormDelta: oppForm,
      tossWinner: randomTossWinner,
      tossDecision: randomDecision,
      matchTiming: randomTiming,
      rainRisk: Math.random() > 0.8 ? 'light' : 'none',
    });
    const nextSeed = Math.floor(Math.random() * 1_000_000_000);
    setSimSeed(nextSeed);
    setSingleSeed(nextSeed + 91);
    setSaveFeedback('');
  };

  const handleReset = () => {
    setConditions(DEFAULT_SIM_CONDITIONS);
    setSimIterations(500);
    setSimSeed(20261224);
    setSingleSeed(99173);
    setSaveFeedback('');
  };

  const handleSaveScenario = () => {
    const label = isBn
      ? `${conditions.format === 'ODI' ? 'ওয়ানডে' : 'টি-টোয়েন্টি'} বনাম ${opponent.opponentBn} · ${venue.labelBn}`
      : `${conditions.format} vs ${opponent.opponentEn} · ${venue.labelEn}`;
    const entry: SavedScenario = {
      id: `scn-${Date.now()}`,
      label,
      savedAt: new Date().toLocaleDateString(isBn ? 'bn-BD' : 'en-US', {
        month: 'short',
        day: 'numeric',
      }),
      conditions: { ...conditions },
      bdWinPct: prediction.bdWinPct,
      expectedBdPar: prediction.expectedBdPar,
      expectedOppPar: prediction.expectedOppPar,
    };
    const next = [entry, ...savedScenarios].slice(0, 8);
    setSavedScenarios(next);
    saveScenariosToStorage(next);
    setSaveFeedback(isBn ? 'দৃশ্যপট সংরক্ষণ করা হয়েছে' : 'Scenario saved locally');
  };

  const handleDeleteScenario = (id: string) => {
    const next = savedScenarios.filter((s) => s.id !== id);
    setSavedScenarios(next);
    saveScenariosToStorage(next);
  };

  const handleLoadScenario = (scenario: SavedScenario) => {
    setConditions(scenario.conditions);
    setSaveFeedback('');
  };

  const bdVenues = useMemo(() => SIM_VENUES.filter((v) => v.isBangladeshVenue), []);
  const overseasVenues = useMemo(() => SIM_VENUES.filter((v) => !v.isBangladeshVenue && !v.isCustom), []);

  const pitchOptions: Array<{ id: VenuePitchArchetype; label: string }> = [
    { id: 'spin', label: isBn ? 'স্পিন সহায়ক' : 'Spin' },
    { id: 'batting', label: isBn ? 'ব্যাটিং পিচ' : 'Batting' },
    { id: 'pace', label: isBn ? 'পেস ও বাউন্স' : 'Pace' },
    { id: 'balanced', label: isBn ? 'ভারসাম্যপূর্ণ' : 'Balanced' },
  ];

  const isCustomModified =
    conditions.venueId === 'custom-venue' ||
    conditions.spin !== venue.spin ||
    conditions.pace !== venue.pace ||
    conditions.batting !== venue.batting ||
    conditions.dew !== venue.dew ||
    conditions.boundaryAvgMeters !== venue.boundaryAvgMeters ||
    activePitchWear !== 3 ||
    activeBounce !== 3 ||
    hasStrengthOverride;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 transition-colors">
      <SEOHead
        title={
          isBn
            ? 'ম্যাচ প্রেডিক্টর সিমুলেটর — ওয়ানডে ও টি-টোয়েন্টি'
            : 'Match Predictor Simulator — ODI & T20I'
        }
        description={
          isBn
            ? 'কাস্টম ভেন্যু, পিচ, শিশির, টস ও প্রতিপক্ষের কন্ডিশন সাজিয়ে বাংলাদেশের ওয়ানডে ও টি-টোয়েন্টি ম্যাচের ফলাফল সিমুলেট করুন।'
            : 'Interactive Bangladesh ODI and T20I match predictor simulator with custom venue, pitch, dew, toss, weather, and opponent conditions.'
        }
      />

      {/* Editorial Hero Header */}
      <section className="bg-gradient-to-br from-flag-600 via-flag-500 to-emerald-800 dark:from-[#042d21] dark:via-[#053b2c] dark:to-slate-950 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="space-y-2.5 max-w-2xl">
              <Link
                to="/fixtures"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-100 hover:text-flag-gold-300 transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{isBn ? 'সময়সূচি ও লাইভ স্কোরে ফিরুন' : 'Back to Fixtures'}</span>
              </Link>
              <h1
                className="text-2xl sm:text-4xl font-bold tracking-tight text-white"
                style={{ textWrap: 'balance' }}
              >
                {isBn
                  ? 'বাংলাদেশ ওয়ানডে ও টি-টোয়েন্টি ম্যাচ প্রেডিক্টর'
                  : 'Bangladesh ODI & T20I Match Predictor'}
              </h1>
              <p className="text-sm sm:text-base text-emerald-50/90 leading-relaxed max-w-xl">
                {isBn
                  ? 'আসল স্টেডিয়াম, পিচের ধরন, শিশির, টস ও প্রতিপক্ষের সাম্প্রতিক ফর্ম সাজিয়ে মুহূর্তেই জয়ের সম্ভাবনা এবং শত শত ম্যাচের সিমুলেশন দেখুন।'
                  : 'Model real stadiums, custom pitch conditions, dew, toss calls, and team form to project win odds and simulate hundreds of matches locally.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <div
                className="inline-flex items-center p-1 rounded-xl bg-white/12 border border-white/20"
                role="group"
                aria-label={isBn ? 'ভাষা নির্বাচন করুন' : 'Switch language'}
              >
                <Languages className="w-3.5 h-3.5 text-emerald-100 mx-1.5 shrink-0" aria-hidden="true" />
                {(['en', 'bn'] as const).map((code) => {
                  const active = lang === code;
                  return (
                    <button
                      key={code}
                      type="button"
                      onClick={() => setLang(code)}
                      aria-pressed={active}
                      className={`min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-white text-flag-700 shadow-xs'
                          : 'text-emerald-50 hover:text-white'
                      }`}
                    >
                      {code === 'en' ? 'EN' : 'বাংলা'}
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                onClick={() =>
                  playStream(
                    buildSimulatedMatchRadioQueue(latestMatch, conditions),
                    `Match Sim · vs ${opponent.opponentEn}`,
                    `সিম রেডিও · বনাম ${opponent.opponentBn}`
                  )
                }
                className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[42px] rounded-xl bg-flag-red-600 hover:bg-flag-red-700 text-xs font-bold text-white transition-colors cursor-pointer whitespace-nowrap"
              >
                <Radio className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{isBn ? 'রেডিও ধারাভাষ্য' : 'Radio Call'}</span>
              </button>
              <button
                type="button"
                onClick={handleRandomScenario}
                className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[42px] rounded-xl bg-white/12 hover:bg-white/20 border border-white/20 text-xs font-semibold text-white transition-colors cursor-pointer whitespace-nowrap"
              >
                <Shuffle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{isBn ? 'র‍্যান্ডম ম্যাচ' : 'Random Matchup'}</span>
              </button>
              <button
                type="button"
                onClick={handleRunSimulation}
                className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[42px] rounded-xl bg-flag-gold-400 hover:bg-flag-gold-300 text-slate-950 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
              >
                <Play className="w-4 h-4 fill-slate-950 shrink-0" aria-hidden="true" />
                <span>
                  {isBn
                    ? `${formatNumber(simIterations, 'bn')}টি ম্যাচ চালান`
                    : `Run ${simIterations.toLocaleString()} Sims`}
                </span>
              </button>
            </div>
          </div>

          {/* Preset Scenario Quick Bar */}
          <div className="mt-6 pt-5 border-t border-white/15 flex items-center gap-2 overflow-x-auto pb-1">
            <span className="text-xs font-medium text-emerald-100/80 whitespace-nowrap shrink-0 mr-1">
              {isBn ? 'প্রিসেট:' : 'Presets:'}
            </span>
            {SIMULATOR_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => {
                  setConditions(preset.conditions);
                  setSaveFeedback('');
                }}
                className="px-3.5 py-2 min-h-[38px] rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-semibold text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isBn ? preset.titleBn : preset.titleEn}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Main Two-Zone Interactive Sandbox */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left / Top Zone: Live Stage (~62%) */}
          <div className="lg:col-span-8 space-y-6">
            {/* Win Probability & Factor Attribution */}
            <WinProbabilityGauge prediction={prediction} opponent={opponent} />

            {/* 4-Column Projected KPI Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 tabular-nums">
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  {isBn ? 'বাংলাদেশের প্রত্যাশিত স্কোর' : 'Projected BD Score'}
                </p>
                <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">
                  {formatNumber(prediction.expectedBdPar, lang)}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                  {formatNumber(prediction.bdRange[0], lang)}–{formatNumber(prediction.bdRange[1], lang)}
                </p>
              </div>

              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  {isBn ? `${opponent.opponentBn} প্রত্যাশিত স্কোর` : `Projected ${opponent.code} Score`}
                </p>
                <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">
                  {formatNumber(prediction.expectedOppPar, lang)}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                  {formatNumber(prediction.oppRange[0], lang)}–{formatNumber(prediction.oppRange[1], lang)}
                </p>
              </div>

              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  {isBn ? 'সিমুলেটেড জয় (বাংলাদেশ)' : 'Simulated BD Wins'}
                </p>
                <p className="mt-1 text-2xl font-bold text-flag-600 dark:text-emerald-400">
                  {formatNumber(monteCarlo.bdWins, lang)}
                  <span className="ml-1 text-xs font-medium text-slate-500 dark:text-slate-400">
                    / {formatNumber(monteCarlo.iterations, lang)}
                  </span>
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                  {formatNumber(monteCarlo.bdWinPct, lang)}% {isBn ? 'জয়ের হার' : 'win rate'}
                </p>
              </div>

              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  {isBn ? 'সেরা টস সিদ্ধান্ত' : 'Best Toss Call'}
                </p>
                <p className="mt-1 text-xl font-bold text-slate-900 dark:text-white">
                  {prediction.recommendedToss === 'bowl'
                    ? isBn
                      ? 'আগে বোলিং'
                      : 'Bowl First'
                    : isBn
                      ? 'আগে ব্যাটিং'
                      : 'Bat First'}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                  +{formatNumber(prediction.tossEdgePct, lang)}% {isBn ? 'বাড়তি সুবিধা' : 'edge'}
                </p>
              </div>
            </div>

            {/* Interactive Charts */}
            <MatchTrajectoryChart
              prediction={prediction}
              monteCarlo={monteCarlo}
              latestMatch={latestMatch}
              opponent={opponent}
            />

            {/* Single Match Simulated Scorecard */}
            <ScenarioScorecard
              match={latestMatch}
              opponent={opponent}
              onSimulateOne={handleSimulateOne}
            />
          </div>

          {/* Right / Bottom Zone: Condition Control Deck (~38%) */}
          <aside className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-6 lg:sticky lg:top-20">
            <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  {isBn ? 'ম্যাচ কন্ডিশন সেটআপ' : 'Match Conditions'}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {isCustomModified
                    ? isBn
                      ? 'কাস্টম প্যারামিটার সক্রিয়'
                      : 'Custom parameters active'
                    : isBn
                      ? venue.cityBn
                      : venue.cityEn}
                </p>
              </div>
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{isBn ? 'রিসেট' : 'Reset'}</span>
              </button>
            </div>

            {/* Format Segmented Toggle */}
            <div className="space-y-2">
              <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                {isBn ? 'ফরম্যাট' : 'Format'}
              </p>
              <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
                {(['ODI', 'T20I'] as const).map((fmt) => {
                  const active = conditions.format === fmt;
                  return (
                    <button
                      key={fmt}
                      type="button"
                      onClick={() =>
                        setConditions((prev) => ({
                          ...prev,
                          format: fmt,
                          bdStrength: undefined,
                          oppStrength: undefined,
                        }))
                      }
                      className={`py-2 min-h-[40px] rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                        active
                          ? 'bg-white dark:bg-slate-900 text-flag-600 dark:text-emerald-400 shadow-sm'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      {fmt === 'ODI'
                        ? isBn
                          ? 'ওয়ানডে (৫০ ওভার)'
                          : 'ODI (50 ov)'
                        : isBn
                          ? 'টি-টোয়েন্টি (২০ ওভার)'
                          : 'T20I (20 ov)'}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Opponent Selector */}
            <div className="space-y-2">
              <label
                htmlFor="sim-opponent"
                className="block text-xs font-semibold text-slate-800 dark:text-slate-200"
              >
                {isBn ? 'প্রতিপক্ষ দল' : 'Opponent Team'}
              </label>
              <select
                id="sim-opponent"
                value={conditions.opponentId}
                onChange={(e) => {
                  const nextOppId = e.target.value;
                  setConditions((prev) => ({
                    ...prev,
                    opponentId: nextOppId,
                    oppStrength: undefined,
                  }));
                  setSaveFeedback('');
                }}
                className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-flag-500/40"
              >
                {SIM_OPPONENTS.map((opp) => (
                  <option key={opp.id} value={opp.id}>
                    {isBn ? `${opp.opponentBn} (${opp.code})` : `${opp.opponentEn} (${opp.code})`}
                  </option>
                ))}
              </select>
            </div>

            {/* Venue Selector */}
            <div className="space-y-2">
              <label
                htmlFor="sim-venue"
                className="block text-xs font-semibold text-slate-800 dark:text-slate-200"
              >
                {isBn ? 'ভেন্যু / স্টেডিয়াম' : 'Venue / Stadium'}
              </label>
              <select
                id="sim-venue"
                value={conditions.venueId}
                onChange={(e) => handleVenueChange(e.target.value)}
                className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-flag-500/40"
              >
                <optgroup label={isBn ? 'বাংলাদেশের মাঠ' : 'Bangladesh Venues'}>
                  {bdVenues.map((v) => (
                    <option key={v.id} value={v.id}>
                      {isBn ? v.labelBn : v.labelEn}
                    </option>
                  ))}
                </optgroup>
                <optgroup label={isBn ? 'বিদেশের মাঠ' : 'Overseas & Neutral Venues'}>
                  {overseasVenues.map((v) => (
                    <option key={v.id} value={v.id}>
                      {isBn ? v.labelBn : v.labelEn}
                    </option>
                  ))}
                </optgroup>
                <option value="custom-venue">
                  {isBn ? 'কাস্টম ভেন্যু ও কন্ডিশন' : 'Custom Venue Conditions'}
                </option>
              </select>

              {/* Venue Context (Home / Neutral / Away) */}
              <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 mt-2">
                {(['home', 'neutral', 'away'] as VenueContext[]).map((ctx) => {
                  const active = conditions.venueContext === ctx;
                  const label =
                    ctx === 'home'
                      ? isBn
                        ? 'হোম'
                        : 'Home'
                      : ctx === 'neutral'
                        ? isBn
                          ? 'নিরপেক্ষ'
                          : 'Neutral'
                        : isBn
                          ? 'অ্যাওয়ে'
                          : 'Away';
                  return (
                    <button
                      key={ctx}
                      type="button"
                      onClick={() => updateCondition('venueContext', ctx)}
                      className={`py-1.5 min-h-[36px] rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                        active
                          ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Pitch Archetype Quick Presets */}
            <div className="space-y-2 pt-3 border-t border-slate-100 dark:border-slate-800">
              <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                {isBn ? 'পিচের ধরন' : 'Pitch Profile'}
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-1.5">
                {pitchOptions.map((opt) => {
                  const active = conditions.pitchArchetype === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handlePitchArchetypeChange(opt.id)}
                      className={`px-3 py-2 min-h-[38px] rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                        active
                          ? 'bg-flag-50 dark:bg-emerald-950/60 border-flag-500 dark:border-emerald-500 text-flag-700 dark:text-emerald-300'
                          : 'bg-slate-50 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Labeled Pitch Condition Sliders */}
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {isBn ? 'পিচ কন্ডিশন' : 'Pitch Conditions'}
                </span>
                <span className="font-semibold text-flag-700 dark:text-emerald-300">
                  {pitchSummaryLabel}
                </span>
              </div>
              <SliderRow
                id="slider-spin"
                label={isBn ? 'স্পিন সহায়তা' : 'Spin Assistance'}
                valueText={`${formatNumber(conditions.spin, lang)} / ${formatNumber(5, lang)}`}
                min={1}
                max={5}
                value={conditions.spin}
                minLabel={isBn ? 'কম' : 'Low'}
                maxLabel={isBn ? 'অনেক বেশি' : 'Heavy turn'}
                onChange={(v) => updateCondition('spin', v)}
              />
              <SliderRow
                id="slider-pace"
                label={isBn ? 'পেস ও সিম মুভমেন্ট' : 'Pace & Seam'}
                valueText={`${formatNumber(conditions.pace, lang)} / ${formatNumber(5, lang)}`}
                min={1}
                max={5}
                value={conditions.pace}
                minLabel={isBn ? 'ধীর' : 'Flat'}
                maxLabel={isBn ? 'ঝোড়ো পেস' : 'Lively seam'}
                onChange={(v) => updateCondition('pace', v)}
              />
              <SliderRow
                id="slider-bounce"
                label={isBn ? 'বাউন্স ও ক্যারি' : 'Bounce & Carry'}
                valueText={`${formatNumber(activeBounce, lang)} / ${formatNumber(5, lang)}`}
                min={1}
                max={5}
                value={activeBounce}
                minLabel={isBn ? 'নিচু বাউন্স' : 'Low skiddy'}
                maxLabel={isBn ? 'বাউন্সি' : 'True bounce'}
                onChange={(v) => updateCondition('bounce', v)}
              />
              <SliderRow
                id="slider-wear"
                label={isBn ? 'পিচের ক্ষয় ও গ্রিপ' : 'Surface Wear & Grip'}
                valueText={`${formatNumber(activePitchWear, lang)} / ${formatNumber(5, lang)}`}
                min={1}
                max={5}
                value={activePitchWear}
                minLabel={isBn ? 'ফ্রেশ পিচ' : 'Fresh deck'}
                maxLabel={isBn ? 'ক্ষয়িষ্ণু' : 'Worn & dry'}
                onChange={(v) => updateCondition('pitchWear', v)}
              />
              <SliderRow
                id="slider-batting"
                label={isBn ? 'ব্যাটিং সুবিধা' : 'Batting Surface'}
                valueText={`${formatNumber(conditions.batting, lang)} / ${formatNumber(5, lang)}`}
                min={1}
                max={5}
                value={conditions.batting}
                minLabel={isBn ? 'কঠিন' : 'Challenging'}
                maxLabel={isBn ? 'রান-বন্যা' : 'Road'}
                onChange={(v) => updateCondition('batting', v)}
              />
              <SliderRow
                id="slider-dew"
                label={isBn ? 'সন্ধ্যার শিশির' : 'Evening Dew'}
                valueText={`${formatNumber(conditions.dew, lang)} / ${formatNumber(5, lang)}`}
                min={0}
                max={5}
                value={conditions.dew}
                minLabel={isBn ? 'শুষ্ক' : 'Dry (0)'}
                maxLabel={isBn ? 'ভারী শিশির' : 'Heavy (5)'}
                onChange={(v) => updateCondition('dew', v)}
              />
              <SliderRow
                id="slider-boundary"
                label={isBn ? 'গড় বাউন্ডারি দৈর্ঘ্য' : 'Avg Boundary Size'}
                valueText={`${formatNumber(conditions.boundaryAvgMeters, lang)} ${isBn ? 'মি.' : 'm'}`}
                min={58}
                max={78}
                value={conditions.boundaryAvgMeters}
                minLabel={isBn ? '৫৮ মি.' : '58m'}
                maxLabel={isBn ? '৭৮ মি.' : '78m'}
                onChange={(v) => updateCondition('boundaryAvgMeters', v)}
              />
            </div>

            {/* Team Strength & Form Sliders */}
            <div className="space-y-4 pt-3 border-t border-slate-100 dark:border-slate-800">
              <div className="flex items-center justify-between gap-2">
                <div className="space-y-0.5">
                  <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    {isBn ? 'দলীয় শক্তি ও ফর্ম' : 'Team Strength & Form'}
                  </span>
                  <span className="block text-[11px] font-semibold tabular-nums text-slate-700 dark:text-slate-200">
                    {strengthDelta === 0
                      ? isBn
                        ? 'সমান রেটিং শক্তি'
                        : 'Even strength rating'
                      : strengthDelta > 0
                        ? isBn
                          ? `বাংলাদেশ +${formatNumber(strengthDelta, 'bn')} এগিয়ে`
                          : `BD +${strengthDelta} edge`
                        : isBn
                          ? `${opponent.opponentBn} +${formatNumber(Math.abs(strengthDelta), 'bn')} এগিয়ে`
                          : `${opponent.code} +${Math.abs(strengthDelta)} edge`}
                  </span>
                </div>
                {hasStrengthOverride && (
                  <button
                    type="button"
                    onClick={() => {
                      setConditions((prev) => ({
                        ...prev,
                        bdStrength: undefined,
                        oppStrength: undefined,
                      }));
                      setSaveFeedback('');
                    }}
                    className="text-[11px] font-bold text-flag-600 dark:text-emerald-400 hover:underline cursor-pointer"
                  >
                    {isBn ? 'বেসলাইন' : 'Reset'}
                  </button>
                )}
              </div>

              <SliderRow
                id="slider-bd-strength"
                label={isBn ? 'বাংলাদেশের শক্তি রেটিং' : 'Bangladesh Strength'}
                valueText={`${formatNumber(activeBdStrength, lang)} / ${formatNumber(95, lang)}`}
                min={40}
                max={95}
                value={activeBdStrength}
                minLabel={isBn ? '৪০' : '40'}
                maxLabel={isBn ? '৯৫' : '95'}
                onChange={(v) => updateCondition('bdStrength', v)}
              />
              <SliderRow
                id="slider-opp-strength"
                label={isBn ? `${opponent.opponentBn}-এর শক্তি রেটিং` : `${opponent.code} Strength`}
                valueText={`${formatNumber(activeOppStrength, lang)} / ${formatNumber(95, lang)}`}
                min={40}
                max={95}
                value={activeOppStrength}
                minLabel={isBn ? '৪০' : '40'}
                maxLabel={isBn ? '৯৫' : '95'}
                onChange={(v) => updateCondition('oppStrength', v)}
              />
              <SliderRow
                id="slider-bd-form"
                label={isBn ? 'বাংলাদেশের সাম্প্রতিক ফর্ম' : 'Bangladesh Form'}
                valueText={`${conditions.bdFormDelta >= 0 ? '+' : ''}${formatNumber(conditions.bdFormDelta, lang)}%`}
                min={-15}
                max={15}
                value={conditions.bdFormDelta}
                minLabel={isBn ? '-১৫%' : '-15%'}
                maxLabel={isBn ? '+১৫%' : '+15%'}
                onChange={(v) => updateCondition('bdFormDelta', v)}
              />
              <SliderRow
                id="slider-opp-form"
                label={isBn ? `${opponent.opponentBn}-এর ফর্ম` : `${opponent.code} Form`}
                valueText={`${conditions.oppFormDelta >= 0 ? '+' : ''}${formatNumber(conditions.oppFormDelta, lang)}%`}
                min={-15}
                max={15}
                value={conditions.oppFormDelta}
                minLabel={isBn ? '-১৫%' : '-15%'}
                maxLabel={isBn ? '+১৫%' : '+15%'}
                onChange={(v) => updateCondition('oppFormDelta', v)}
              />
            </div>

            {/* Toss, Timing & Weather */}
            <div className="space-y-3 pt-3 border-t border-slate-100 dark:border-slate-800">
              <div className="grid grid-cols-2 gap-2.5">
                <div className="space-y-1">
                  <label htmlFor="sim-toss-winner" className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                    {isBn ? 'টস জয়ী' : 'Toss Winner'}
                  </label>
                  <select
                    id="sim-toss-winner"
                    value={conditions.tossWinner}
                    onChange={(e) => updateCondition('tossWinner', e.target.value as TossWinner)}
                    className="w-full min-h-[38px] px-2.5 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-900 dark:text-slate-100"
                  >
                    <option value="bangladesh">{isBn ? 'বাংলাদেশ' : 'Bangladesh'}</option>
                    <option value="opponent">{isBn ? opponent.opponentBn : opponent.opponentEn}</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label htmlFor="sim-toss-decision" className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                    {isBn ? 'টস সিদ্ধান্ত' : 'Toss Decision'}
                  </label>
                  <select
                    id="sim-toss-decision"
                    value={conditions.tossDecision}
                    onChange={(e) => updateCondition('tossDecision', e.target.value as TossDecision)}
                    className="w-full min-h-[38px] px-2.5 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-900 dark:text-slate-100"
                  >
                    <option value="bat">{isBn ? 'আগে ব্যাটিং' : 'Bat First'}</option>
                    <option value="bowl">{isBn ? 'আগে বোলিং' : 'Bowl First'}</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="space-y-1">
                  <label htmlFor="sim-timing" className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                    {isBn ? 'ম্যাচের সময়' : 'Match Timing'}
                  </label>
                  <select
                    id="sim-timing"
                    value={conditions.matchTiming}
                    onChange={(e) => updateCondition('matchTiming', e.target.value as MatchTiming)}
                    className="w-full min-h-[38px] px-2.5 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-900 dark:text-slate-100"
                  >
                    <option value="day">{isBn ? 'দিনের ম্যাচ' : 'Day'}</option>
                    <option value="day-night">{isBn ? 'দিবা-রাত্রি' : 'Day-Night'}</option>
                    <option value="night">{isBn ? 'রাতের ম্যাচ' : 'Night'}</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label htmlFor="sim-rain" className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                    {isBn ? 'বৃষ্টির ঝুঁকি' : 'Rain / DLS'}
                  </label>
                  <select
                    id="sim-rain"
                    value={conditions.rainRisk}
                    onChange={(e) => updateCondition('rainRisk', e.target.value as RainRisk)}
                    className="w-full min-h-[38px] px-2.5 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-900 dark:text-slate-100"
                  >
                    <option value="none">{isBn ? 'পরিষ্কার আকাশ' : 'Clear'}</option>
                    <option value="light">{isBn ? 'হালকা বৃষ্টি' : 'Light Risk'}</option>
                    <option value="heavy">{isBn ? 'ভারী বৃষ্টি' : 'Heavy DLS'}</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Simulation Count & Save Actions */}
            <div className="space-y-3 pt-4 border-t border-slate-100 dark:border-slate-800">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-slate-700 dark:text-slate-300">
                  {isBn ? 'সিমুলেশন সংখ্যা' : 'Simulation Runs'}
                </span>
                <div className="inline-flex gap-1">
                  {([200, 500, 1000] as const).map((cnt) => (
                    <button
                      key={cnt}
                      type="button"
                      onClick={() => setSimIterations(cnt)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold tabular-nums transition-colors cursor-pointer ${
                        simIterations === cnt
                          ? 'bg-flag-500 text-white dark:bg-emerald-500 dark:text-slate-950'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                      }`}
                    >
                      {formatNumber(cnt, lang)}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleRunSimulation}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 min-h-[42px] rounded-xl bg-flag-500 hover:bg-flag-600 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-slate-950 text-xs font-bold transition-colors cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5 fill-current shrink-0" aria-hidden="true" />
                  <span>{isBn ? 'চালান' : 'Run Sims'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleSaveScenario}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 min-h-[42px] rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-900 dark:text-slate-100 text-xs font-semibold transition-colors cursor-pointer"
                >
                  <Bookmark className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{isBn ? 'সংরক্ষণ' : 'Save'}</span>
                </button>
              </div>
              {saveFeedback && (
                <p className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400 text-center">
                  {saveFeedback}
                </p>
              )}
            </div>
          </aside>
        </div>

        {/* Saved Scenarios Local Comparison Section */}
        {savedScenarios.length > 0 && (
          <section className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  {isBn ? 'সংরক্ষিত দৃশ্যপট তুলনা' : 'Saved Scenarios'}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {isBn
                    ? 'আপনার ব্রাউজারে সংরক্ষিত — ফিল্টার করুন, সাজান এবং পাশাপাশি তুলনা করুন'
                    : 'Saved locally in your browser — filter, sort, and compare side by side'}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center rounded-xl bg-slate-100 dark:bg-slate-800 p-0.5">
                  {(['all', 'ODI', 'T20I'] as const).map((fmt) => (
                    <button
                      key={fmt}
                      type="button"
                      onClick={() => setScenarioFormatFilter(fmt)}
                      aria-pressed={scenarioFormatFilter === fmt}
                      className={`min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                        scenarioFormatFilter === fmt
                          ? 'bg-white dark:bg-slate-900 text-flag-700 dark:text-emerald-300 shadow-xs'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                      }`}
                    >
                      {fmt === 'all'
                        ? isBn
                          ? 'সব'
                          : 'All'
                        : fmt === 'ODI'
                          ? isBn
                            ? 'ওয়ানডে'
                            : 'ODI'
                          : isBn
                            ? 'টি-টোয়েন্টি'
                            : 'T20I'}
                    </button>
                  ))}
                </div>

                <label className="inline-flex items-center gap-1.5 min-h-[36px] px-2.5 py-1 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200">
                  <ArrowUpDown className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                  <select
                    value={scenarioSort}
                    onChange={(e) =>
                      setScenarioSort(
                        e.target.value as 'newest' | 'win_desc' | 'win_asc' | 'par_desc'
                      )
                    }
                    aria-label={isBn ? 'দৃশ্যপট সাজান' : 'Sort scenarios'}
                    className="bg-transparent text-xs font-bold text-slate-800 dark:text-slate-100 focus:outline-none cursor-pointer"
                  >
                    <option value="newest" className="bg-white dark:bg-slate-900">
                      {isBn ? 'সাম্প্রতিক' : 'Newest'}
                    </option>
                    <option value="win_desc" className="bg-white dark:bg-slate-900">
                      {isBn ? 'সর্বোচ্চ জয়ের %' : 'Highest BD %'}
                    </option>
                    <option value="win_asc" className="bg-white dark:bg-slate-900">
                      {isBn ? 'সর্বনিম্ন জয়ের %' : 'Lowest BD %'}
                    </option>
                    <option value="par_desc" className="bg-white dark:bg-slate-900">
                      {isBn ? 'সর্বোচ্চ পার স্কোর' : 'Highest BD Par'}
                    </option>
                  </select>
                </label>

                <button
                  type="button"
                  onClick={() => {
                    setSavedScenarios([]);
                    saveScenariosToStorage([]);
                    setCompareSlotA('current');
                    setCompareSlotB('');
                    setScenarioFormatFilter('all');
                    setScenarioSort('newest');
                  }}
                  className="text-xs font-semibold text-rose-600 dark:text-rose-400 hover:underline cursor-pointer px-1"
                >
                  {isBn ? 'সব মুছুন' : 'Clear all'}
                </button>
              </div>
            </div>

            {scenarioComparison && (
              <div
                id="scenario-compare"
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                    <ArrowLeftRight className="w-4 h-4 text-flag-600 dark:text-emerald-400" aria-hidden="true" />
                    <span>{isBn ? 'পাশাপাশি তুলনা' : 'Side-by-Side Comparison'}</span>
                  </div>
                  <span
                    className={`text-xs font-bold px-2.5 py-1 rounded-full tabular-nums ${
                      scenarioComparison.winDelta > 0
                        ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                        : scenarioComparison.winDelta < 0
                          ? 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {scenarioComparison.winDelta === 0
                      ? isBn
                        ? 'সমান সম্ভাবনা'
                        : 'Equal BD odds'
                      : isBn
                        ? `বাংলাদেশ ${scenarioComparison.winDelta > 0 ? '+' : '−'}${formatNumber(Math.abs(scenarioComparison.winDelta), 'bn')}% (ক বনাম খ)`
                        : `BD ${scenarioComparison.winDelta > 0 ? '+' : '−'}${Math.abs(scenarioComparison.winDelta)}% (A vs B)`}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <label className="space-y-1">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      {isBn ? 'দৃশ্যপট ক' : 'Scenario A'}
                    </span>
                    <select
                      value={scenarioComparison.a.id}
                      onChange={(e) => setCompareSlotA(e.target.value)}
                      className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-flag-500/40"
                    >
                      <option value="current" className="bg-white dark:bg-slate-900">
                        {currentSnapshot.label}
                      </option>
                      {savedScenarios.map((scn) => (
                        <option key={scn.id} value={scn.id} className="bg-white dark:bg-slate-900">
                          {scn.label} ({scn.bdWinPct}%)
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="space-y-1">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      {isBn ? 'দৃশ্যপট খ' : 'Scenario B'}
                    </span>
                    <select
                      value={scenarioComparison.b.id}
                      onChange={(e) => setCompareSlotB(e.target.value)}
                      className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-flag-500/40"
                    >
                      {savedScenarios.map((scn) => (
                        <option key={scn.id} value={scn.id} className="bg-white dark:bg-slate-900">
                          {scn.label} ({scn.bdWinPct}%)
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                  {[
                    {
                      label: isBn ? 'বাংলাদেশের জয়ের সম্ভাবনা' : 'BD Win %',
                      aVal: scenarioComparison.a.bdWinPct,
                      bVal: scenarioComparison.b.bdWinPct,
                      suffix: '%',
                      delta: scenarioComparison.winDelta,
                      max: 100,
                    },
                    {
                      label: isBn ? 'বাংলাদেশ পার স্কোর' : 'Expected BD Par',
                      aVal: scenarioComparison.a.expectedBdPar,
                      bVal: scenarioComparison.b.expectedBdPar,
                      suffix: '',
                      delta: scenarioComparison.bdParDelta,
                      max: Math.max(scenarioComparison.a.expectedBdPar, scenarioComparison.b.expectedBdPar, 200),
                    },
                    {
                      label: isBn ? 'প্রতিপক্ষ পার স্কোর' : 'Expected Opp Par',
                      aVal: scenarioComparison.a.expectedOppPar,
                      bVal: scenarioComparison.b.expectedOppPar,
                      suffix: '',
                      delta: scenarioComparison.oppParDelta,
                      max: Math.max(scenarioComparison.a.expectedOppPar, scenarioComparison.b.expectedOppPar, 200),
                    },
                  ].map((metric) => (
                    <div
                      key={metric.label}
                      className="rounded-xl bg-slate-50 dark:bg-slate-800/70 p-3 space-y-2 tabular-nums"
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                        <span>{metric.label}</span>
                        <span className="font-bold text-slate-700 dark:text-slate-200">
                          {metric.delta === 0
                            ? '0'
                            : `${metric.delta > 0 ? '+' : '−'}${isBn ? formatNumber(Math.abs(metric.delta), 'bn') : Math.abs(metric.delta)}${metric.suffix}`}
                        </span>
                      </div>
                      <div className="space-y-1.5">
                        <div className="space-y-0.5">
                          <div className="flex justify-between text-xs font-bold text-flag-700 dark:text-emerald-400">
                            <span>{isBn ? 'ক' : 'A'}</span>
                            <span>
                              {isBn ? formatNumber(metric.aVal, 'bn') : metric.aVal}
                              {metric.suffix}
                            </span>
                          </div>
                          <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                            <div
                              className="h-full bg-flag-500 dark:bg-emerald-500 transition-all duration-300"
                              style={{ width: `${Math.min(100, Math.round((metric.aVal / metric.max) * 100))}%` }}
                            />
                          </div>
                        </div>
                        <div className="space-y-0.5">
                          <div className="flex justify-between text-xs font-bold text-slate-600 dark:text-slate-300">
                            <span>{isBn ? 'খ' : 'B'}</span>
                            <span>
                              {isBn ? formatNumber(metric.bVal, 'bn') : metric.bVal}
                              {metric.suffix}
                            </span>
                          </div>
                          <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                            <div
                              className="h-full bg-slate-400 dark:bg-slate-500 transition-all duration-300"
                              style={{ width: `${Math.min(100, Math.round((metric.bVal / metric.max) * 100))}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-3 text-[11px] text-slate-500 dark:text-slate-400 pt-1 border-t border-slate-100 dark:border-slate-800">
                  <div className="truncate">
                    <span className="font-bold text-slate-700 dark:text-slate-200">
                      {isBn ? 'ক: ' : 'A: '}
                    </span>
                    {scenarioComparison.a.tossLabel} · {scenarioComparison.a.venueLabel}
                  </div>
                  <div className="truncate text-right">
                    <span className="font-bold text-slate-700 dark:text-slate-200">
                      {isBn ? 'খ: ' : 'B: '}
                    </span>
                    {scenarioComparison.b.tossLabel} · {scenarioComparison.b.venueLabel}
                  </div>
                </div>
              </div>
            )}

            {filteredScenarios.length === 0 ? (
              <div className="bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 rounded-2xl p-6 text-center space-y-2">
                <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  {isBn
                    ? 'নির্বাচিত ফরম্যাটে কোনো সংরক্ষিত দৃশ্যপট নেই।'
                    : 'No saved scenarios match the selected format filter.'}
                </p>
                <button
                  type="button"
                  onClick={() => setScenarioFormatFilter('all')}
                  className="text-xs font-bold text-flag-600 dark:text-emerald-400 hover:underline cursor-pointer"
                >
                  {isBn ? 'সব দৃশ্যপট দেখান' : 'Show all scenarios'}
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {filteredScenarios.map((scn) => {
                  const isSelectedB = scenarioComparison?.b.id === scn.id;
                  return (
                    <div
                      key={scn.id}
                      className={`bg-white dark:bg-slate-900 border rounded-2xl p-4 flex flex-col justify-between gap-3 transition-colors ${
                        isSelectedB
                          ? 'border-flag-500 dark:border-emerald-500'
                          : 'border-slate-200 dark:border-slate-800 hover:border-flag-500/60 dark:hover:border-emerald-500/60'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => handleLoadScenario(scn)}
                        className="text-left space-y-1.5 cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                            {scn.conditions.format === 'ODI'
                              ? isBn
                                ? 'ওয়ানডে'
                                : 'ODI'
                              : isBn
                                ? 'টি-টোয়েন্টি'
                                : 'T20I'}
                          </span>
                          <span className="text-[10px] text-slate-400 dark:text-slate-500 tabular-nums">
                            {scn.savedAt}
                          </span>
                        </div>
                        <p className="text-xs font-bold text-slate-900 dark:text-white line-clamp-2">
                          {scn.label}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                          {isBn
                            ? `পার ${formatNumber(scn.expectedBdPar, 'bn')} / ${formatNumber(scn.expectedOppPar, 'bn')}`
                            : `Par ${scn.expectedBdPar} / ${scn.expectedOppPar}`}
                        </p>
                      </button>

                      <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-slate-100 dark:border-slate-800 tabular-nums">
                        <span className="text-sm font-bold text-flag-600 dark:text-emerald-400">
                          {isBn
                            ? `বাংলাদেশ ${formatNumber(scn.bdWinPct, 'bn')}%`
                            : `BD ${scn.bdWinPct}%`}
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setCompareSlotB(scn.id);
                              document
                                .getElementById('scenario-compare')
                                ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                            }}
                            className={`px-2 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                              isSelectedB
                                ? 'bg-flag-50 dark:bg-emerald-950/60 text-flag-700 dark:text-emerald-300'
                                : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100'
                            }`}
                          >
                            {isBn ? 'তুলনা' : 'Compare'}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteScenario(scn.id)}
                            aria-label={isBn ? 'দৃশ্যপট মুছুন' : 'Delete scenario'}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* Transparent Methodology Note */}
        <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed max-w-3xl pb-4">
          {isBn
            ? 'পদ্ধতি: এই সিমুলেটরটি বাংলাদেশের বাস্তব মুখোমুখি ওডিআই ও টি-টোয়েন্টি রেকর্ড, স্টেডিয়ামের গড় পার স্কোর ও পিচ রেটিং এবং আপনার নির্বাচিত শিশির, টস, আবহাওয়া ও ফর্ম প্যারামিটার মিলিয়ে সম্পূর্ণ ব্রাউজারে চলে। এটি বিশ্লেষণমূলক ও বিনোদনমূলক পূর্বাভাস।'
            : 'Methodology: Probabilities blend Cricketer.bd’s historical ODI and T20I head-to-head records with real Bangladesh stadium par scores, pitch profiles, and your custom dew, toss, weather, and form adjustments. Everything runs locally in your browser with zero external database calls.'}
        </p>
      </main>
    </div>
  );
}
