import React, { useMemo, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import {
  Trophy,
  ScrollText,
  Scale,
  Plus,
  Search,
  Pencil,
  Trash2,
  RotateCcw,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  Loader2,
  X,
} from 'lucide-react';
import { useData } from '../../contexts/DataContext';
import { TROPHY_ENTRIES, TrophyEntry } from '../../data/trophyCabinet';
import { HISTORIC_MATCHES, HistoricMatch } from '../../data/historicMatches';
import { CRICKET_DEBATES, CricketDebate, DEBATE_CATEGORY_META } from '../../data/debateArena';
import {
  saveTrophy,
  removeTrophy,
  saveHistoricMatch,
  removeHistoricMatch,
  saveDebate,
  removeDebate,
} from '../../services/firestoreData';
import VaultTrophyModal from '../../components/admin/VaultTrophyModal';
import VaultMatchModal from '../../components/admin/VaultMatchModal';
import VaultDebateModal from '../../components/admin/VaultDebateModal';

type VaultTab = 'trophies' | 'matches' | 'debates';

const BUILTIN_TROPHY_IDS = new Set(TROPHY_ENTRIES.map((t) => t.id));
const BUILTIN_MATCH_IDS = new Set(HISTORIC_MATCHES.map((m) => m.id));
const BUILTIN_DEBATE_IDS = new Set(CRICKET_DEBATES.map((d) => d.id));

function createEmptyTrophy(): TrophyEntry {
  const year = new Date().getFullYear();
  return {
    id: '',
    year,
    yearBn: '',
    category: 'banglawash',
    pollGroup: 'banglawash',
    shape: 'cup',
    metal: 'gold',
    scorelineEn: '',
    scorelineBn: '',
    titleEn: '',
    titleBn: '',
    venueEn: '',
    venueBn: '',
    opponentEn: '',
    opponentBn: '',
    formatLabelEn: 'ODI Series',
    formatLabelBn: '',
    captainId: '',
    captainEn: '',
    captainBn: '',
    mvpEn: '',
    mvpBn: '',
    summaryEn: '',
    summaryBn: '',
    highlightEn: '',
    highlightBn: '',
    matchId: '',
    featured: false,
  };
}

function createEmptyMatch(): HistoricMatch {
  const today = new Date().toISOString().slice(0, 10);
  return {
    id: '',
    milestoneId: '',
    category: 'men',
    format: 'ODI',
    date: today,
    year: Number(today.slice(0, 4)),
    titleEn: '',
    titleBn: '',
    tournamentEn: '',
    tournamentBn: '',
    opponentEn: '',
    opponentBn: '',
    venueEn: '',
    venueBn: '',
    resultEn: '',
    resultBn: '',
    summaryScoreEn: '',
    summaryScoreBn: '',
    tossEn: '',
    tossBn: '',
    playerOfMatchEn: '',
    playerOfMatchBn: '',
    playerOfMatchFiguresEn: '',
    playerOfMatchFiguresBn: '',
    turningPointEn: '',
    turningPointBn: '',
    legacyEn: '',
    legacyBn: '',
    innings: [
      {
        teamEn: 'Bangladesh',
        teamBn: 'বাংলাদেশ',
        isBangladesh: true,
        score: '',
        overs: '',
        topBatters: [{ nameEn: '', nameBn: '', runs: 0, balls: 0 }],
        topBowlers: [{ nameEn: '', nameBn: '', overs: '0', runs: 0, wickets: 0 }],
      },
      {
        teamEn: '',
        teamBn: '',
        isBangladesh: false,
        score: '',
        overs: '',
        topBatters: [{ nameEn: '', nameBn: '', runs: 0, balls: 0 }],
        topBowlers: [{ nameEn: '', nameBn: '', overs: '0', runs: 0, wickets: 0 }],
      },
    ],
    linkedPlayerIds: [],
  };
}

function createEmptyDebate(): CricketDebate {
  return {
    id: '',
    category: 'player-duels',
    titleEn: '',
    titleBn: '',
    questionEn: '',
    questionBn: '',
    featured: false,
    sideA: {
      nameEn: '',
      nameBn: '',
      taglineEn: '',
      taglineBn: '',
      keyMetricLabelEn: '',
      keyMetricLabelBn: '',
      keyMetricValueEn: '',
      keyMetricValueBn: '',
      casePointsEn: [],
      casePointsBn: [],
      playerIds: [],
      division: 'men',
    },
    sideB: {
      nameEn: '',
      nameBn: '',
      taglineEn: '',
      taglineBn: '',
      keyMetricLabelEn: '',
      keyMetricLabelBn: '',
      keyMetricValueEn: '',
      keyMetricValueBn: '',
      casePointsEn: [],
      casePointsBn: [],
      playerIds: [],
      division: 'men',
    },
  };
}

function SourceBadge({ isLive, isBuiltIn }: { isLive: boolean; isBuiltIn: boolean }) {
  if (isLive && !isBuiltIn) {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 whitespace-nowrap">
        Live
      </span>
    );
  }
  if (isLive && isBuiltIn) {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200 whitespace-nowrap">
        Customized
      </span>
    );
  }
  return (
    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 text-slate-600 border border-slate-200 whitespace-nowrap">
      Built-in
    </span>
  );
}

const TROPHY_CATEGORY_LABELS: Record<TrophyEntry['category'], string> = {
  'global-titles': 'Global Title',
  banglawash: 'Banglawash / ODI',
  'test-wins': 'Test Landmark',
};

export default function AdminVaultPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const rawTab = searchParams.get('tab');
  const activeTab: VaultTab =
    rawTab === 'matches' || rawTab === 'debates' ? rawTab : 'trophies';

  const {
    trophies,
    trophyLiveIds,
    historicMatches,
    historicMatchLiveIds,
    debates,
    debateLiveIds,
    allPlayers,
    refreshCatalog,
  } = useData();

  const [query, setQuery] = useState('');
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [trophyModal, setTrophyModal] = useState<{ entry: TrophyEntry; isNew: boolean } | null>(null);
  const [matchModal, setMatchModal] = useState<{ match: HistoricMatch; isNew: boolean } | null>(null);
  const [debateModal, setDebateModal] = useState<{ debate: CricketDebate; isNew: boolean } | null>(null);
  const [pendingDelete, setPendingDelete] = useState<{
    tab: VaultTab;
    id: string;
    label: string;
    isBuiltIn: boolean;
  } | null>(null);

  const trophyLiveSet = useMemo(() => new Set(trophyLiveIds), [trophyLiveIds]);
  const matchLiveSet = useMemo(() => new Set(historicMatchLiveIds), [historicMatchLiveIds]);
  const debateLiveSet = useMemo(() => new Set(debateLiveIds), [debateLiveIds]);

  const setActiveTab = (tab: VaultTab) => {
    setQuery('');
    setSearchParams({ tab }, { replace: true });
  };

  const q = query.trim().toLowerCase();

  const filteredTrophies = useMemo(() => {
    if (!q) return trophies;
    return trophies.filter(
      (t) =>
        t.titleEn.toLowerCase().includes(q) ||
        t.opponentEn.toLowerCase().includes(q) ||
        t.id.toLowerCase().includes(q) ||
        String(t.year).includes(q)
    );
  }, [trophies, q]);

  const filteredMatches = useMemo(() => {
    if (!q) return historicMatches;
    return historicMatches.filter(
      (m) =>
        m.titleEn.toLowerCase().includes(q) ||
        m.opponentEn.toLowerCase().includes(q) ||
        m.venueEn.toLowerCase().includes(q) ||
        m.id.toLowerCase().includes(q) ||
        String(m.year).includes(q)
    );
  }, [historicMatches, q]);

  const filteredDebates = useMemo(() => {
    if (!q) return debates;
    return debates.filter(
      (d) =>
        d.titleEn.toLowerCase().includes(q) ||
        d.questionEn.toLowerCase().includes(q) ||
        d.sideA.nameEn.toLowerCase().includes(q) ||
        d.sideB.nameEn.toLowerCase().includes(q) ||
        d.id.toLowerCase().includes(q)
    );
  }, [debates, q]);

  const totalLiveOverrides =
    trophyLiveIds.length + historicMatchLiveIds.length + debateLiveIds.length;

  const handleSaveTrophy = async (entry: TrophyEntry) => {
    setSaving(true);
    setNotice(null);
    try {
      const isNewDoc = Boolean(trophyModal?.isNew) || !trophyLiveSet.has(entry.id);
      await saveTrophy(entry, isNewDoc);
      await refreshCatalog(true);
      setTrophyModal(null);
      setNotice({ type: 'ok', text: `Saved trophy "${entry.titleEn}" to live catalog.` });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to save trophy.';
      setNotice({ type: 'err', text: msg });
      throw err;
    } finally {
      setSaving(false);
    }
  };

  const handleSaveMatch = async (match: HistoricMatch) => {
    setSaving(true);
    setNotice(null);
    try {
      const isNewDoc = Boolean(matchModal?.isNew) || !matchLiveSet.has(match.id);
      await saveHistoricMatch(match, isNewDoc);
      await refreshCatalog(true);
      setMatchModal(null);
      setNotice({ type: 'ok', text: `Saved scorecard "${match.titleEn}" to live catalog.` });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to save scorecard.';
      setNotice({ type: 'err', text: msg });
      throw err;
    } finally {
      setSaving(false);
    }
  };

  const handleSaveDebate = async (debate: CricketDebate) => {
    setSaving(true);
    setNotice(null);
    try {
      const isNewDoc = Boolean(debateModal?.isNew) || !debateLiveSet.has(debate.id);
      await saveDebate(debate, isNewDoc);
      await refreshCatalog(true);
      setDebateModal(null);
      setNotice({ type: 'ok', text: `Saved debate "${debate.titleEn}" to live catalog.` });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to save debate.';
      setNotice({ type: 'err', text: msg });
      throw err;
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!pendingDelete) return;
    setSaving(true);
    setNotice(null);
    try {
      if (pendingDelete.tab === 'trophies') {
        await removeTrophy(pendingDelete.id);
      } else if (pendingDelete.tab === 'matches') {
        await removeHistoricMatch(pendingDelete.id);
      } else {
        await removeDebate(pendingDelete.id);
      }
      await refreshCatalog(true);
      setNotice({
        type: 'ok',
        text: pendingDelete.isBuiltIn
          ? `Restored "${pendingDelete.label}" to built-in default.`
          : `Deleted "${pendingDelete.label}" from live catalog.`,
      });
      setPendingDelete(null);
    } catch (err) {
      setNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to remove entry.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleOpenNew = () => {
    if (activeTab === 'trophies') {
      setTrophyModal({ entry: createEmptyTrophy(), isNew: true });
    } else if (activeTab === 'matches') {
      setMatchModal({ match: createEmptyMatch(), isNew: true });
    } else {
      setDebateModal({ debate: createEmptyDebate(), isNew: true });
    }
  };

  const newButtonLabel =
    activeTab === 'trophies'
      ? 'Publish Trophy'
      : activeTab === 'matches'
        ? 'Publish Scorecard'
        : 'Publish Debate';

  const publicLink =
    activeTab === 'trophies'
      ? { to: '/cabinet', label: 'View Trophy Cabinet' }
      : activeTab === 'matches'
        ? { to: '/matches', label: 'View Historic Matches' }
        : { to: '/debates', label: 'View Debate Arena' };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Vault Publisher</h1>
          <p className="text-sm text-slate-500 mt-1">
            Publish new trophies &amp; Banglawash sweeps, historic match scorecards, and debate prompts directly to the live site.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Link
            to={publicLink.to}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            {publicLink.label}
          </Link>
          <button
            type="button"
            onClick={handleOpenNew}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-flag-500 rounded-lg hover:bg-flag-600 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            {newButtonLabel}
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-xs font-medium text-slate-500">Trophies &amp; Sweeps</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">{trophies.length}</p>
          <p className="text-[11px] text-slate-400 mt-0.5">{trophyLiveIds.length} live override(s)</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-xs font-medium text-slate-500">Historic Scorecards</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">{historicMatches.length}</p>
          <p className="text-[11px] text-slate-400 mt-0.5">{historicMatchLiveIds.length} live override(s)</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-xs font-medium text-slate-500">Debate Prompts</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">{debates.length}</p>
          <p className="text-[11px] text-slate-400 mt-0.5">{debateLiveIds.length} live override(s)</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-xs font-medium text-slate-500">Live Firestore Entries</p>
          <p className="text-2xl font-bold text-flag-600 mt-1">{totalLiveOverrides}</p>
          <p className="text-[11px] text-slate-400 mt-0.5">Merged over built-in vault</p>
        </div>
      </div>

      {/* Notice Banner */}
      {notice && (
        <div
          className={`flex items-start justify-between gap-3 p-3.5 rounded-xl border text-xs ${
            notice.type === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-red-50 border-red-200 text-red-800'
          }`}
        >
          <div className="flex items-start gap-2">
            {notice.type === 'ok' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            )}
            <span>{notice.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="p-0.5 hover:opacity-70 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Tabs + Search Card */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="px-4 sm:px-5 pt-3 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-1 overflow-x-auto">
            {([
              { id: 'trophies', label: 'Trophies & Sweeps', count: trophies.length, icon: Trophy },
              { id: 'matches', label: 'Historic Scorecards', count: historicMatches.length, icon: ScrollText },
              { id: 'debates', label: 'Debate Prompts', count: debates.length, icon: Scale },
            ] as const).map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-2 px-3.5 py-2.5 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'border-flag-500 text-flag-600'
                      : 'border-transparent text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                  <span
                    className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold ${
                      active ? 'bg-flag-500/10 text-flag-600' : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="relative pb-3 sm:pb-2 sm:w-64">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder={`Search ${activeTab}...`}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-flag-500/30"
            />
          </div>
        </div>

        {/* Table Content */}
        <div className="overflow-x-auto">
          {activeTab === 'trophies' && (
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Trophy / Series</th>
                  <th className="py-3 px-3">Year</th>
                  <th className="py-3 px-3">Category</th>
                  <th className="py-3 px-3">Scoreline</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredTrophies.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-slate-500">
                      No trophies match &ldquo;{query}&rdquo;.
                    </td>
                  </tr>
                ) : (
                  filteredTrophies.map((t) => {
                    const isLive = trophyLiveSet.has(t.id);
                    const isBuiltIn = BUILTIN_TROPHY_IDS.has(t.id);
                    return (
                      <tr key={t.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4">
                          <p className="font-semibold text-slate-900">{t.titleEn}</p>
                          <p className="text-[11px] text-slate-400 font-mono truncate max-w-xs">{t.id}</p>
                        </td>
                        <td className="py-3 px-3 font-mono text-slate-700 whitespace-nowrap">{t.year}</td>
                        <td className="py-3 px-3 text-slate-600 whitespace-nowrap">
                          {TROPHY_CATEGORY_LABELS[t.category]}
                        </td>
                        <td className="py-3 px-3 text-slate-700 whitespace-nowrap">{t.scorelineEn}</td>
                        <td className="py-3 px-3">
                          <SourceBadge isLive={isLive} isBuiltIn={isBuiltIn} />
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => setTrophyModal({ entry: t, isNew: !isLive })}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-100 cursor-pointer"
                            >
                              <Pencil className="w-3 h-3" /> Edit
                            </button>
                            {isLive && (
                              <button
                                type="button"
                                onClick={() =>
                                  setPendingDelete({
                                    tab: 'trophies',
                                    id: t.id,
                                    label: t.titleEn,
                                    isBuiltIn,
                                  })
                                }
                                title={isBuiltIn ? 'Restore built-in default' : 'Delete live entry'}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium text-red-600 border border-red-200 rounded-lg hover:bg-red-50 cursor-pointer"
                              >
                                {isBuiltIn ? (
                                  <RotateCcw className="w-3 h-3" />
                                ) : (
                                  <Trash2 className="w-3 h-3" />
                                )}
                                {isBuiltIn ? 'Reset' : 'Delete'}
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          )}

          {activeTab === 'matches' && (
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Match Headline</th>
                  <th className="py-3 px-3">Date</th>
                  <th className="py-3 px-3">Format</th>
                  <th className="py-3 px-3">Result</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredMatches.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-slate-500">
                      No scorecards match &ldquo;{query}&rdquo;.
                    </td>
                  </tr>
                ) : (
                  filteredMatches.map((m) => {
                    const isLive = matchLiveSet.has(m.id);
                    const isBuiltIn = BUILTIN_MATCH_IDS.has(m.id);
                    return (
                      <tr key={m.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4">
                          <p className="font-semibold text-slate-900">{m.titleEn}</p>
                          <p className="text-[11px] text-slate-400">
                            {m.venueEn} · {m.innings.length} innings
                          </p>
                        </td>
                        <td className="py-3 px-3 font-mono text-slate-700 whitespace-nowrap">{m.date}</td>
                        <td className="py-3 px-3 text-slate-600 whitespace-nowrap">
                          {m.format} · {m.category.toUpperCase()}
                        </td>
                        <td className="py-3 px-3 text-slate-700 max-w-xs truncate">{m.resultEn}</td>
                        <td className="py-3 px-3">
                          <SourceBadge isLive={isLive} isBuiltIn={isBuiltIn} />
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => setMatchModal({ match: m, isNew: !isLive })}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-100 cursor-pointer"
                            >
                              <Pencil className="w-3 h-3" /> Edit
                            </button>
                            {isLive && (
                              <button
                                type="button"
                                onClick={() =>
                                  setPendingDelete({
                                    tab: 'matches',
                                    id: m.id,
                                    label: m.titleEn,
                                    isBuiltIn,
                                  })
                                }
                                title={isBuiltIn ? 'Restore built-in default' : 'Delete live entry'}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium text-red-600 border border-red-200 rounded-lg hover:bg-red-50 cursor-pointer"
                              >
                                {isBuiltIn ? (
                                  <RotateCcw className="w-3 h-3" />
                                ) : (
                                  <Trash2 className="w-3 h-3" />
                                )}
                                {isBuiltIn ? 'Reset' : 'Delete'}
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          )}

          {activeTab === 'debates' && (
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Debate Title</th>
                  <th className="py-3 px-3">Category</th>
                  <th className="py-3 px-3">Matchup</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredDebates.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-slate-500">
                      No debates match &ldquo;{query}&rdquo;.
                    </td>
                  </tr>
                ) : (
                  filteredDebates.map((d) => {
                    const isLive = debateLiveSet.has(d.id);
                    const isBuiltIn = BUILTIN_DEBATE_IDS.has(d.id);
                    return (
                      <tr key={d.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4">
                          <p className="font-semibold text-slate-900">{d.titleEn}</p>
                          <p className="text-[11px] text-slate-400 font-mono truncate max-w-xs">{d.id}</p>
                        </td>
                        <td className="py-3 px-3 text-slate-600 whitespace-nowrap">
                          {DEBATE_CATEGORY_META[d.category]?.labelEn || d.category}
                        </td>
                        <td className="py-3 px-3 text-slate-700 max-w-sm truncate">
                          {d.sideA.nameEn} vs {d.sideB.nameEn}
                        </td>
                        <td className="py-3 px-3">
                          <SourceBadge isLive={isLive} isBuiltIn={isBuiltIn} />
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => setDebateModal({ debate: d, isNew: !isLive })}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-100 cursor-pointer"
                            >
                              <Pencil className="w-3 h-3" /> Edit
                            </button>
                            {isLive && (
                              <button
                                type="button"
                                onClick={() =>
                                  setPendingDelete({
                                    tab: 'debates',
                                    id: d.id,
                                    label: d.titleEn,
                                    isBuiltIn,
                                  })
                                }
                                title={isBuiltIn ? 'Restore built-in default' : 'Delete live entry'}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium text-red-600 border border-red-200 rounded-lg hover:bg-red-50 cursor-pointer"
                              >
                                {isBuiltIn ? (
                                  <RotateCcw className="w-3 h-3" />
                                ) : (
                                  <Trash2 className="w-3 h-3" />
                                )}
                                {isBuiltIn ? 'Reset' : 'Delete'}
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Modals */}
      {trophyModal && (
        <VaultTrophyModal
          initial={trophyModal.entry}
          isNew={trophyModal.isNew}
          players={allPlayers}
          saving={saving}
          onSave={handleSaveTrophy}
          onClose={() => setTrophyModal(null)}
        />
      )}

      {matchModal && (
        <VaultMatchModal
          initial={matchModal.match}
          isNew={matchModal.isNew}
          players={allPlayers}
          saving={saving}
          onSave={handleSaveMatch}
          onClose={() => setMatchModal(null)}
        />
      )}

      {debateModal && (
        <VaultDebateModal
          initial={debateModal.debate}
          isNew={debateModal.isNew}
          players={allPlayers}
          saving={saving}
          onSave={handleSaveDebate}
          onClose={() => setDebateModal(null)}
        />
      )}

      {/* Delete / Restore Confirmation Modal */}
      {pendingDelete && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-md p-6 space-y-4">
            <h3 className="text-base font-bold text-slate-900">
              {pendingDelete.isBuiltIn ? 'Restore Built-in Default?' : 'Delete Live Entry?'}
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              {pendingDelete.isBuiltIn
                ? `This removes your live Firestore override for "${pendingDelete.label}" and restores the built-in archive version.`
                : `This permanently removes "${pendingDelete.label}" from the live site.`}
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={saving}
                onClick={() => setPendingDelete(null)}
                className="px-4 py-2 text-xs font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={handleConfirmDelete}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-red-600 rounded-lg hover:bg-red-700 disabled:opacity-50 cursor-pointer"
              >
                {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                {pendingDelete.isBuiltIn ? 'Restore Default' : 'Delete Entry'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
