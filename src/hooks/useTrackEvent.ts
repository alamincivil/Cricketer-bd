import { useCallback } from 'react';
import {
  trackComparison,
  trackDreamXiShare,
  trackMapDistrictClick,
  trackPageView,
  trackPlayerView,
  trackQuizComplete,
  trackQuizStart,
  trackSearchQuery,
  trackStatCardDownload,
} from '../services/analytics';

/**
 * Custom hook for tracking analytics events to Firestore (quota-safe daily aggregation)
 * and optional Google Analytics gtag if present.
 */
export const useTrackEvent = () => {
  const track = useCallback((eventName: string, params?: Record<string, any>) => {
    if (typeof window !== 'undefined' && (window as any).gtag) {
      (window as any).gtag('event', eventName, params);
    }

    if (eventName === 'page_view' && params?.page_path) {
      void trackPageView(String(params.page_path));
    } else if (eventName === 'player_view' && params?.player_id) {
      void trackPlayerView(String(params.player_id));
    } else if (eventName === 'search' && params?.query) {
      void trackSearchQuery(String(params.query), Number(params.resultCount ?? 0));
    } else if (eventName === 'compare_players' && params?.playerA && params?.playerB) {
      void trackComparison(String(params.playerA), String(params.playerB));
    } else if (eventName === 'quiz_start') {
      void trackQuizStart();
    } else if (eventName === 'quiz_complete') {
      const total = params?.total !== undefined ? Number(params.total) : undefined;
      void trackQuizComplete(Number(params?.score ?? 0), total);
    } else if (eventName === 'map_district_click' && params?.district) {
      void trackMapDistrictClick(String(params.district));
    } else if (eventName === 'dream_xi_share') {
      void trackDreamXiShare(
        String(params?.mode || 'all-time'),
        params?.squadKey ? String(params.squadKey) : undefined
      );
    } else if (eventName === 'stat_card_download') {
      void trackStatCardDownload(String(params?.cardKey || params?.mode || 'card'));
    }
  }, []);

  return { track };
};
