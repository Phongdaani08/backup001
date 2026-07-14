'use client';

import { useEffect, useRef } from 'react';

const ACTIVITY_EVENTS = ['mousemove', 'keydown', 'pointerdown', 'scroll'] as const;

interface UseIdleTimeoutOptions {
  /** Idle duration in milliseconds before `onIdle` fires. */
  idleMs: number;
  /** Called once the user has been idle for `idleMs`. */
  onIdle: () => void;
  /** When false, the timer is disabled entirely. */
  enabled?: boolean;
}

/**
 * Fires `onIdle` after the user has been inactive for `idleMs`.
 * Pure browser-timer logic, kept out of the presentational components.
 */
export function useIdleTimeout({
  idleMs,
  onIdle,
  enabled = true,
}: UseIdleTimeoutOptions) {
  const onIdleRef = useRef(onIdle);

  useEffect(() => {
    onIdleRef.current = onIdle;
  }, [onIdle]);

  useEffect(() => {
    if (!enabled) return;

    let timer: ReturnType<typeof setTimeout>;

    const reset = () => {
      clearTimeout(timer);
      timer = setTimeout(() => onIdleRef.current(), idleMs);
    };

    for (const event of ACTIVITY_EVENTS) {
      window.addEventListener(event, reset, { passive: true });
    }
    reset();

    return () => {
      clearTimeout(timer);
      for (const event of ACTIVITY_EVENTS) {
        window.removeEventListener(event, reset);
      }
    };
  }, [idleMs, enabled]);
}
