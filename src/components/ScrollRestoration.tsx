import { useEffect, useRef } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';

const scrollPositions = new Map<string, number>();

export default function ScrollRestoration() {
  const location = useLocation();
  const navigationType = useNavigationType();
  const prevKeyRef = useRef<string>(location.key);
  const prevPathnameRef = useRef<string>(location.pathname);

  useEffect(() => {
    const saveScroll = () => {
      scrollPositions.set(location.key, window.scrollY);
    };

    window.addEventListener('scroll', saveScroll, { passive: true });
    return () => {
      scrollPositions.set(location.key, window.scrollY);
      window.removeEventListener('scroll', saveScroll);
    };
  }, [location.key]);

  useEffect(() => {
    const pathnameChanged = prevPathnameRef.current !== location.pathname;
    prevKeyRef.current = location.key;
    prevPathnameRef.current = location.pathname;

    if (location.hash) {
      const targetId = location.hash.slice(1);
      const targetEl = document.getElementById(targetId);
      if (targetEl) {
        targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
    }

    if (!pathnameChanged && navigationType !== 'POP') {
      return;
    }

    if (navigationType === 'POP') {
      const savedY = scrollPositions.get(location.key);
      if (typeof savedY === 'number') {
        requestAnimationFrame(() => {
          window.scrollTo({ top: savedY, left: 0, behavior: 'auto' });
        });
        return;
      }
    }

    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, [location.key, location.pathname, location.hash, navigationType]);

  return null;
}
