import React from 'react';
import { Heart } from 'lucide-react';
import { motion } from 'motion/react';
import { useFavorites } from '../hooks/useFavorites';
import { useLanguage } from '../contexts/LanguageContext';
import { getLocalizedPlayerName } from '../i18n/translations';
import { Player } from '../types/player';

interface FavoriteButtonProps {
  player: Player;
  showLabel?: boolean;
}

export default function FavoriteButton({ player, showLabel = false }: FavoriteButtonProps) {
  const { isFavorite, toggleFavorite } = useFavorites();
  const { lang, t } = useLanguage();
  const active = isFavorite(player.id);
  const label = active ? t.common.removeFromFavorites : t.common.addToFavorites;
  const displayName = getLocalizedPlayerName(player, lang, 'short');

  return (
    <motion.button
      type="button"
      whileHover={{ scale: 1.1 }}
      whileTap={{ scale: 0.9 }}
      aria-pressed={active}
      aria-label={`${label}: ${displayName}`}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        toggleFavorite(player.id);
      }}
      className={`flex items-center space-x-2 p-2 rounded-full transition-colors ${
        active 
          ? 'bg-flag-red-50 dark:bg-rose-950/60 text-flag-red-500 dark:text-rose-400' 
          : 'bg-gray-100 dark:bg-slate-800 text-gray-400 dark:text-slate-400 hover:bg-gray-200 dark:hover:bg-slate-700'
      }`}
      title={label}
    >
      <Heart 
        aria-hidden="true"
        className={`w-5 h-5 ${active ? 'fill-flag-red-500 dark:fill-rose-400' : ''}`} 
      />
      {showLabel && (
        <span className="text-xs font-bold uppercase tracking-widest">
          {active ? t.common.favorited : t.common.favorite}
        </span>
      )}
    </motion.button>
  );
}
