'use client';

import { useCallback, useEffect, useState } from 'react';
import { healthApi } from '../api/health.api';
import type { HealthStatus } from '../types/health.types';

interface UseHealthStatusResult {
  data: HealthStatus | null;
  error: string | null;
  isLoading: boolean;
  refresh: () => Promise<void>;
}

export function useHealthStatus(): UseHealthStatusResult {
  const [data, setData] = useState<HealthStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchHealth = useCallback(async (signal?: AbortSignal) => {
    setIsLoading(true);
    setError(null);
    try {
      const status = await healthApi.getStatus(signal);
      setData(status);
    } catch (err) {
      if (signal?.aborted) return;
      setData(null);
      setError(err instanceof Error ? err.message : 'Unable to reach backend API');
    } finally {
      if (!signal?.aborted) {
        setIsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void fetchHealth(controller.signal);
    return () => controller.abort();
  }, [fetchHealth]);

  const refresh = useCallback(async () => {
    await fetchHealth();
  }, [fetchHealth]);

  return { data, error, isLoading, refresh };
}
