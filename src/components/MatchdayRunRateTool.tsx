import React, { useEffect, useMemo, useState } from 'react';
import { Calculator, RotateCcw, TrendingUp, Zap } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { formatNumber } from '../i18n/translations';

type CalcMode = 'chase' | 'project';

interface CalcState {
  mode: CalcMode;
  totalOvers: number;
  target: number;
  score: number;
  wickets: number;
  ballsFaced: number;
}

const STORAGE_KEY = 'cricketerbd_matchday_calc_v1';

const DEFAULT_STATE: CalcState = {
  mode: 'chase',
  totalOvers: 20,
  target: 180,
  score: 112,
  wickets: 3,
  ballsFaced: 78, // 13.0 overs
};

interface ScenarioPreset {
  id: string;
  labelEn: string;
  labelBn: string;
  state: CalcState;
}

const SCENARIO_PRESETS: ScenarioPreset[] = [
  {
    id: 't20-180',
    labelEn: 'T20 180 Chase',
    labelBn: 'টি-টোয়েন্টি ১৮০ চেজ',
    state: { mode: 'chase', totalOvers: 20, target: 180, score: 112, wickets: 3, ballsFaced: 78 },
  },
  {
    id: 'death-5',
    labelEn: '54 off 30 Balls',
    labelBn: '৩০ বলে ৫৪',
    state: { mode: 'chase', totalOvers: 20, target: 185, score: 131, wickets: 4, ballsFaced: 90 },
  },
  {
    id: 'odi-285',
    labelEn: 'ODI 285 Chase',
    labelBn: 'ওয়ানডে ২৮৫ চেজ',
    state: { mode: 'chase', totalOvers: 50, target: 285, score: 164, wickets: 3, ballsFaced: 192 },
  },
  {
    id: 'mirpur-1st',
    labelEn: 'Mirpur 1st Inn',
    labelBn: 'মিরপুর ১ম ইনিংস',
    state: { mode: 'project', totalOvers: 20, target: 165, score: 94, wickets: 3, ballsFaced: 75 },
  },
];

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

function normalizeDigits(raw: string): string {
  let out = raw;
  BN_DIGITS.forEach((bn, idx) => {
    out = out.replaceAll(bn, String(idx));
  });
  return out;
}

function ballsToOversText(balls: number): string {
  const safe = Math.max(0, Math.floor(balls));
  const ov = Math.floor(safe / 6);
  const rem = safe % 6;
  return `${ov}.${rem}`;
}

function formatOversLocalized(balls: number, lang: 'en' | 'bn'): string {
  const safe = Math.max(0, Math.floor(balls));
  const ov = Math.floor(safe / 6);
  const rem = safe % 6;
  return `${formatNumber(ov, lang)}.${formatNumber(rem, lang)}`;
}

function formatRate(val: number, lang: 'en' | 'bn'): string {
  if (!Number.isFinite(val)) return '—';
  const rounded = Math.max(0, val).toFixed(2);
  if (lang !== 'bn') return rounded;
  return rounded.replace(/\d/g, (d) => BN_DIGITS[Number(d)] ?? d);
}

function parseCricketOversToBalls(rawInput: string, maxBalls: number): number | null {
  const cleaned = normalizeDigits(rawInput).replace(/[^\d.]/g, '');
  if (!cleaned) return 0;
  const parts = cleaned.split('.');
  const ov = Number.parseInt(parts[0] || '0', 10);
  if (Number.isNaN(ov) || ov < 0) return null;
  const ballStr = parts[1] ? parts[1].slice(0, 1) : '0';
  const b = Math.min(5, Math.max(0, Number.parseInt(ballStr || '0', 10) || 0));
  return Math.min(maxBalls, ov * 6 + b);
}

function loadSavedState(): CalcState {
  if (typeof window === 'undefined') return DEFAULT_STATE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<CalcState>;
    const totalOvers =
      typeof parsed.totalOvers === 'number' && parsed.totalOvers >= 1 && parsed.totalOvers <= 90
        ? Math.floor(parsed.totalOvers)
        : DEFAULT_STATE.totalOvers;
    const maxBalls = totalOvers * 6;
    return {
      mode: parsed.mode === 'project' ? 'project' : 'chase',
      totalOvers,
      target:
        typeof parsed.target === 'number' && parsed.target >= 1 && parsed.target <= 999
          ? Math.floor(parsed.target)
          : DEFAULT_STATE.target,
      score:
        typeof parsed.score === 'number' && parsed.score >= 0 && parsed.score <= 999
          ? Math.floor(parsed.score)
          : DEFAULT_STATE.score,
      wickets:
        typeof parsed.wickets === 'number' && parsed.wickets >= 0 && parsed.wickets <= 10
          ? Math.floor(parsed.wickets)
          : DEFAULT_STATE.wickets,
      ballsFaced:
        typeof parsed.ballsFaced === 'number' && parsed.ballsFaced >= 0
          ? Math.min(maxBalls, Math.floor(parsed.ballsFaced))
          : DEFAULT_STATE.ballsFaced,
    };
  } catch {
    return DEFAULT_STATE;
  }
}

export default function MatchdayRunRateTool() {
  const { lang } = useLanguage();
  const [state, setState] = useState<CalcState>(() => loadSavedState());
  const [oversDraft, setOversDraft] = useState(() => ballsToOversText(loadSavedState().ballsFaced));

  // Persist locally (zero Firestore)
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage errors
    }
  }, [state]);

  const maxBalls = Math.max(6, state.totalOvers * 6);

  const metrics = useMemo(() => {
    const ballsFaced = Math.min(maxBalls, Math.max(0, state.ballsFaced));
    const ballsRemaining = Math.max(0, maxBalls - ballsFaced);
    const runsNeeded = Math.max(0, state.target - state.score);
    const crr = ballsFaced > 0 ? (state.score / ballsFaced) * 6 : 0;
    const rrr = ballsRemaining > 0 ? (runsNeeded / ballsRemaining) * 6 : runsNeeded > 0 ? Infinity : 0;
    const runsPerBall = ballsRemaining > 0 ? runsNeeded / ballsRemaining : runsNeeded > 0 ? Infinity : 0;
    const wicketsInHand = Math.max(0, 10 - state.wickets);

    // Projections for 1st innings
    const remOvers = ballsRemaining / 6;
    const parFinish = Math.round(state.score + crr * remOvers);
    const deathBoost = Math.round(state.score + (crr + 2) * remOvers);
    const assaultFinish = Math.round(state.score + (crr + 3.5) * remOvers);
    // Wicket-adjusted finish factor (0.72 to 1.18)
    const wicketFactor = 0.72 + (wicketsInHand / 10) * 0.46;
    const realisticFinish = Math.round(state.score + crr * wicketFactor * remOvers);

    const isWon = state.mode === 'chase' && state.score >= state.target;
    const isAllOut = state.wickets >= 10;
    const isInningsDone = ballsRemaining === 0;

    let verdictEn = '';
    let verdictBn = '';
    let tone: 'emerald' | 'amber' | 'rose' = 'emerald';

    if (state.mode === 'chase') {
      if (isWon) {
        verdictEn = `Target reached with ${ballsRemaining} balls & ${wicketsInHand} wkts in hand`;
        verdictBn = `${formatNumber(ballsRemaining, 'bn')} বল ও ${formatNumber(wicketsInHand, 'bn')} উইকেট হাতে রেখে লক্ষ্য পূরণ`;
        tone = 'emerald';
      } else if (isAllOut || isInningsDone) {
        verdictEn = `Fell short by ${runsNeeded} run${runsNeeded === 1 ? '' : 's'}`;
        verdictBn = `${formatNumber(runsNeeded, 'bn')} রানে লক্ষ্য হাতছাড়া`;
        tone = 'rose';
      } else if (rrr <= crr - 0.5) {
        verdictEn = 'Ahead of the ask — cruising steadily';
        verdictBn = 'লক্ষ্যের চেয়ে এগিয়ে — স্বস্তিদায়ক অবস্থান';
        tone = 'emerald';
      } else if (rrr <= crr + 1.25) {
        verdictEn = 'Neck and neck — every over counts';
        verdictBn = 'সমান লড়াই — প্রতিটি ওভারই গুরুত্বপূর্ণ';
        tone = 'amber';
      } else if (rrr <= 11.5) {
        verdictEn = 'Steep chase — needs quick boundaries';
        verdictBn = 'কঠিন লক্ষ্য — দ্রুত বাউন্ডারি দরকার';
        tone = 'rose';
      } else {
        verdictEn = 'Very tough ask — big assault required';
        verdictBn = 'অত্যন্ত কঠিন সমীকরণ — বড় আক্রমণ প্রয়োজন';
        tone = 'rose';
      }
    } else {
      if (isAllOut || isInningsDone) {
        verdictEn = `Innings complete at ${state.score}/${state.wickets}`;
        verdictBn = `ইনিংস শেষ — ${formatNumber(state.score, 'bn')}/${formatNumber(state.wickets, 'bn')}`;
        tone = 'emerald';
      } else if (wicketsInHand >= 7 && crr >= 6) {
        verdictEn = 'Strong platform — big finish on the cards';
        verdictBn = 'দারুণ ভিত্তি — বড় স্কোরের ইঙ্গিত';
        tone = 'emerald';
      } else if (wicketsInHand <= 3) {
        verdictEn = 'Rebuilding phase — protect wickets first';
        verdictBn = 'চাপে দল — আগে উইকেট ধরে খেলা জরুরি';
        tone = 'rose';
      } else {
        verdictEn = 'Steady pace — death overs will decide';
        verdictBn = 'স্থিতিশীল গতি — শেষ ওভারগুলোই ভাগ্য গড়বে';
        tone = 'amber';
      }
    }

    return {
      ballsFaced,
      ballsRemaining,
      runsNeeded,
      crr,
      rrr,
      runsPerBall,
      wicketsInHand,
      parFinish,
      deathBoost,
      assaultFinish,
      realisticFinish,
      isWon,
      isAllOut,
      isInningsDone,
      verdictEn,
      verdictBn,
      tone,
    };
  }, [maxBalls, state]);

  const applyPreset = (preset: ScenarioPreset) => {
    setState(preset.state);
    setOversDraft(ballsToOversText(preset.state.ballsFaced));
  };

  const handleSetFormatOvers = (overs: number) => {
    const newMax = overs * 6;
    setState((prev) => {
      const clampedBalls = Math.min(prev.ballsFaced, newMax);
      setOversDraft(ballsToOversText(clampedBalls));
      return { ...prev, totalOvers: overs, ballsFaced: clampedBalls };
    });
  };

  const handleNumberInput = (field: 'target' | 'score' | 'wickets' | 'totalOvers', raw: string) => {
    const digits = normalizeDigits(raw).replace(/[^\d]/g, '');
    const parsed = digits === '' ? 0 : Number.parseInt(digits, 10);
    if (Number.isNaN(parsed)) return;

    setState((prev) => {
      if (field === 'totalOvers') {
        const clampedOvers = Math.min(90, Math.max(1, parsed || 1));
        const clampedBalls = Math.min(prev.ballsFaced, clampedOvers * 6);
        setOversDraft(ballsToOversText(clampedBalls));
        return { ...prev, totalOvers: clampedOvers, ballsFaced: clampedBalls };
      }
      if (field === 'wickets') {
        return { ...prev, wickets: Math.min(10, Math.max(0, parsed)) };
      }
      if (field === 'target') {
        return { ...prev, target: Math.min(999, Math.max(1, parsed)) };
      }
      return { ...prev, score: Math.min(999, Math.max(0, parsed)) };
    });
  };

  const handleOversInput = (raw: string) => {
    setOversDraft(raw);
    const parsedBalls = parseCricketOversToBalls(raw, maxBalls);
    if (parsedBalls !== null) {
      setState((prev) => ({ ...prev, ballsFaced: parsedBalls }));
    }
  };

  const handleOversBlur = () => {
    setOversDraft(ballsToOversText(state.ballsFaced));
  };

  // Live one-thumb ball stepper
  const handleBallAction = (runs: number, isWicket = false) => {
    setState((prev) => {
      const limit = prev.totalOvers * 6;
      if (prev.ballsFaced >= limit || prev.wickets >= 10) return prev;
      const nextBalls = Math.min(limit, prev.ballsFaced + 1);
      const nextScore = Math.min(999, prev.score + runs);
      const nextWickets = isWicket ? Math.min(10, prev.wickets + 1) : prev.wickets;
      setOversDraft(ballsToOversText(nextBalls));
      return { ...prev, ballsFaced: nextBalls, score: nextScore, wickets: nextWickets };
    });
  };

  const handleUndoBall = () => {
    setState((prev) => {
      if (prev.ballsFaced <= 0) return prev;
      const nextBalls = prev.ballsFaced - 1;
      setOversDraft(ballsToOversText(nextBalls));
      return { ...prev, ballsFaced: nextBalls };
    });
  };

  const handleReset = () => {
    setState(DEFAULT_STATE);
    setOversDraft(ballsToOversText(DEFAULT_STATE.ballsFaced));
  };

  const maxBarRate = Math.max(12, metrics.crr, Number.isFinite(metrics.rrr) ? metrics.rrr : 0, 1);
  const crrBarPct = Math.min(100, Math.round((metrics.crr / maxBarRate) * 100));
  const rrrBarPct = Number.isFinite(metrics.rrr)
    ? Math.min(100, Math.round((metrics.rrr / maxBarRate) * 100))
    : 100;

  const toneBadgeClass =
    metrics.tone === 'emerald'
      ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800/70 text-emerald-800 dark:text-emerald-300'
      : metrics.tone === 'amber'
        ? 'bg-amber-50 dark:bg-amber-950/50 border-amber-200 dark:border-amber-800/70 text-amber-800 dark:text-amber-300'
        : 'bg-rose-50 dark:bg-rose-950/50 border-rose-200 dark:border-rose-800/70 text-rose-800 dark:text-rose-300';

  const maxProjected = Math.max(metrics.assaultFinish, metrics.parFinish, state.score, 100);

  return (
    <section
      id="matchday-tools"
      aria-labelledby="matchday-tools-heading"
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-8 md:pb-12 scroll-mt-20"
    >
      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-gray-200/90 dark:border-slate-800 shadow-xs overflow-hidden">
        {/* Top Header */}
        <div className="p-5 sm:p-6 border-b border-gray-100 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[11px] font-black uppercase tracking-widest text-flag-600 dark:text-emerald-400 inline-flex items-center gap-1.5">
              <Calculator className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{lang === 'bn' ? 'লাইভ ম্যাচডে টুল' : 'Live Matchday Utility'}</span>
            </p>
            <h2
              id="matchday-tools-heading"
              className="mt-1 text-2xl sm:text-3xl font-extrabold text-gray-900 dark:text-slate-100 uppercase tracking-tight"
            >
              {lang === 'bn' ? (
                <>
                  রান-রেট ও <span className="text-flag-500 dark:text-emerald-400">টার্গেট ক্যালকুলেটর</span>
                </>
              ) : (
                <>
                  Run Rate & <span className="text-flag-500 dark:text-emerald-400">Chase Calculator</span>
                </>
              )}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Mode Switcher */}
            <div
              role="tablist"
              aria-label={lang === 'bn' ? 'ক্যালকুলেটর মোড' : 'Calculator mode'}
              className="inline-flex p-1 rounded-xl bg-gray-100 dark:bg-slate-800 border border-gray-200/80 dark:border-slate-700"
            >
              <button
                type="button"
                role="tab"
                aria-selected={state.mode === 'chase'}
                onClick={() => setState((prev) => ({ ...prev, mode: 'chase' }))}
                className={`min-h-[36px] px-3 rounded-lg text-xs font-extrabold transition-colors cursor-pointer whitespace-nowrap inline-flex items-center gap-1.5 ${
                  state.mode === 'chase'
                    ? 'bg-white dark:bg-slate-900 text-flag-700 dark:text-emerald-400 shadow-xs'
                    : 'text-gray-600 dark:text-slate-400 hover:text-gray-900 dark:hover:text-white'
                }`}
              >
                <Zap className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{lang === 'bn' ? 'চেজ মোড' : 'Target Chase'}</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={state.mode === 'project'}
                onClick={() => setState((prev) => ({ ...prev, mode: 'project' }))}
                className={`min-h-[36px] px-3 rounded-lg text-xs font-extrabold transition-colors cursor-pointer whitespace-nowrap inline-flex items-center gap-1.5 ${
                  state.mode === 'project'
                    ? 'bg-white dark:bg-slate-900 text-flag-700 dark:text-emerald-400 shadow-xs'
                    : 'text-gray-600 dark:text-slate-400 hover:text-gray-900 dark:hover:text-white'
                }`}
              >
                <TrendingUp className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{lang === 'bn' ? '১ম ইনিংস প্রজেক্ট' : 'Score Projector'}</span>
              </button>
            </div>

            <button
              type="button"
              onClick={handleReset}
              aria-label={lang === 'bn' ? 'রিসেট করুন' : 'Reset calculator'}
              className="min-h-[38px] px-3 rounded-xl border border-gray-200 dark:border-slate-700 text-xs font-bold text-gray-600 dark:text-slate-300 hover:border-flag-500 hover:text-flag-700 dark:hover:text-emerald-300 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{lang === 'bn' ? 'রিসেট' : 'Reset'}</span>
            </button>
          </div>
        </div>

        <div className="p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Controls Column */}
          <div className="lg:col-span-6 space-y-5">
            {/* Quick Scenarios & Format Buttons */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center gap-1.5">
                {[10, 20, 50].map((ov) => {
                  const active = state.totalOvers === ov;
                  return (
                    <button
                      key={ov}
                      type="button"
                      onClick={() => handleSetFormatOvers(ov)}
                      className={`min-h-[32px] px-3 rounded-lg text-xs font-extrabold transition-colors cursor-pointer tabular-nums ${
                        active
                          ? 'bg-flag-600 dark:bg-emerald-600 text-white'
                          : 'bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-slate-300 hover:bg-gray-200 dark:hover:bg-slate-700'
                      }`}
                    >
                      {formatNumber(ov, lang)} {lang === 'bn' ? 'ওভার' : 'OV'}
                    </button>
                  );
                })}
                <span className="mx-1 text-gray-300 dark:text-slate-700 hidden sm:inline">|</span>
                {SCENARIO_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => applyPreset(preset)}
                    className="min-h-[32px] px-2.5 rounded-lg border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800/60 hover:border-flag-500 dark:hover:border-emerald-500 text-[11px] font-bold text-gray-700 dark:text-slate-300 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {lang === 'bn' ? preset.labelBn : preset.labelEn}
                  </button>
                ))}
              </div>
            </div>

            {/* Numeric Inputs Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {state.mode === 'chase' && (
                <label className="block space-y-1">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-gray-500 dark:text-slate-400">
                    {lang === 'bn' ? 'টার্গেট' : 'Target'}
                  </span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={String(state.target)}
                    onChange={(e) => handleNumberInput('target', e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-base font-black text-gray-900 dark:text-white tabular-nums focus:outline-none focus:ring-2 focus:ring-flag-500/40 focus:border-flag-500"
                  />
                </label>
              )}

              <label className="block space-y-1">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-gray-500 dark:text-slate-400">
                  {lang === 'bn' ? 'বর্তমান রান' : 'Runs'}
                </span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={String(state.score)}
                  onChange={(e) => handleNumberInput('score', e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-base font-black text-gray-900 dark:text-white tabular-nums focus:outline-none focus:ring-2 focus:ring-flag-500/40 focus:border-flag-500"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-gray-500 dark:text-slate-400">
                  {lang === 'bn' ? 'ওভার (যেমন 13.2)' : 'Overs (13.2)'}
                </span>
                <input
                  type="text"
                  inputMode="decimal"
                  value={oversDraft}
                  onChange={(e) => handleOversInput(e.target.value)}
                  onBlur={handleOversBlur}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-base font-black text-gray-900 dark:text-white tabular-nums focus:outline-none focus:ring-2 focus:ring-flag-500/40 focus:border-flag-500"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-gray-500 dark:text-slate-400">
                  {lang === 'bn' ? 'উইকেট' : 'Wickets'}
                </span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={String(state.wickets)}
                  onChange={(e) => handleNumberInput('wickets', e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-base font-black text-gray-900 dark:text-white tabular-nums focus:outline-none focus:ring-2 focus:ring-flag-500/40 focus:border-flag-500"
                />
              </label>

              {state.mode === 'project' && (
                <label className="block space-y-1">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-gray-500 dark:text-slate-400">
                    {lang === 'bn' ? 'মোট ওভার' : 'Max Overs'}
                  </span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={String(state.totalOvers)}
                    onChange={(e) => handleNumberInput('totalOvers', e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-base font-black text-gray-900 dark:text-white tabular-nums focus:outline-none focus:ring-2 focus:ring-flag-500/40 focus:border-flag-500"
                  />
                </label>
              )}
            </div>

            {/* One-Thumb Live Ball Steppers */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-gray-500 dark:text-slate-400">
                  {lang === 'bn' ? 'এক ট্যাপে পরের বল যোগ করুন' : 'Tap next ball (live tracker)'}
                </p>
                <button
                  type="button"
                  onClick={handleUndoBall}
                  disabled={state.ballsFaced <= 0}
                  className="text-[11px] font-bold text-gray-500 hover:text-flag-600 dark:hover:text-emerald-400 disabled:opacity-40 cursor-pointer"
                >
                  {lang === 'bn' ? '-১ বল' : '-1 ball'}
                </button>
              </div>
              <div className="grid grid-cols-6 gap-2">
                {[
                  { label: '0', sub: lang === 'bn' ? 'ডট' : 'Dot', runs: 0, wkt: false, cls: 'bg-gray-100 dark:bg-slate-800 text-gray-800 dark:text-slate-200 hover:bg-gray-200 dark:hover:bg-slate-700' },
                  { label: '+1', sub: lang === 'bn' ? 'রান' : 'Run', runs: 1, wkt: false, cls: 'bg-gray-100 dark:bg-slate-800 text-gray-800 dark:text-slate-200 hover:bg-gray-200 dark:hover:bg-slate-700' },
                  { label: '+2', sub: lang === 'bn' ? 'রান' : 'Runs', runs: 2, wkt: false, cls: 'bg-gray-100 dark:bg-slate-800 text-gray-800 dark:text-slate-200 hover:bg-gray-200 dark:hover:bg-slate-700' },
                  { label: '+4', sub: lang === 'bn' ? 'চার' : 'Four', runs: 4, wkt: false, cls: 'bg-emerald-600 hover:bg-emerald-700 text-white' },
                  { label: '+6', sub: lang === 'bn' ? 'ছক্কা' : 'Six', runs: 6, wkt: false, cls: 'bg-amber-400 hover:bg-amber-500 text-slate-950' },
                  { label: 'W', sub: lang === 'bn' ? 'আউট' : 'Out', runs: 0, wkt: true, cls: 'bg-flag-red-600 hover:bg-flag-red-700 text-white' },
                ].map((btn) => (
                  <button
                    key={btn.label}
                    type="button"
                    onClick={() => handleBallAction(btn.runs, btn.wkt)}
                    disabled={metrics.isInningsDone || metrics.isAllOut}
                    className={`min-h-[48px] rounded-xl font-black text-sm flex flex-col items-center justify-center transition-all active:scale-95 cursor-pointer disabled:opacity-40 ${btn.cls}`}
                  >
                    <span className="leading-none tabular-nums">
                      {btn.label === 'W' ? 'W' : btn.label === '0' ? formatNumber(0, lang) : `+${formatNumber(btn.runs, lang)}`}
                    </span>
                    <span className="text-[9px] font-bold opacity-80 mt-0.5">{btn.sub}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right Results Column */}
          <div className="lg:col-span-6 rounded-2xl bg-gray-50 dark:bg-slate-800/50 border border-gray-200/80 dark:border-slate-700/80 p-4 sm:p-5 flex flex-col justify-between gap-4">
            {/* Live Match Verdict */}
            <div className={`rounded-xl border px-3.5 py-2.5 flex items-center justify-between gap-3 ${toneBadgeClass}`}>
              <p className="text-xs sm:text-sm font-extrabold leading-snug">
                {lang === 'bn' ? metrics.verdictBn : metrics.verdictEn}
              </p>
              <span className="text-xs font-black tabular-nums whitespace-nowrap shrink-0">
                {formatNumber(state.score, lang)}/{formatNumber(state.wickets, lang)} ({formatOversLocalized(metrics.ballsFaced, lang)})
              </span>
            </div>

            {state.mode === 'chase' ? (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="rounded-xl bg-white dark:bg-slate-900 border border-gray-200/80 dark:border-slate-800 p-3">
                    <p className="text-[10px] font-extrabold uppercase tracking-wider text-gray-500 dark:text-slate-400">
                      {lang === 'bn' ? 'দরকার রান' : 'Need Runs'}
                    </p>
                    <p className="mt-1 text-2xl font-black text-gray-900 dark:text-white tabular-nums leading-none">
                      {formatNumber(metrics.runsNeeded, lang)}
                    </p>
                  </div>

                  <div className="rounded-xl bg-white dark:bg-slate-900 border border-gray-200/80 dark:border-slate-800 p-3">
                    <p className="text-[10px] font-extrabold uppercase tracking-wider text-gray-500 dark:text-slate-400">
                      {lang === 'bn' ? 'বাকি বল' : 'Balls Left'}
                    </p>
                    <p className="mt-1 text-2xl font-black text-gray-900 dark:text-white tabular-nums leading-none">
                      {formatNumber(metrics.ballsRemaining, lang)}
                    </p>
                  </div>

                  <div className="rounded-xl bg-white dark:bg-slate-900 border border-gray-200/80 dark:border-slate-800 p-3">
                    <p className="text-[10px] font-extrabold uppercase tracking-wider text-gray-500 dark:text-slate-400">
                      {lang === 'bn' ? 'প্রয়োজনীয় রেট' : 'Required RR'}
                    </p>
                    <p className="mt-1 text-2xl font-black text-flag-600 dark:text-emerald-400 tabular-nums leading-none">
                      {formatRate(metrics.rrr, lang)}
                    </p>
                  </div>

                  <div className="rounded-xl bg-white dark:bg-slate-900 border border-gray-200/80 dark:border-slate-800 p-3">
                    <p className="text-[10px] font-extrabold uppercase tracking-wider text-gray-500 dark:text-slate-400">
                      {lang === 'bn' ? 'বর্তমান রেট' : 'Current RR'}
                    </p>
                    <p className="mt-1 text-2xl font-black text-gray-900 dark:text-white tabular-nums leading-none">
                      {formatRate(metrics.crr, lang)}
                    </p>
                  </div>
                </div>

                {/* CRR vs RRR Visual Bar Meter */}
                <div className="space-y-2.5 pt-1">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px] font-bold text-gray-600 dark:text-slate-300 tabular-nums">
                      <span>{lang === 'bn' ? 'বর্তমান রান রেট (CRR)' : 'Current Run Rate (CRR)'}</span>
                      <span>{formatRate(metrics.crr, lang)}</span>
                    </div>
                    <div className="h-2.5 rounded-full bg-gray-200 dark:bg-slate-700 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-flag-500 dark:bg-emerald-400 transition-all duration-300"
                        style={{ width: `${crrBarPct}%` }}
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px] font-bold text-gray-600 dark:text-slate-300 tabular-nums">
                      <span>{lang === 'bn' ? 'প্রয়োজনীয় রান রেট (RRR)' : 'Required Run Rate (RRR)'}</span>
                      <span>{formatRate(metrics.rrr, lang)}</span>
                    </div>
                    <div className="h-2.5 rounded-full bg-gray-200 dark:bg-slate-700 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          metrics.tone === 'emerald'
                            ? 'bg-emerald-400'
                            : metrics.tone === 'amber'
                              ? 'bg-amber-500'
                              : 'bg-flag-red-500'
                        }`}
                        style={{ width: `${rrrBarPct}%` }}
                      />
                    </div>
                  </div>
                </div>

                <p className="text-xs font-semibold text-gray-600 dark:text-slate-400 tabular-nums">
                  {metrics.ballsRemaining > 0 && !metrics.isWon
                    ? lang === 'bn'
                      ? `প্রতি বলে দরকার ${formatRate(metrics.runsPerBall, 'bn')} রান · বর্তমান গতিতে শেষ স্কোর ${formatNumber(metrics.parFinish, 'bn')}`
                      : `Need ${formatRate(metrics.runsPerBall, 'en')} runs/ball · Projected at CRR: ${metrics.parFinish}`
                    : lang === 'bn'
                      ? `মোট ${formatNumber(state.totalOvers, 'bn')} ওভারের ম্যাচ · হাতে উইকেট ${formatNumber(metrics.wicketsInHand, 'bn')}`
                      : `${state.totalOvers}-over chase · ${metrics.wicketsInHand} wickets in hand`}
                </p>
              </>
            ) : (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="rounded-xl bg-white dark:bg-slate-900 border border-gray-200/80 dark:border-slate-800 p-3">
                    <p className="text-[10px] font-extrabold uppercase tracking-wider text-gray-500 dark:text-slate-400">
                      {lang === 'bn' ? 'বর্তমান রেট' : 'Current RR'}
                    </p>
                    <p className="mt-1 text-2xl font-black text-gray-900 dark:text-white tabular-nums leading-none">
                      {formatRate(metrics.crr, lang)}
                    </p>
                  </div>
                  <div className="rounded-xl bg-white dark:bg-slate-900 border border-gray-200/80 dark:border-slate-800 p-3">
                    <p className="text-[10px] font-extrabold uppercase tracking-wider text-gray-500 dark:text-slate-400">
                      {lang === 'bn' ? 'উইকেট বিবেচনায়' : 'Wkt-Adjusted'}
                    </p>
                    <p className="mt-1 text-2xl font-black text-flag-600 dark:text-emerald-400 tabular-nums leading-none">
                      {formatNumber(metrics.realisticFinish, lang)}
                    </p>
                  </div>
                  <div className="rounded-xl bg-white dark:bg-slate-900 border border-gray-200/80 dark:border-slate-800 p-3">
                    <p className="text-[10px] font-extrabold uppercase tracking-wider text-gray-500 dark:text-slate-400">
                      {lang === 'bn' ? 'সমগতিতে শেষ' : 'At Current RR'}
                    </p>
                    <p className="mt-1 text-2xl font-black text-gray-900 dark:text-white tabular-nums leading-none">
                      {formatNumber(metrics.parFinish, lang)}
                    </p>
                  </div>
                  <div className="rounded-xl bg-white dark:bg-slate-900 border border-gray-200/80 dark:border-slate-800 p-3">
                    <p className="text-[10px] font-extrabold uppercase tracking-wider text-gray-500 dark:text-slate-400">
                      {lang === 'bn' ? 'বাকি ওভার' : 'Overs Left'}
                    </p>
                    <p className="mt-1 text-2xl font-black text-gray-900 dark:text-white tabular-nums leading-none">
                      {formatOversLocalized(metrics.ballsRemaining, lang)}
                    </p>
                  </div>
                </div>

                {/* Projection Ladder Bars */}
                <div className="space-y-2 pt-1">
                  {[
                    {
                      labelEn: 'At current run rate',
                      labelBn: 'বর্তমান রান রেটে',
                      val: metrics.parFinish,
                      cls: 'bg-emerald-500',
                    },
                    {
                      labelEn: 'With +2.0 RPO death boost',
                      labelBn: 'শেষ ওভারে +২.০ রেট বাড়লে',
                      val: metrics.deathBoost,
                      cls: 'bg-amber-500',
                    },
                    {
                      labelEn: 'With +3.5 RPO assault',
                      labelBn: 'আক্রমণাত্মক +৩.৫ রেটে',
                      val: metrics.assaultFinish,
                      cls: 'bg-flag-red-500',
                    },
                  ].map((row) => (
                    <div key={row.labelEn} className="space-y-1">
                      <div className="flex items-center justify-between text-[11px] font-bold text-gray-600 dark:text-slate-300 tabular-nums">
                        <span>{lang === 'bn' ? row.labelBn : row.labelEn}</span>
                        <span>{formatNumber(row.val, lang)}</span>
                      </div>
                      <div className="h-2.5 rounded-full bg-gray-200 dark:bg-slate-700 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${row.cls}`}
                          style={{ width: `${Math.min(100, Math.round((row.val / maxProjected) * 100))}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
