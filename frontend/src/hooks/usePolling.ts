'use client';

import { useEffect, useRef, useCallback } from 'react';

interface UsePollingOptions {
  interval?: number; // ms
  maxDuration?: number; // ms, stop after this time
  enabled?: boolean;
  onStop?: () => void;
}

/**
 * Poll a fetch function at a given interval.
 * Stops when the fetch returns truthy (done=true) or maxDuration is reached.
 */
export function usePolling(
  fetchFn: () => Promise<boolean>, // return true to stop polling
  { interval = 5000, maxDuration = 10 * 60 * 1000, enabled = true, onStop }: UsePollingOptions = {}
) {
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const stopTimerRef = useRef<NodeJS.Timeout | null>(null);
  const enabledRef = useRef(enabled);

  enabledRef.current = enabled;

  const stop = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    if (stopTimerRef.current) clearTimeout(stopTimerRef.current);
    onStop?.();
  }, [onStop]);

  useEffect(() => {
    if (!enabled) return;

    const poll = async () => {
      if (!enabledRef.current) return;
      try {
        const done = await fetchFn();
        if (done) stop();
      } catch {
        // ignore transient errors
      }
    };

    timerRef.current = setInterval(poll, interval);

    // Auto-stop after maxDuration
    stopTimerRef.current = setTimeout(stop, maxDuration);

    return stop;
  }, [enabled, interval, maxDuration, fetchFn, stop]);
}
