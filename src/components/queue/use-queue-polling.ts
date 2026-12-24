"use client";

import { useCallback, useEffect, useRef, useState } from "react";

interface UseQueuePollingOptions {
  intervalMs?: number;
  key?: string;
  enabled?: boolean;
}

export interface QueuePollingResult<T> {
  data: T | null;
  error: string | null;
  loading: boolean;
  refreshing: boolean;
  lastFetchedAt: Date | null;
  refresh: () => Promise<void>;
  replaceData: (next: T) => void;
}

/**
 * Visibility-aware polling hook. Requests never overlap, in-flight requests
 * are aborted on unmount/date change, and polling pauses while the tab is
 * hidden. When the tab becomes visible again it refreshes immediately.
 */
export function useQueuePolling<T>(
  fetcher: (signal: AbortSignal) => Promise<T>,
  options: UseQueuePollingOptions = {},
): QueuePollingResult<T> {
  const { intervalMs = 5000, key = "default", enabled = true } = options;
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastFetchedAt, setLastFetchedAt] = useState<Date | null>(null);

  const fetcherRef = useRef(fetcher);
  const requestSequence = useRef(0);
  const controllerRef = useRef<AbortController | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    fetcherRef.current = fetcher;
  }, [fetcher]);

  const fetchNow = useCallback(
    async (background: boolean, reset: boolean) => {
      if (background && controllerRef.current) {
        return;
      }

      controllerRef.current?.abort();
      const controller = new AbortController();
      controllerRef.current = controller;
      const sequence = ++requestSequence.current;

      if (reset) {
        setData(null);
        setLastFetchedAt(null);
      }

      if (background) {
        setRefreshing(true);
      } else {
        setLoading(true);
        setError(null);
      }

      try {
        const result = await fetcherRef.current(controller.signal);
        if (!mountedRef.current || sequence !== requestSequence.current) {
          return;
        }
        setData(result);
        setError(null);
        setLastFetchedAt(new Date());
      } catch (caught) {
        if (
          controller.signal.aborted ||
          (caught instanceof DOMException && caught.name === "AbortError")
        ) {
          return;
        }
        if (!mountedRef.current || sequence !== requestSequence.current) {
          return;
        }
        setError(
          caught instanceof Error
            ? caught.message
            : "Unable to load queue information.",
        );
      } finally {
        if (controllerRef.current === controller) {
          controllerRef.current = null;
        }
        if (mountedRef.current && sequence === requestSequence.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [],
  );

  useEffect(() => {
    mountedRef.current = true;

    if (!enabled) {
      return () => {
        mountedRef.current = false;
        controllerRef.current?.abort();
      };
    }

    const initialTimer = window.setTimeout(() => {
      void fetchNow(false, true);
    }, 0);

    const poll = () => {
      if (document.visibilityState === "visible") {
        void fetchNow(true, false);
      }
    };
    const timer = window.setInterval(poll, intervalMs);
    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        void fetchNow(true, false);
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      mountedRef.current = false;
      controllerRef.current?.abort();
      controllerRef.current = null;
      window.clearTimeout(initialTimer);
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [enabled, fetchNow, key, intervalMs]);

  const refresh = useCallback(() => fetchNow(false, false), [fetchNow]);

  return {
    data,
    error,
    loading,
    refreshing,
    lastFetchedAt,
    refresh,
    replaceData: setData,
  };
}
