import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  BarChart3,
  CheckCircle2,
  Flame,
  Gamepad2,
  HelpCircle,
  RefreshCw,
  Search,
  Trash2,
  Vote,
  X,
} from 'lucide-react';
import { useData } from '../../contexts/DataContext';
import {
  ArcadeScoreRow,
  DailyChallengeStatRow,
  PollCollectionKey,
  PollCollectionSummary,
  QuizLeaderboardRow,
  deleteCommunityDocument,
  fetchAllCommunityPolls,
  fetchArcadeScoresAdmin,
  fetchDailyChallengeStatsAdmin,
  fetchQuizLeaderboardAdmin,
} from '../../services/adminCommunity';

type CommunityTab = 'polls' | 'arcade' | 'quiz' | 'daily';

interface DeleteConfirmTarget {
  collectionName:
    | PollCollectionKey
    | 'arcadeScores'
    | 'quizLeaderboard'
    | 'dailyChallengeStats';
  docId: string;
  label: string;
  subtitle: string;
}

function formatDateTime(ms: number): string {
  if (!ms) return '—';
  try {
    return new Date(ms).toLocaleString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '—';
  }
}

export default function AdminCommunityPage() {
  const { fixtures } = useData();
  const [activeTab, setActiveTab] = useState<CommunityTab>('polls');
  const [selectedPollKey, setSelectedPollKey] = useState<PollCollectionKey>('trophyVotes');
  const [search, setSearch] = useState('');

  const [polls, setPolls] = useState<PollCollectionSummary[]>([]);
  const [arcadeRows, setArcadeRows] = useState<ArcadeScoreRow[]>([]);
  const [quizRows, setQuizRows] = useState<QuizLeaderboardRow[]>([]);
  const [dailyRows, setDailyRows] = useState<DailyChallengeStatRow[]>([]);

  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);
  const [confirmTarget, setConfirmTarget] = useState<DeleteConfirmTarget | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const loadAll = useCallback(async (force = false) => {
    setLoading(true);
    setFeedback(null);
    try {
      const [pollData, arcadeData, quizData, dailyData] = await Promise.all([
        fetchAllCommunityPolls(fixtures, force),
        fetchArcadeScoresAdmin(force),
        fetchQuizLeaderboardAdmin(force),
        fetchDailyChallengeStatsAdmin(force),
      ]);
      setPolls(pollData);
      setArcadeRows(arcadeData);
      setQuizRows(quizData);
      setDailyRows(dailyData);
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to load community records.',
      });
    } finally {
      setLoading(false);
    }
  }, [fixtures]);

  useEffect(() => {
    void loadAll(false);
  }, [loadAll]);

  const totalVotesAll = useMemo(
    () => polls.reduce((sum, p) => sum + p.totalVotes, 0),
    [polls]
  );

  const activePollSummary = useMemo(
    () => polls.find((p) => p.key === selectedPollKey) || polls[0],
    [polls, selectedPollKey]
  );

  const filteredPollRows = useMemo(() => {
    const rows = activePollSummary?.rows || [];
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter(
      (r) =>
        r.title.toLowerCase().includes(q) ||
        r.subtitle.toLowerCase().includes(q) ||
        r.id.toLowerCase().includes(q)
    );
  }, [activePollSummary, search]);

  const filteredArcade = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return arcadeRows;
    return arcadeRows.filter(
      (r) =>
        r.displayName.toLowerCase().includes(q) ||
        r.gameMode.toLowerCase().includes(q) ||
        r.id.toLowerCase().includes(q)
    );
  }, [arcadeRows, search]);

  const filteredQuiz = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return quizRows;
    return quizRows.filter(
      (r) =>
        r.displayName.toLowerCase().includes(q) ||
        r.category.toLowerCase().includes(q) ||
        r.mode.toLowerCase().includes(q)
    );
  }, [quizRows, search]);

  const handleConfirmDelete = async () => {
    if (!confirmTarget) return;
    setDeleting(true);
    setFeedback(null);
    try {
      await deleteCommunityDocument(confirmTarget.collectionName, confirmTarget.docId);

      if (confirmTarget.collectionName === 'arcadeScores') {
        setArcadeRows((prev) => prev.filter((r) => r.id !== confirmTarget.docId));
      } else if (confirmTarget.collectionName === 'quizLeaderboard') {
        setQuizRows((prev) => prev.filter((r) => r.id !== confirmTarget.docId));
      } else if (confirmTarget.collectionName === 'dailyChallengeStats') {
        setDailyRows((prev) => prev.filter((r) => r.dateKey !== confirmTarget.docId));
      } else {
        setPolls((prev) =>
          prev.map((col) => {
            if (col.key !== confirmTarget.collectionName) return col;
            const nextRows = col.rows.filter((r) => r.id !== confirmTarget.docId);
            return {
              ...col,
              rows: nextRows,
              totalVotes: nextRows.reduce((s, r) => s + r.totalVotes, 0),
            };
          })
        );
      }

      setFeedback({
        type: 'ok',
        text: `Deleted "${confirmTarget.label}" from ${confirmTarget.collectionName}.`,
      });
      setConfirmTarget(null);
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Delete failed. Check admin permissions.',
      });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Community &amp; Polls Hub</h1>
          <p className="text-sm text-slate-600 mt-1">
            Inspect all 10 live fan voting collections, moderate Arcade &amp; Quiz leaderboards,
            and reset Daily Challenge stats.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadAll(true)}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-sm font-semibold text-slate-700 transition-colors cursor-pointer disabled:opacity-60 shrink-0"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh Live Data</span>
        </button>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`flex items-start gap-2.5 px-4 py-3 rounded-xl border text-sm ${
            feedback.type === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          {feedback.type === 'ok' ? (
            <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          )}
          <span className="flex-1">{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-current opacity-70 hover:opacity-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
            <Vote className="w-4 h-4 text-flag-500" />
            <span>Total Poll Votes</span>
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2 tabular-nums">
            {totalVotesAll.toLocaleString()}
          </p>
          <p className="text-xs text-slate-500 mt-0.5">Across 10 live collections</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
            <Gamepad2 className="w-4 h-4 text-amber-500" />
            <span>Arcade Scores</span>
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2 tabular-nums">
            {arcadeRows.length}
          </p>
          <p className="text-xs text-slate-500 mt-0.5">Latest 100 entries loaded</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
            <HelpCircle className="w-4 h-4 text-indigo-500" />
            <span>Quiz Leaderboard</span>
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2 tabular-nums">
            {quizRows.length}
          </p>
          <p className="text-xs text-slate-500 mt-0.5">Opt-in verified entries</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
            <Flame className="w-4 h-4 text-flag-red-500" />
            <span>Daily Challenges</span>
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2 tabular-nums">
            {dailyRows.reduce((s, r) => s + r.totalPlays, 0).toLocaleString()}
          </p>
          <p className="text-xs text-slate-500 mt-0.5">{dailyRows.length} recorded days</p>
        </div>
      </div>

      {/* Main Tabs + Search */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: 'polls', label: 'Live Polls (10)', icon: BarChart3 },
                { id: 'arcade', label: `Arcade (${arcadeRows.length})`, icon: Gamepad2 },
                { id: 'quiz', label: `Quiz (${quizRows.length})`, icon: HelpCircle },
                { id: 'daily', label: `Daily Stats (${dailyRows.length})`, icon: Flame },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab.id);
                    setSearch('');
                  }}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-flag-500 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {activeTab !== 'daily' && (
            <div className="relative w-full lg:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={
                  activeTab === 'polls'
                    ? 'Filter nominee or ID...'
                    : 'Search player name or mode...'
                }
                className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-flag-500"
              />
            </div>
          )}
        </div>

        {loading ? (
          <div className="p-12 text-center text-sm text-slate-500">
            <div className="w-6 h-6 border-2 border-flag-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
            Loading live Firestore community records...
          </div>
        ) : activeTab === 'polls' ? (
          <div className="p-4 sm:p-5 space-y-5">
            {/* Poll Selector Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
              {polls.map((col) => {
                const selected = col.key === selectedPollKey;
                return (
                  <button
                    key={col.key}
                    type="button"
                    onClick={() => setSelectedPollKey(col.key)}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      selected
                        ? 'border-flag-500 bg-flag-50 ring-1 ring-flag-500'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <p className="text-xs font-bold text-slate-900 truncate">{col.label}</p>
                    <div className="mt-1 flex items-baseline justify-between gap-2">
                      <span className="text-lg font-extrabold text-flag-600 tabular-nums">
                        {col.totalVotes.toLocaleString()}
                      </span>
                      <span className="text-[11px] text-slate-500 tabular-nums">
                        {col.rows.length} docs
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {activePollSummary && (
              <div className="space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                  <div>
                    <h2 className="text-base font-bold text-slate-900">
                      {activePollSummary.label}
                    </h2>
                    <p className="text-xs text-slate-500">{activePollSummary.description}</p>
                  </div>
                  <span className="text-xs font-semibold text-slate-600 tabular-nums">
                    Total: {activePollSummary.totalVotes.toLocaleString()} votes
                  </span>
                </div>

                {filteredPollRows.length === 0 ? (
                  <div className="py-10 text-center text-sm text-slate-500 border border-dashed border-slate-200 rounded-xl">
                    No recorded votes in this collection yet.
                  </div>
                ) : (
                  <div className="overflow-x-auto border border-slate-200 rounded-xl">
                    <table className="w-full text-sm">
                      <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                        <tr>
                          <th className="text-left px-4 py-3 font-semibold">Item / Nominee</th>
                          <th className="text-left px-4 py-3 font-semibold">Breakdown</th>
                          <th className="text-right px-4 py-3 font-semibold">Votes</th>
                          <th className="text-left px-4 py-3 font-semibold hidden md:table-cell">
                            Updated
                          </th>
                          <th className="text-right px-4 py-3 font-semibold">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {filteredPollRows.map((row) => {
                          const share =
                            activePollSummary.totalVotes > 0
                              ? Math.round((row.totalVotes / activePollSummary.totalVotes) * 100)
                              : 0;
                          return (
                            <tr key={row.id} className="hover:bg-slate-50/70">
                              <td className="px-4 py-3">
                                <p className="font-semibold text-slate-900">{row.title}</p>
                                <p className="text-xs text-slate-500 mt-0.5">
                                  {row.subtitle} ·{' '}
                                  <span className="font-mono text-[11px]">{row.id}</span>
                                </p>
                                <div className="mt-2 h-1.5 w-44 max-w-full bg-slate-100 rounded-full overflow-hidden">
                                  <div
                                    className="h-full bg-flag-500 rounded-full"
                                    style={{ width: `${share}%` }}
                                  />
                                </div>
                              </td>
                              <td className="px-4 py-3 text-xs text-slate-600 tabular-nums">
                                {row.breakdown}
                              </td>
                              <td className="px-4 py-3 text-right font-bold text-slate-900 tabular-nums whitespace-nowrap">
                                {row.totalVotes.toLocaleString()}{' '}
                                <span className="text-xs font-normal text-slate-500">
                                  ({share}%)
                                </span>
                              </td>
                              <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap hidden md:table-cell">
                                {formatDateTime(row.updatedAtMs)}
                              </td>
                              <td className="px-4 py-3 text-right">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setConfirmTarget({
                                      collectionName: row.collectionName,
                                      docId: row.id,
                                      label: row.title,
                                      subtitle: `Resets ${row.totalVotes} recorded votes back to 0.`,
                                    })
                                  }
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-rose-600 hover:bg-rose-50 border border-rose-200 transition-colors cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  <span>Reset</span>
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </div>
        ) : activeTab === 'arcade' ? (
          <div className="p-4 sm:p-5">
            {filteredArcade.length === 0 ? (
              <div className="py-10 text-center text-sm text-slate-500 border border-dashed border-slate-200 rounded-xl">
                No arcade scores found.
              </div>
            ) : (
              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                    <tr>
                      <th className="text-left px-4 py-3 font-semibold">Player Name</th>
                      <th className="text-left px-4 py-3 font-semibold">Game / Mode</th>
                      <th className="text-right px-4 py-3 font-semibold">Score</th>
                      <th className="text-left px-4 py-3 font-semibold hidden md:table-cell">
                        Submitted
                      </th>
                      <th className="text-right px-4 py-3 font-semibold">Moderate</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredArcade.map((row) => (
                      <tr key={row.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3">
                          <p className="font-semibold text-slate-900">{row.displayName}</p>
                          <p className="text-[11px] font-mono text-slate-400 truncate max-w-[180px]">
                            {row.id}
                          </p>
                        </td>
                        <td className="px-4 py-3">
                          <span className="inline-flex px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-xs font-semibold capitalize">
                            {row.gameMode}
                          </span>
                          {row.detail && (
                            <span className="ml-2 text-xs text-slate-500">{row.detail}</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right font-bold text-slate-900 tabular-nums">
                          {row.score.toLocaleString()}
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap hidden md:table-cell">
                          {formatDateTime(row.createdAtMs)}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmTarget({
                                collectionName: 'arcadeScores',
                                docId: row.id,
                                label: `${row.displayName} (${row.score})`,
                                subtitle: 'Permanently removes this score from the public Arcade leaderboard.',
                              })
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-rose-600 hover:bg-rose-50 border border-rose-200 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Delete</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ) : activeTab === 'quiz' ? (
          <div className="p-4 sm:p-5">
            {filteredQuiz.length === 0 ? (
              <div className="py-10 text-center text-sm text-slate-500 border border-dashed border-slate-200 rounded-xl">
                No quiz leaderboard entries found.
              </div>
            ) : (
              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                    <tr>
                      <th className="text-left px-4 py-3 font-semibold">Display Name</th>
                      <th className="text-left px-4 py-3 font-semibold">Category &amp; Mode</th>
                      <th className="text-right px-4 py-3 font-semibold">Score</th>
                      <th className="text-left px-4 py-3 font-semibold hidden md:table-cell">
                        Updated
                      </th>
                      <th className="text-right px-4 py-3 font-semibold">Moderate</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredQuiz.map((row) => (
                      <tr key={row.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3 font-semibold text-slate-900">
                          {row.displayName}
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-600">
                          <span className="font-semibold capitalize">{row.category}</span> ·{' '}
                          <span className="capitalize">{row.mode}</span>
                        </td>
                        <td className="px-4 py-3 text-right font-bold text-slate-900 tabular-nums whitespace-nowrap">
                          {row.score}/{row.total}{' '}
                          <span className="text-xs font-normal text-slate-500">({row.pct}%)</span>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap hidden md:table-cell">
                          {formatDateTime(row.updatedAtMs)}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmTarget({
                                collectionName: 'quizLeaderboard',
                                docId: row.id,
                                label: `${row.displayName} (${row.score}/${row.total})`,
                                subtitle: 'Removes this entry from the public Quiz leaderboard.',
                              })
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-rose-600 hover:bg-rose-50 border border-rose-200 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Delete</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ) : (
          <div className="p-4 sm:p-5">
            {dailyRows.length === 0 ? (
              <div className="py-10 text-center text-sm text-slate-500 border border-dashed border-slate-200 rounded-xl">
                No Daily Mystery Tiger statistics recorded yet.
              </div>
            ) : (
              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                    <tr>
                      <th className="text-left px-4 py-3 font-semibold">Date</th>
                      <th className="text-right px-4 py-3 font-semibold">Plays</th>
                      <th className="text-right px-4 py-3 font-semibold">Solves</th>
                      <th className="text-right px-4 py-3 font-semibold">Fails</th>
                      <th className="text-right px-4 py-3 font-semibold hidden sm:table-cell">
                        Avg Guesses
                      </th>
                      <th className="text-right px-4 py-3 font-semibold">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {dailyRows.map((row) => {
                      const solvePct =
                        row.totalPlays > 0 ? Math.round((row.totalSolves / row.totalPlays) * 100) : 0;
                      return (
                        <tr key={row.dateKey} className="hover:bg-slate-50/70">
                          <td className="px-4 py-3 font-mono font-semibold text-slate-900">
                            {row.dateKey}
                          </td>
                          <td className="px-4 py-3 text-right tabular-nums text-slate-800">
                            {row.totalPlays}
                          </td>
                          <td className="px-4 py-3 text-right tabular-nums text-emerald-700 font-semibold">
                            {row.totalSolves} ({solvePct}%)
                          </td>
                          <td className="px-4 py-3 text-right tabular-nums text-rose-600">
                            {row.fails}
                          </td>
                          <td className="px-4 py-3 text-right tabular-nums text-slate-600 hidden sm:table-cell">
                            {row.avgAttempts > 0 ? row.avgAttempts.toFixed(1) : '—'}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <button
                              type="button"
                              onClick={() =>
                                setConfirmTarget({
                                  collectionName: 'dailyChallengeStats',
                                  docId: row.dateKey,
                                  label: `Daily stats (${row.dateKey})`,
                                  subtitle: 'Deletes aggregate play counts for this date.',
                                })
                              }
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-rose-600 hover:bg-rose-50 border border-rose-200 transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Reset</span>
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Confirm Delete Modal */}
      {confirmTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs"
          onClick={() => !deleting && setConfirmTarget(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-2xl p-6 space-y-4"
          >
            <h3 className="text-lg font-bold text-slate-900">Confirm Deletion</h3>
            <p className="text-sm text-slate-700 font-medium">{confirmTarget.label}</p>
            <p className="text-xs text-slate-500">{confirmTarget.subtitle}</p>
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setConfirmTarget(null)}
                className="px-4 py-2 rounded-lg text-sm font-medium text-slate-700 border border-slate-200 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => void handleConfirmDelete()}
                className="px-4 py-2 rounded-lg text-sm font-semibold text-white bg-rose-600 hover:bg-rose-700 disabled:opacity-60 cursor-pointer"
              >
                {deleting ? 'Deleting...' : 'Delete Permanently'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
