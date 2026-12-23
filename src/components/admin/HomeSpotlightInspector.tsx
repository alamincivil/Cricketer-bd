import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Sparkles,
  Pin,
  PinOff,
  ExternalLink,
  Trophy,
  Shirt,
  Zap,
  Crown,
  AlertCircle,
  CheckCircle2,
  Plus,
  Loader2,
  ScrollText,
  Scale,
} from 'lucide-react';
import { useData } from '../../contexts/DataContext';
import { setPlayerFeatured } from '../../services/firestoreData';
import { JERSEY_ENTRIES } from '../../data/jerseys';
import { THRILLER_VAULT } from '../../data/thrillers';
import { TIGRESS_NOMINEES } from '../../data/tigresses';
import { Player } from '../../types/player';
import PlayerAvatar from '../PlayerAvatar';

function getCareerMatches(player: Player): number {
  return Object.values(player.statsSummary || {}).reduce(
    (sum, s) => sum + (s?.matches || 0),
    0
  );
}

function hasPortrait(player: Player): boolean {
  return typeof player.imageUrl === 'string' && player.imageUrl.trim().length > 0;
}

export default function HomeSpotlightInspector() {
  const {
    players,
    trophies,
    historicMatches,
    debates,
    dataSource,
    refreshCatalog,
  } = useData();

  const [busyId, setBusyId] = useState<string | null>(null);
  const [selectedPinId, setSelectedPinId] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const { activeSlots, pinnedPlayers, overflowPinned, availableToPin } = useMemo(() => {
    const flagged = players.filter((p) => p.featured);
    const flaggedIds = new Set(flagged.map((p) => p.id));

    const compareFiller = (a: Player, b: Player) =>
      getCareerMatches(b) - getCareerMatches(a) || a.id.localeCompare(b.id);

    const remaining = players.filter((p) => !flaggedIds.has(p.id));
    const withPhoto = remaining.filter(hasPortrait).sort(compareFiller);
    const withoutPhoto = remaining.filter((p) => !hasPortrait(p)).sort(compareFiller);

    const ordered = [...flagged, ...withPhoto, ...withoutPhoto];
    const slots = ordered.slice(0, 6).map((player, index) => ({
      slot: index + 1,
      player,
      isPinned: flaggedIds.has(player.id),
      matches: getCareerMatches(player),
      hasPhoto: hasPortrait(player),
    }));

    const available = [...remaining].sort((a, b) =>
      a.knownAs.localeCompare(b.knownAs)
    );

    return {
      activeSlots: slots,
      pinnedPlayers: flagged,
      overflowPinned: flagged.slice(6),
      availableToPin: available,
    };
  }, [players]);

  const handleToggleFeatured = async (player: Player, nextFeatured: boolean) => {
    if (dataSource === 'static-fallback') {
      setFeedback({
        type: 'err',
        text: 'Seed Firestore first before pinning or unpinning players on the live Home page.',
      });
      return;
    }

    setBusyId(player.id);
    setFeedback(null);
    try {
      await setPlayerFeatured(player.id, nextFeatured);
      await refreshCatalog(true);
      setFeedback({
        type: 'ok',
        text: nextFeatured
          ? `Pinned ${player.knownAs} to the Home Featured Tigers strip.`
          : `Unpinned ${player.knownAs}. Remaining slots auto-fill with top-capped Tigers.`,
      });
      if (nextFeatured) setSelectedPinId('');
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Could not update spotlight status.',
      });
    } finally {
      setBusyId(null);
    }
  };

  const handlePinSelected = () => {
    const target = availableToPin.find((p) => p.id === selectedPinId);
    if (!target) return;
    void handleToggleFeatured(target, true);
  };

  const showcaseCards = [
    {
      title: 'Trophy Cabinet',
      route: '/cabinet',
      adminLink: '/admin/vault?tab=trophies',
      count: `${trophies.length} honors`,
      note: 'Shows 1997 ICC Trophy & 2020 U19 WC artwork on Home.',
      icon: Trophy,
      accent: 'text-amber-600 bg-amber-50',
    },
    {
      title: 'Iconic Jerseys',
      route: '/jerseys',
      adminLink: null,
      count: `${JERSEY_ENTRIES.length} kits`,
      note: 'Shows 1999 WC & 2019 WC front kit previews on Home.',
      icon: Shirt,
      accent: 'text-emerald-700 bg-emerald-50',
    },
    {
      title: 'Thrillers Vault',
      route: '/thrillers',
      adminLink: '/admin/vault?tab=matches',
      count: `${THRILLER_VAULT.length} thrillers · ${historicMatches.length} scorecards`,
      note: 'Shows miniature final-over ball strip preview on Home.',
      icon: Zap,
      accent: 'text-rose-700 bg-rose-50',
    },
    {
      title: 'Tigresses Hub',
      route: '/tigresses',
      adminLink: '/admin/vault?tab=debates',
      count: `${TIGRESS_NOMINEES.length} nominees · ${debates.length} debates`,
      note: 'Shows 2018 Asia Cup champion jersey on Home.',
      icon: Crown,
      accent: 'text-pink-700 bg-pink-50',
    },
  ];

  return (
    <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-emerald-50 text-flag-500 flex items-center justify-center shrink-0 mt-0.5">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Home Showcase &amp; Spotlight Inspector
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Exact preview of the 6 Featured Tigers slots (pinned first, then auto-filled by career matches) and the 4 Home crown-jewel showcase cards.
            </p>
          </div>
        </div>
        <Link
          to="/"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50 self-start sm:self-auto whitespace-nowrap shrink-0"
        >
          Preview Home
          <ExternalLink className="w-3.5 h-3.5" />
        </Link>
      </div>

      {feedback && (
        <div
          className={`p-3 rounded-lg border text-xs flex items-center gap-2 ${
            feedback.type === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-red-50 border-red-200 text-red-800'
          }`}
        >
          {feedback.type === 'ok' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Featured Tigers Controls */}
      <div className="space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs">
            <span className="font-semibold text-slate-900">
              Featured Tigers Slots (6 visible on Home)
            </span>
            <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-mono tabular-nums">
              {pinnedPlayers.length} pinned · {Math.max(0, 6 - pinnedPlayers.length)} auto-filled
            </span>
          </div>

          <div className="flex items-center gap-2">
            <select
              value={selectedPinId}
              onChange={(e) => setSelectedPinId(e.target.value)}
              aria-label="Choose a player to pin to Home"
              className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white text-slate-800 min-w-[190px]"
            >
              <option value="">Pin a player to Home...</option>
              {availableToPin.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.knownAs} ({getCareerMatches(p)} matches)
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={handlePinSelected}
              disabled={!selectedPinId || Boolean(busyId)}
              className="inline-flex items-center gap-1 px-3 py-1.5 bg-flag-500 text-white text-xs font-semibold rounded-lg hover:bg-flag-600 disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Pin
            </button>
          </div>
        </div>

        {overflowPinned.length > 0 && (
          <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900 flex flex-wrap items-center justify-between gap-2">
            <span>
              <strong>{overflowPinned.length} pinned player{overflowPinned.length === 1 ? '' : 's'} hidden:</strong>{' '}
              Home only shows the first 6. Overflow:{' '}
              {overflowPinned.map((p) => p.knownAs).join(', ')}.
            </span>
            <Link to="/admin/players" className="font-semibold text-amber-950 underline">
              Manage in Players
            </Link>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {activeSlots.map(({ slot, player, isPinned, matches, hasPhoto }) => {
            const isBusy = busyId === player.id;
            return (
              <div
                key={player.id}
                className={`p-3.5 rounded-xl border flex items-center justify-between gap-3 ${
                  isPinned
                    ? 'border-emerald-200 bg-emerald-50/40'
                    : 'border-slate-200 bg-slate-50/60'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="relative shrink-0">
                    <PlayerAvatar
                      name={player.knownAs}
                      imageUrl={player.imageUrl}
                      size="sm"
                      division={player.division}
                    />
                    <span className="absolute -top-1 -left-1 w-4 h-4 rounded-full bg-slate-900 text-white text-[9px] font-bold flex items-center justify-center tabular-nums">
                      {slot}
                    </span>
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 truncate">
                      {player.knownAs}
                    </p>
                    <p className="text-[11px] text-slate-500 truncate tabular-nums">
                      {player.role} · {matches} matches{hasPhoto ? '' : ' · monogram'}
                    </p>
                    <span
                      className={`inline-block mt-1 px-1.5 py-0.5 text-[10px] font-semibold rounded ${
                        isPinned
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {isPinned ? 'Pinned' : 'Auto-filled'}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={Boolean(busyId)}
                  onClick={() => void handleToggleFeatured(player, !isPinned)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold rounded-lg border shrink-0 transition-colors cursor-pointer disabled:opacity-50 ${
                    isPinned
                      ? 'border-slate-200 bg-white text-slate-700 hover:bg-red-50 hover:text-red-700 hover:border-red-200'
                      : 'border-flag-500/40 bg-white text-flag-600 hover:bg-flag-500 hover:text-white'
                  }`}
                >
                  {isBusy ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : isPinned ? (
                    <PinOff className="w-3 h-3" />
                  ) : (
                    <Pin className="w-3 h-3" />
                  )}
                  {isPinned ? 'Unpin' : 'Pin'}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* 4 Home Crown Jewel Showcase Cards */}
      <div className="pt-4 border-t border-slate-100 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Home Crown-Jewel Showcase Cards (2×2 Gallery)
          </h3>
          <div className="flex items-center gap-3 text-xs">
            <Link
              to="/admin/vault?tab=trophies"
              className="inline-flex items-center gap-1 font-medium text-flag-600 hover:underline"
            >
              <Trophy className="w-3.5 h-3.5" /> Trophies
            </Link>
            <Link
              to="/admin/vault?tab=matches"
              className="inline-flex items-center gap-1 font-medium text-flag-600 hover:underline"
            >
              <ScrollText className="w-3.5 h-3.5" /> Scorecards
            </Link>
            <Link
              to="/admin/vault?tab=debates"
              className="inline-flex items-center gap-1 font-medium text-flag-600 hover:underline"
            >
              <Scale className="w-3.5 h-3.5" /> Debates
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {showcaseCards.map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.route}
                className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/40 flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className={`w-7 h-7 rounded-lg flex items-center justify-center ${card.accent}`}>
                      <Icon className="w-4 h-4" />
                    </span>
                    <Link
                      to={card.route}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[11px] font-medium text-slate-500 hover:text-slate-900 inline-flex items-center gap-1"
                    >
                      {card.route}
                      <ExternalLink className="w-3 h-3" />
                    </Link>
                  </div>
                  <p className="text-sm font-semibold text-slate-900 mt-2.5">{card.title}</p>
                  <p className="text-[11px] font-mono text-slate-600 mt-0.5">{card.count}</p>
                  <p className="text-[11px] text-slate-500 mt-1.5 leading-relaxed">{card.note}</p>
                </div>
                {card.adminLink && (
                  <Link
                    to={card.adminLink}
                    className="text-[11px] font-semibold text-flag-600 hover:underline self-start"
                  >
                    Publish new entry →
                  </Link>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
