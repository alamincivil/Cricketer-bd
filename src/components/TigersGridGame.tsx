import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Grid3x3,
  HelpCircle,
  ImageDown,
  Lightbulb,
  RotateCcw,
  Search,
  Send,
  Shuffle,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import { useData } from '../contexts/DataContext';
import { useLanguage } from '../contexts/LanguageContext';
import { formatNumber, getLocalizedPlayerName, translateDistrict, translateRole } from '../i18n/translations';
import { getPlayerDivision } from '../services/players';
import { Player } from '../types/player';
import { playGameSound } from '../utils/cricketMiniGames';
import {
  GRID_CRITERIA,
  MAX_GRID_GUESSES,
  TIGERS_GRID_BOARDS,
  TigersGridBoard,
  computeCellPoints,
  computeGridFinalScore,
  evaluateGridPick,
  getCellMatches,
  getDailyGridBoard,
  loadTigersGridStats,
  recordTigersGridFinish,
} from '../utils/tigersGrid';
import PlayerAvatar from './PlayerAvatar';
import FriendChallengeActions from './FriendChallengeActions';
import { useFanSync } from '../contexts/FanSyncContext';
import { recordDailyMissionComplete } from '../utils/dailyStreakLoop';
import { FriendChallengePayload } from '../utils/challengeLinks';

export interface ArcadeScoreReport {
  game: 'grid' | 'duel' | 'guess';
  score: number;
  detailLabel: string;
  boardTitleEn?: string;
  boardTitleBn?: string;
  gridPattern?: string[]; // 9 entries: 'hit' | 'miss' | 'empty'
}

interface TigersGridGameProps {
  soundEnabled: boolean;
  incomingChallenge?: FriendChallengePayload | null;
  onChallengeComplete?: (result: {
    score: number;
    won?: boolean;
    rematchPayload?: FriendChallengePayload;
  }) => void;
  onFinish?: (report: ArcadeScoreReport) => void;
  onShareCard?: (report: ArcadeScoreReport) => void;
}

interface CellState {
  player: Player | null;
  points: number;
  status: 'empty' | 'correct' | 'wrong';
}

const EMPTY_CELL: CellState = { player: null, points: 0, status: 'empty' };

export default function TigersGridGame({
  soundEnabled,
  incomingChallenge,
  onChallengeComplete,
  onFinish,
  onShareCard,
}: TigersGridGameProps) {
  const { players } = useData();
  const { lang } = useLanguage();
  const { passport } = useFanSync();

  const challengerName =
    passport.fanName && passport.fanName !== 'Tiger Fan'
      ? passport.fanName
      : lang === 'bn'
        ? 'টাইগার ফ্যান'
        : 'Tiger Fan';

  const dailyBoard = useMemo(() => getDailyGridBoard(), []);
  const initialBoardId =
    incomingChallenge?.boardId &&
    TIGERS_GRID_BOARDS.some((b) => b.id === incomingChallenge.boardId)
      ? incomingChallenge.boardId
      : dailyBoard.id;
  const [activeBoardId, setActiveBoardId] = useState<string>(initialBoardId);
  const [cells, setCells] = useState<CellState[]>(() =>
    Array.from({ length: 9 }, () => ({ ...EMPTY_CELL }))
  );
  const [guessesLeft, setGuessesLeft] = useState<number>(MAX_GRID_GUESSES);
  const [selectedCell, setSelectedCell] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [pickerRole, setPickerRole] = useState<'all' | 'bat' | 'bowl' | 'ar' | 'wk'>('all');
  const [hideUsedInPicker, setHideUsedInPicker] = useState(true);
  const [showCounts, setShowCounts] = useState(true);
  const [feedback, setFeedback] = useState<{
    type: 'hit' | 'miss' | 'dup';
    message: string;
  } | null>(null);
  const [stats, setStats] = useState(() => loadTigersGridStats());
  const [finished, setFinished] = useState(false);

  const activeBoard: TigersGridBoard = useMemo(
    () => TIGERS_GRID_BOARDS.find((b) => b.id === activeBoardId) || dailyBoard,
    [activeBoardId, dailyBoard]
  );

  const cellMatchLists = useMemo(() => {
    const out: Player[][] = [];
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        out.push(getCellMatches(players, activeBoard.rows[r], activeBoard.cols[c]));
      }
    }
    return out;
  }, [players, activeBoard]);

  const usedPlayerIds = useMemo(() => {
    const s = new Set<string>();
    cells.forEach((cell) => {
      if (cell.status === 'correct' && cell.player) s.add(cell.player.id);
    });
    return s;
  }, [cells]);

  const correctCount = useMemo(
    () => cells.filter((c) => c.status === 'correct').length,
    [cells]
  );

  const rawPoints = useMemo(
    () => cells.reduce((sum, c) => sum + (c.status === 'correct' ? c.points : 0), 0),
    [cells]
  );

  const currentTotalScore = useMemo(
    () =>
      computeGridFinalScore({
        correctPointsSum: rawPoints,
        correctCount,
        remainingGuesses: guessesLeft,
      }),
    [rawPoints, correctCount, guessesLeft]
  );

  const isGameOver = finished || guessesLeft <= 0 || correctCount === 9;

  // Switch board cleanly if a friend challenge link specifies one
  useEffect(() => {
    if (
      incomingChallenge?.boardId &&
      TIGERS_GRID_BOARDS.some((b) => b.id === incomingChallenge.boardId)
    ) {
      setActiveBoardId(incomingChallenge.boardId);
    }
  }, [incomingChallenge?.boardId]);

  // Persist stats and play conclusion fanfare when game concludes
  useEffect(() => {
    if (!finished && (guessesLeft <= 0 || correctCount === 9)) {
      setFinished(true);
      recordDailyMissionComplete('grid_or_quiz');
      if (correctCount === 9) {
        playGameSound('immaculate', soundEnabled);
      } else if (correctCount > 0) {
        playGameSound('win', soundEnabled);
      } else {
        playGameSound('lose', soundEnabled);
      }
      if (correctCount > 0) {
        const nextStats = recordTigersGridFinish({
          score: currentTotalScore,
          correctCount,
        });
        setStats(nextStats);
      }
      if (incomingChallenge && onChallengeComplete) {
        onChallengeComplete({
          score: currentTotalScore,
          rematchPayload: {
            v: 1,
            game: 'grid',
            from: challengerName,
            score: currentTotalScore,
            cells: correctCount,
            boardId: activeBoard.id,
          },
        });
      }
    }
  }, [
    finished,
    guessesLeft,
    correctCount,
    currentTotalScore,
    soundEnabled,
    incomingChallenge,
    onChallengeComplete,
    challengerName,
    activeBoard.id,
  ]);

  const buildReport = (): ArcadeScoreReport => ({
    game: 'grid',
    score: currentTotalScore,
    detailLabel: `${correctCount}/9${correctCount === 9 ? ' Immaculate' : ''}`,
    boardTitleEn: activeBoard.titleEn,
    boardTitleBn: activeBoard.titleBn,
    gridPattern: cells.map((c) =>
      c.status === 'correct' ? 'hit' : c.status === 'wrong' ? 'miss' : 'empty'
    ),
  });

  const handleReset = (boardId = activeBoardId) => {
    playGameSound('reset', soundEnabled);
    setActiveBoardId(boardId);
    setCells(Array.from({ length: 9 }, () => ({ ...EMPTY_CELL })));
    setGuessesLeft(MAX_GRID_GUESSES);
    setSelectedCell(null);
    setSearchQuery('');
    setFeedback(null);
    setFinished(false);
  };

  const filteredCandidates = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = players.filter((p) => {
      if (hideUsedInPicker && usedPlayerIds.has(p.id)) return false;
      if (pickerRole !== 'all') {
        const r = p.role.toLowerCase();
        if (pickerRole === 'wk' && !r.includes('wicket')) return false;
        if (pickerRole === 'ar' && !r.includes('all-rounder') && !r.includes('allrounder')) return false;
        if (pickerRole === 'bowl' && (!r.includes('bowl') || r.includes('all-rounder'))) return false;
        if (pickerRole === 'bat' && (!r.includes('bat') || r.includes('all-rounder') || r.includes('wicket'))) return false;
      }
      if (!q) return true;
      const bnShort = getLocalizedPlayerName(p, 'bn', 'short').toLowerCase();
      const bnFull = getLocalizedPlayerName(p, 'bn', 'full').toLowerCase();
      const bnDist = p.district ? translateDistrict(p.district, 'bn').toLowerCase() : '';
      return (
        p.knownAs.toLowerCase().includes(q) ||
        p.fullName.toLowerCase().includes(q) ||
        (p.nameBn || '').toLowerCase().includes(q) ||
        bnShort.includes(q) ||
        bnFull.includes(q) ||
        p.district.toLowerCase().includes(q) ||
        bnDist.includes(q)
      );
    });
    return list.slice(0, 16);
  }, [players, searchQuery, pickerRole, hideUsedInPicker, usedPlayerIds]);

  const handleRandomBoard = () => {
    if (TIGERS_GRID_BOARDS.length <= 1) return;
    const pool = TIGERS_GRID_BOARDS.filter((b) => b.id !== activeBoard.id);
    const chosen = pool[Math.floor(Math.random() * pool.length)];
    if (chosen) handleReset(chosen.id);
  };

  const handlePickPlayer = (player: Player) => {
    if (selectedCell === null || isGameOver) return;
    const cell = cells[selectedCell];
    if (cell.status === 'correct') return;

    if (usedPlayerIds.has(player.id)) {
      playGameSound('duplicate', soundEnabled);
      setFeedback({
        type: 'dup',
        message:
          lang === 'bn'
            ? `${getLocalizedPlayerName(player, lang)} ইতিমধ্যেই গ্রিডে ব্যবহৃত হয়েছেন।`
            : `${player.knownAs} is already placed on this grid.`,
      });
      return;
    }

    const r = Math.floor(selectedCell / 3);
    const c = selectedCell % 3;
    const rowId = activeBoard.rows[r];
    const colId = activeBoard.cols[c];
    const isHit = evaluateGridPick(player, rowId, colId);
    const nextGuessesLeft = Math.max(0, guessesLeft - 1);

    setGuessesLeft(nextGuessesLeft);
    setSearchQuery('');

    if (isHit) {
      const pts = computeCellPoints(cellMatchLists[selectedCell].length);
      const rarityIntensity = Math.max(0, Math.min(1, (pts - 100) / 100));
      playGameSound('bat_hit', soundEnabled, { intensity: rarityIntensity });
      setCells((prev) =>
        prev.map((item, idx) =>
          idx === selectedCell ? { player, points: pts, status: 'correct' } : item
        )
      );
      setFeedback({
        type: 'hit',
        message:
          lang === 'bn'
            ? `সঠিক! ${getLocalizedPlayerName(player, lang)} (+${formatNumber(pts, 'bn')} পয়েন্ট)`
            : `Spot on! ${player.knownAs} (+${pts} pts)`,
      });
      setSelectedCell(null);
    } else {
      playGameSound('wrong', soundEnabled);
      setCells((prev) =>
        prev.map((item, idx) =>
          idx === selectedCell && item.status !== 'correct'
            ? { player, points: 0, status: 'wrong' }
            : item
        )
      );
      setFeedback({
        type: 'miss',
        message:
          lang === 'bn'
            ? `${getLocalizedPlayerName(player, lang)} দুটি শর্ত পূরণ করেননি।`
            : `${player.knownAs} does not match both clues.`,
      });
      setSelectedCell(null);
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-3xl border border-stone-200 dark:border-slate-800 shadow-xs overflow-hidden">
      {/* Top Board Bar */}
      <div className="px-5 sm:px-7 py-5 bg-stone-50/90 dark:bg-slate-800/50 border-b border-stone-200 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-[11px] font-black uppercase tracking-[0.18em] text-flag-600 dark:text-emerald-400">
            <Grid3x3 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>
              {activeBoard.id === dailyBoard.id
                ? lang === 'bn'
                  ? 'আজকের টাইগার্স গ্রিড'
                  : 'Today’s Featured Grid'
                : lang === 'bn'
                  ? 'ফ্রি-প্লে টাইগার্স গ্রিড'
                  : 'Free-Play Grid Board'}
            </span>
          </div>
          <h2 className="mt-1 text-xl sm:text-2xl font-black tracking-tight text-gray-900 dark:text-white">
            {lang === 'bn' ? activeBoard.titleBn : activeBoard.titleEn}
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-gray-600 dark:text-slate-400">
            {lang === 'bn'
              ? 'প্রতিটি ঘরে এমন একজন করে অনন্য বাংলাদেশি ক্রিকেটার বসান যিনি সারি ও কলাম—দুটি শর্তই পূরণ করেন।'
              : 'Fill all 9 cells with 9 unique Bangladesh cricketers matching both the row and column clues.'}
          </p>
        </div>

        {/* Live Counters */}
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <div className="px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-700 text-center min-w-[78px]">
            <div className="text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-slate-400">
              {lang === 'bn' ? 'সঠিক' : 'Solved'}
            </div>
            <div className="text-lg font-black tabular-nums text-flag-600 dark:text-emerald-400">
              {formatNumber(correctCount, lang)}/9
            </div>
          </div>
          <div className="px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-700 text-center min-w-[78px]">
            <div className="text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-slate-400">
              {lang === 'bn' ? 'বাকি চাল' : 'Guesses'}
            </div>
            <div
              className={`text-lg font-black tabular-nums ${
                guessesLeft <= 2
                  ? 'text-red-600 dark:text-red-400'
                  : 'text-gray-900 dark:text-white'
              }`}
            >
              {formatNumber(guessesLeft, lang)}
            </div>
          </div>
          <div className="px-3.5 py-2 rounded-xl bg-flag-600 dark:bg-emerald-700 text-white text-center min-w-[92px]">
            <div className="text-[10px] font-bold uppercase tracking-wider text-white/80">
              {lang === 'bn' ? 'স্কোর' : 'Score'}
            </div>
            <div className="text-lg font-black tabular-nums">
              {formatNumber(currentTotalScore, lang)}
            </div>
          </div>
        </div>
      </div>

      {/* Board Selector Strip + Utility Controls */}
      <div className="px-5 sm:px-7 py-3 bg-white dark:bg-slate-900 border-b border-stone-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          {TIGERS_GRID_BOARDS.map((b, idx) => {
            const active = b.id === activeBoard.id;
            const isDaily = b.id === dailyBoard.id;
            return (
              <button
                key={b.id}
                type="button"
                onClick={() => handleReset(b.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors border ${
                  active
                    ? 'bg-gray-900 dark:bg-slate-100 text-white dark:text-slate-900 border-gray-900 dark:border-slate-100'
                    : 'bg-stone-50 dark:bg-slate-800/60 text-gray-700 dark:text-slate-300 border-stone-200 dark:border-slate-700 hover:border-flag-500/50'
                }`}
              >
                {isDaily
                  ? lang === 'bn'
                    ? '★ দৈনিক'
                    : '★ Daily'
                  : `#${formatNumber(idx + 1, lang)}`}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              playGameSound('tab', soundEnabled);
              setShowCounts((prev) => !prev);
            }}
            aria-pressed={showCounts}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border border-stone-200 dark:border-slate-700 text-gray-700 dark:text-slate-300 hover:border-flag-500/50 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Lightbulb className="w-3.5 h-3.5 text-amber-500 shrink-0" aria-hidden="true" />
            <span>
              {showCounts
                ? lang === 'bn'
                  ? 'সংখ্যা লুকান'
                  : 'Hide Hints'
                : lang === 'bn'
                  ? 'সংখ্যা দেখান'
                  : 'Show Hints'}
            </span>
          </button>

          <button
            type="button"
            onClick={handleRandomBoard}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border border-stone-200 dark:border-slate-700 text-gray-700 dark:text-slate-300 hover:border-flag-500/50 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Shuffle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{lang === 'bn' ? 'র‍্যান্ডম' : 'Random'}</span>
          </button>

          <button
            type="button"
            onClick={() => handleReset(activeBoard.id)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border border-stone-200 dark:border-slate-700 text-gray-700 dark:text-slate-300 hover:border-flag-500/50 cursor-pointer whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{lang === 'bn' ? 'নতুন করে' : 'Reset'}</span>
          </button>
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`mx-5 sm:mx-7 mt-4 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-between gap-2 border ${
            feedback.type === 'hit'
              ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-900'
              : 'bg-red-50 dark:bg-red-950/40 text-red-800 dark:text-red-300 border-red-200 dark:border-red-900'
          }`}
        >
          <span>{feedback.message}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            aria-label="Dismiss message"
            className="opacity-70 hover:opacity-100 cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Main 3x3 Connection Grid */}
      <div className="p-5 sm:p-7">
        <div className="grid grid-cols-4 gap-2 sm:gap-3 max-w-3xl mx-auto">
          {/* Corner Emblem */}
          <div className="rounded-2xl bg-flag-600/10 dark:bg-emerald-950/40 border border-flag-500/20 dark:border-emerald-800/50 flex flex-col items-center justify-center p-2 text-center">
            <Trophy className="w-5 h-5 sm:w-6 sm:h-6 text-flag-600 dark:text-flag-gold-400" aria-hidden="true" />
            <span className="mt-1 text-[10px] sm:text-xs font-black uppercase tracking-wider text-flag-700 dark:text-emerald-300">
              {lang === 'bn' ? 'সেরা ' : 'Best '}
              <span className="tabular-nums">{formatNumber(stats.bestScore, lang)}</span>
            </span>
          </div>

          {/* Column Headers */}
          {activeBoard.cols.map((colId) => {
            const def = GRID_CRITERIA[colId];
            return (
              <div
                key={colId}
                title={lang === 'bn' ? def.hintBn : def.hintEn}
                className="rounded-2xl bg-stone-100 dark:bg-slate-800 border border-stone-200 dark:border-slate-700 px-2 py-3 sm:px-3 sm:py-4 flex flex-col items-center justify-center text-center"
              >
                <span className="text-[11px] sm:text-sm font-black text-gray-900 dark:text-white leading-tight">
                  {lang === 'bn' ? def.labelBn : def.labelEn}
                </span>
                <span className="hidden sm:block mt-1 text-[10px] font-medium text-gray-500 dark:text-slate-400 leading-tight">
                  {lang === 'bn' ? def.hintBn : def.hintEn}
                </span>
              </div>
            );
          })}

          {/* 3 Rows */}
          {activeBoard.rows.map((rowId, rIdx) => {
            const rowDef = GRID_CRITERIA[rowId];
            return (
              <React.Fragment key={rowId}>
                {/* Row Header */}
                <div
                  title={lang === 'bn' ? rowDef.hintBn : rowDef.hintEn}
                  className="rounded-2xl bg-stone-100 dark:bg-slate-800 border border-stone-200 dark:border-slate-700 px-2 py-3 sm:px-3 sm:py-4 flex flex-col items-center justify-center text-center"
                >
                  <span className="text-[11px] sm:text-sm font-black text-gray-900 dark:text-white leading-tight">
                    {lang === 'bn' ? rowDef.labelBn : rowDef.labelEn}
                  </span>
                  <span className="hidden sm:block mt-1 text-[10px] font-medium text-gray-500 dark:text-slate-400 leading-tight">
                    {lang === 'bn' ? rowDef.hintBn : rowDef.hintEn}
                  </span>
                </div>

                {/* 3 Interactive Cells */}
                {[0, 1, 2].map((cIdx) => {
                  const idx = rIdx * 3 + cIdx;
                  const cell = cells[idx];
                  const matchCount = cellMatchLists[idx].length;
                  const isSelected = selectedCell === idx;
                  const canClick = !isGameOver && cell.status !== 'correct';
                  const sampleMatch = cellMatchLists[idx][0];

                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={!canClick}
                      onClick={() => {
                        if (!canClick) return;
                        playGameSound('click', soundEnabled);
                        setSelectedCell(idx);
                        setSearchQuery('');
                      }}
                      className={`group relative rounded-2xl border-2 min-h-[104px] sm:min-h-[126px] p-2 flex flex-col items-center justify-center text-center transition-all ${
                        cell.status === 'correct'
                          ? 'bg-emerald-600 dark:bg-emerald-700 border-emerald-700 dark:border-emerald-500 text-white cursor-default'
                          : isSelected
                            ? 'bg-flag-50 dark:bg-emerald-950/60 border-flag-500 dark:border-flag-gold-400 ring-2 ring-flag-500/30 cursor-pointer'
                            : cell.status === 'wrong'
                              ? 'bg-red-50/70 dark:bg-red-950/25 border-red-300 dark:border-red-800 hover:border-flag-500 cursor-pointer'
                              : isGameOver
                                ? 'bg-stone-50 dark:bg-slate-800/40 border-stone-200 dark:border-slate-800 cursor-default'
                                : 'bg-white dark:bg-slate-900 border-stone-200 dark:border-slate-700 hover:border-flag-500 dark:hover:border-emerald-400 cursor-pointer'
                      }`}
                    >
                      {cell.status === 'correct' && cell.player ? (
                        <>
                          <PlayerAvatar
                            name={cell.player.knownAs}
                            imageUrl={cell.player.imageUrl}
                            division={getPlayerDivision(cell.player)}
                            size="sm"
                          />
                          <span className="mt-1.5 text-[11px] sm:text-xs font-black leading-tight line-clamp-2">
                            {getLocalizedPlayerName(cell.player, lang)}
                          </span>
                          <span className="mt-0.5 text-[10px] font-bold text-flag-gold-300 tabular-nums">
                            +{formatNumber(cell.points, lang)}
                          </span>
                        </>
                      ) : isGameOver && sampleMatch ? (
                        <div className="flex flex-col items-center opacity-70">
                          <span className="text-[9px] font-extrabold uppercase tracking-wider text-gray-500 dark:text-slate-400">
                            {lang === 'bn' ? 'একটি উত্তর' : 'Example'}
                          </span>
                          <span className="mt-1 text-[11px] sm:text-xs font-bold text-gray-800 dark:text-slate-200 leading-tight line-clamp-2">
                            {getLocalizedPlayerName(sampleMatch, lang)}
                          </span>
                        </div>
                      ) : (
                        <>
                          <Search
                            className={`w-4 h-4 sm:w-5 sm:h-5 ${
                              isSelected
                                ? 'text-flag-600 dark:text-flag-gold-400'
                                : 'text-gray-300 dark:text-slate-600 group-hover:text-flag-500'
                            }`}
                            aria-hidden="true"
                          />
                          <span className="mt-1 text-[10px] sm:text-xs font-bold text-gray-500 dark:text-slate-400">
                            {lang === 'bn' ? 'খেলোয়াড় বাছুন' : 'Pick Tiger'}
                          </span>
                          {showCounts && (
                            <span className="mt-0.5 text-[10px] font-semibold tabular-nums text-gray-400 dark:text-slate-500">
                              {formatNumber(matchCount, lang)}{' '}
                              {lang === 'bn' ? 'সম্ভাব্য' : 'matches'}
                            </span>
                          )}
                        </>
                      )}
                    </button>
                  );
                })}
              </React.Fragment>
            );
          })}
        </div>

        {/* Game Over Summary & Global Leaderboard / PNG Share CTA */}
        {isGameOver && (
          <div className="mt-7 max-w-3xl mx-auto p-5 sm:p-6 rounded-2xl bg-flag-600 dark:bg-[#043628] text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-widest text-flag-gold-400">
                <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>
                  {correctCount === 9
                    ? lang === 'bn'
                      ? 'পারফেক্ট ৯/৯ ইমাকুলেট গ্রিড!'
                      : 'Immaculate 9/9 Grid Cleared!'
                    : lang === 'bn'
                      ? 'রাউন্ড সমাপ্ত'
                      : 'Grid Complete'}
                </span>
              </div>
              <div className="mt-1 text-2xl sm:text-3xl font-black tabular-nums">
                {formatNumber(currentTotalScore, lang)}{' '}
                <span className="text-base font-bold text-white/80">
                  {lang === 'bn' ? 'পয়েন্ট' : 'PTS'} · {formatNumber(correctCount, lang)}/9
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              {correctCount > 0 && onFinish && (
                <button
                  type="button"
                  onClick={() => onFinish(buildReport())}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-flag-gold-400 hover:bg-amber-300 text-gray-950 text-xs sm:text-sm font-black transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Send className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>
                    {lang === 'bn' ? 'লিডারবোর্ডে পোস্ট করুন' : 'Post to Leaderboard'}
                  </span>
                </button>
              )}

              {correctCount > 0 && onShareCard && (
                <button
                  type="button"
                  onClick={() => onShareCard(buildReport())}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/25 text-xs sm:text-sm font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <ImageDown className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{lang === 'bn' ? 'PNG স্কোর কার্ড' : 'PNG Score Card'}</span>
                </button>
              )}

              {correctCount > 0 && (
                <FriendChallengeActions
                  variant="on-dark"
                  compact
                  payload={{
                    v: 1,
                    game: 'grid',
                    from: challengerName,
                    score: currentTotalScore,
                    cells: correctCount,
                    boardId: activeBoard.id,
                  }}
                  onShare={() => playGameSound('share', soundEnabled)}
                />
              )}

              <button
                type="button"
                onClick={() => handleReset(activeBoard.id)}
                className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2.5 rounded-xl bg-white text-flag-700 hover:bg-flag-50 text-xs sm:text-sm font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{lang === 'bn' ? 'আবার খেলুন' : 'Play Again'}</span>
              </button>
            </div>
          </div>
        )}

        {/* Quick Help Footer */}
        <div className="mt-5 max-w-3xl mx-auto flex flex-wrap items-center justify-between gap-2 text-xs text-gray-500 dark:text-slate-400">
          <div className="flex items-center gap-1.5">
            <HelpCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>
              {lang === 'bn'
                ? 'সর্বনিম্ন ম্যাচ থাকা ঘরে সঠিক উত্তর দিলে বেশি পয়েন্ট (১০০–২০০) + ৯/৯ ইমাকুলেট বোনাস!'
                : 'Rarer intersections score higher (100–200 pts) + 300 pt Immaculate 9/9 bonus!'}
            </span>
          </div>
          <span className="font-bold tabular-nums">
            {lang === 'bn'
              ? `মোট খেলা: ${formatNumber(stats.gamesPlayed, 'bn')} · ইমাকুলেট: ${formatNumber(stats.immaculateCount, 'bn')}`
              : `Played: ${stats.gamesPlayed} · Immaculate: ${stats.immaculateCount}`}
          </span>
        </div>
      </div>

      {/* Player Search Picker Modal */}
      {selectedCell !== null && !isGameOver && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-950/70 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedCell(null);
          }}
        >
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-stone-200 dark:border-slate-800 shadow-2xl w-full max-w-md overflow-hidden">
            <div className="px-5 py-4 bg-flag-600 dark:bg-[#043628] text-white flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-[10px] font-black uppercase tracking-widest text-flag-gold-400">
                  {lang === 'bn' ? 'শর্ত দুটি মিলিয়ে বাছুন' : 'Match Both Clues'}
                </div>
                <div className="text-sm font-black truncate">
                  {lang === 'bn'
                    ? `${GRID_CRITERIA[activeBoard.rows[Math.floor(selectedCell / 3)]].labelBn} × ${GRID_CRITERIA[activeBoard.cols[selectedCell % 3]].labelBn}`
                    : `${GRID_CRITERIA[activeBoard.rows[Math.floor(selectedCell / 3)]].labelEn} × ${GRID_CRITERIA[activeBoard.cols[selectedCell % 3]].labelEn}`}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCell(null)}
                aria-label="Close picker"
                className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="p-4 space-y-3">
              <div className="relative">
                <Search
                  className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  autoFocus
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={
                    lang === 'bn'
                      ? 'নাম বা জেলা দিয়ে খুঁজুন...'
                      : 'Search Tiger by name or district...'
                  }
                  className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-stone-50 dark:bg-slate-800 border border-stone-200 dark:border-slate-700 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-flag-500"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label={lang === 'bn' ? 'খোঁজ মুছুন' : 'Clear search'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded text-gray-400 hover:text-gray-700 dark:hover:text-slate-200 cursor-pointer"
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>
                )}
              </div>

              {/* Quick Role & Used Filters */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
                  {(
                    [
                      { id: 'all', en: 'All', bn: 'সব' },
                      { id: 'bat', en: 'Bat', bn: 'ব্যাটার' },
                      { id: 'bowl', en: 'Bowl', bn: 'বোলার' },
                      { id: 'ar', en: 'AR', bn: 'অলরা.' },
                      { id: 'wk', en: 'WK', bn: 'উইকেটর.' },
                    ] as const
                  ).map((roleOpt) => {
                    const active = pickerRole === roleOpt.id;
                    return (
                      <button
                        key={roleOpt.id}
                        type="button"
                        onClick={() => setPickerRole(roleOpt.id)}
                        className={`px-2.5 py-1 min-h-[30px] rounded-lg text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                          active
                            ? 'bg-flag-500 text-white dark:bg-emerald-500 dark:text-slate-950'
                            : 'bg-stone-100 dark:bg-slate-800 text-gray-700 dark:text-slate-300 hover:bg-stone-200 dark:hover:bg-slate-700'
                        }`}
                      >
                        {lang === 'bn' ? roleOpt.bn : roleOpt.en}
                      </button>
                    );
                  })}
                </div>
                {usedPlayerIds.size > 0 && (
                  <button
                    type="button"
                    onClick={() => setHideUsedInPicker((prev) => !prev)}
                    aria-pressed={hideUsedInPicker}
                    className={`px-2.5 py-1 min-h-[30px] rounded-lg text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer border transition-colors ${
                      hideUsedInPicker
                        ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300'
                        : 'bg-stone-50 dark:bg-slate-800 border-stone-200 dark:border-slate-700 text-gray-600 dark:text-slate-300'
                    }`}
                  >
                    {lang === 'bn' ? 'ব্যবহৃত লুকান' : 'Hide used'}
                  </button>
                )}
              </div>

              <div className="max-h-72 overflow-y-auto divide-y divide-stone-100 dark:divide-slate-800">
                {filteredCandidates.length === 0 ? (
                  <div className="py-8 text-center space-y-2.5">
                    <p className="text-xs font-semibold text-gray-500 dark:text-slate-400">
                      {lang === 'bn' ? 'কোনো খেলোয়াড় পাওয়া যায়নি।' : 'No matching players found.'}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        setPickerRole('all');
                        setHideUsedInPicker(false);
                      }}
                      className="px-3.5 py-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-bold text-gray-800 dark:text-slate-100 cursor-pointer"
                    >
                      {lang === 'bn' ? 'ফিল্টার রিসেট' : 'Reset filters'}
                    </button>
                  </div>
                ) : (
                  filteredCandidates.map((player) => {
                    const alreadyUsed = usedPlayerIds.has(player.id);
                    return (
                      <button
                        key={player.id}
                        type="button"
                        disabled={alreadyUsed}
                        onClick={() => handlePickPlayer(player)}
                        className={`w-full flex items-center gap-3 px-2 py-2.5 text-left rounded-xl transition-colors ${
                          alreadyUsed
                            ? 'opacity-45 cursor-not-allowed'
                            : 'hover:bg-stone-50 dark:hover:bg-slate-800 cursor-pointer'
                        }`}
                      >
                        <PlayerAvatar
                          name={player.knownAs}
                          imageUrl={player.imageUrl}
                          division={getPlayerDivision(player)}
                          size="sm"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="text-sm font-black text-gray-900 dark:text-white truncate">
                            {getLocalizedPlayerName(player, lang)}
                          </div>
                          <div className="text-[11px] font-medium text-gray-500 dark:text-slate-400 truncate">
                            {translateRole(player.role, lang)} ·{' '}
                            {translateDistrict(player.district, lang)}
                          </div>
                        </div>
                        {alreadyUsed && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-600 dark:text-emerald-400 shrink-0">
                            <Check className="w-3.5 h-3.5" aria-hidden="true" />
                            {lang === 'bn' ? 'ব্যবহৃত' : 'Used'}
                          </span>
                        )}
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
