import React, { useMemo } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowRight, GitCompare, Trash2, X } from 'lucide-react';
import { useData } from '../contexts/DataContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useRadio } from '../contexts/RadioContext';
import { getPlayerDivision } from '../services/players';
import { formatNumber, getLocalizedPlayerName } from '../i18n/translations';
import { MAX_COMPARE_TRAY, useCompareTray } from '../services/compareTray';
import PlayerAvatar from './PlayerAvatar';

export default function CompareTrayBar() {
  const { pathname } = useLocation();
  const { players } = useData();
  const { lang } = useLanguage();
  const { isOpen: radioOpen } = useRadio();
  const { trayIds, count, remove, clear, comparePath } = useCompareTray();

  const trayPlayers = useMemo(() => {
    const byId = new Map(players.map((p) => [p.id, p]));
    return trayIds
      .map((id) => byId.get(id))
      .filter((p): p is (typeof players)[number] => Boolean(p));
  }, [players, trayIds]);

  // Hide on /compare itself, admin routes, or when empty
  if (count === 0 || pathname.startsWith('/compare') || pathname.startsWith('/admin')) {
    return null;
  }

  return (
    <aside
      aria-label={lang === 'bn' ? 'তুলনা ট্রে' : 'Player compare tray'}
      className={`fixed left-3 right-3 sm:left-1/2 sm:right-auto sm:-translate-x-1/2 sm:min-w-[440px] sm:max-w-[680px] z-35 bg-gray-950/95 dark:bg-slate-900/98 text-white rounded-2xl border border-emerald-500/40 shadow-2xl backdrop-blur-md px-3.5 py-2.5 flex items-center justify-between gap-3 transition-all ${
        radioOpen
          ? 'bottom-[calc(15rem+env(safe-area-inset-bottom))] lg:bottom-[15rem]'
          : 'bottom-[calc(4.15rem+env(safe-area-inset-bottom))] lg:bottom-5'
      }`}
    >
      <div className="flex items-center gap-2 min-w-0 flex-1 overflow-x-auto no-scrollbar">
        <span className="hidden sm:inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-widest text-flag-gold-300 shrink-0 pr-1">
          <GitCompare className="w-3.5 h-3.5" aria-hidden="true" />
          <span className="tabular-nums">
            {formatNumber(count, lang)}/{formatNumber(MAX_COMPARE_TRAY, lang)}
          </span>
        </span>

        {trayPlayers.map((player) => (
          <div
            key={player.id}
            className="inline-flex items-center gap-1.5 pl-1 pr-1.5 py-1 rounded-full bg-white/10 border border-white/15 shrink-0"
          >
            <PlayerAvatar
              name={player.fullName}
              imageUrl={player.imageUrl}
              division={getPlayerDivision(player)}
              size="xs"
            />
            <span className="text-xs font-bold text-white max-w-[92px] truncate">
              {getLocalizedPlayerName(player, lang, 'short')}
            </span>
            <button
              type="button"
              onClick={() => remove(player.id)}
              aria-label={
                lang === 'bn'
                  ? `${getLocalizedPlayerName(player, lang, 'short')} সরান`
                  : `Remove ${player.knownAs}`
              }
              className="w-5 h-5 rounded-full hover:bg-white/20 flex items-center justify-center text-white/70 hover:text-white cursor-pointer"
            >
              <X className="w-3 h-3" aria-hidden="true" />
            </button>
          </div>
        ))}
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={clear}
          aria-label={lang === 'bn' ? 'ট্রে খালি করুন' : 'Clear compare tray'}
          title={lang === 'bn' ? 'মুছুন' : 'Clear'}
          className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 text-white/75 hover:text-rose-300 flex items-center justify-center transition-colors cursor-pointer"
        >
          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
        </button>

        <Link
          to={comparePath}
          className="min-h-[38px] px-3.5 rounded-xl bg-flag-500 hover:bg-flag-600 text-white text-xs font-extrabold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shadow-xs"
        >
          <span>
            {count >= 2
              ? lang === 'bn'
                ? `তুলনা (${formatNumber(count, 'bn')})`
                : `Compare (${count})`
              : lang === 'bn'
                ? 'খুলুন (১)'
                : 'Open (1)'}
          </span>
          <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        </Link>
      </div>
    </aside>
  );
}
