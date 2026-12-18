import React, { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { useTrackEvent } from '../hooks/useTrackEvent';

interface AnalyticsProps {
  children?: React.ReactNode;
  event?: string;
  params?: Record<string, any>;
}

/**
 * Analytics component to track page views and custom events.
 * Can be used as a wrapper or as a standalone component.
 */
export default function Analytics({ children, event, params }: AnalyticsProps) {
  const location = useLocation();
  const { track } = useTrackEvent();
  const paramsKey = JSON.stringify(params ?? null);
  const paramsRef = useRef(params);
  paramsRef.current = params;

  // Track page views on route change when acting as global route tracker (no custom event prop)
  useEffect(() => {
    if (event !== undefined) return;
    track('page_view', {
      page_path: location.pathname,
      page_title: document.title,
      page_location: window.location.href,
    });
  }, [location.pathname, event, track]);

  // Track custom event only when event name or serialized params actually change
  useEffect(() => {
    if (event) {
      track(event, paramsRef.current);
    }
  }, [event, paramsKey, track]);

  return <>{children}</>;
}
