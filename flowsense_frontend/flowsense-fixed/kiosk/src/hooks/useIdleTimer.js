// kiosk/src/hooks/useIdleTimer.js
// Fires onIdle() after `timeout` ms of no user interaction.
// Listens to pointer, touch, and keyboard events.
// Returns reset() so components can manually restart the timer.

import { useEffect, useRef, useCallback } from 'react';

const EVENTS = ['pointermove', 'pointerdown', 'touchstart', 'keydown'];

/**
 * @param {{ timeout: number, onIdle: () => void, enabled?: boolean }} opts
 * @returns {() => void} reset function
 */
export function useIdleTimer({ timeout, onIdle, enabled = true }) {
  const timerRef  = useRef(null);
  const onIdleRef = useRef(onIdle);

  // Keep the latest callback without re-running the effect
  useEffect(() => { onIdleRef.current = onIdle; }, [onIdle]);

  const reset = useCallback(() => {
    if (!enabled) return;
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => onIdleRef.current?.(), timeout);
  }, [timeout, enabled]);

  useEffect(() => {
    if (!enabled) { clearTimeout(timerRef.current); return; }
    EVENTS.forEach((e) => window.addEventListener(e, reset, { passive: true }));
    reset();
    return () => {
      clearTimeout(timerRef.current);
      EVENTS.forEach((e) => window.removeEventListener(e, reset));
    };
  }, [reset, enabled]);

  return reset;
}
