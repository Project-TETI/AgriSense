'use client';

import { useCallback, useEffect, useState } from 'react';
import { isMockMode } from '@/lib/mock-mode';
import { mockDashboardSummary, mockRecentInspections } from '@/mocks/dashboard';
import { getDashboardSummary, getRecentInspections } from '@/services/dashboard-client';
import type { DashboardInspection, DashboardSummary } from '@/types/inspection';

export const RECENT_INSPECTION_LIMIT = 3;

export type DashboardLoadState = 'loading' | 'ready' | 'unauthorized' | 'error';

export interface DashboardResource<T> {
  state: DashboardLoadState;
  data: T | null;
  retry: () => void;
}

/**
 * Satu alur muat untuk panel beranda: mode contoh memakai data mock turunan,
 * mode sungguhan mengambil dari backend tanpa angka contoh.
 */
function useDashboardResource<T>(
  fetcher: (signal: AbortSignal) => Promise<T>,
  buildMock: (today: Date) => T,
): DashboardResource<T> {
  const [data, setData] = useState<T | null>(null);
  const [state, setState] = useState<DashboardLoadState>('loading');
  const [retryKey, setRetryKey] = useState(0);
  const retry = useCallback(() => setRetryKey((key) => key + 1), []);

  useEffect(() => {
    if (isMockMode(false)) {
      setData(buildMock(new Date()));
      setState('ready');
      return;
    }

    const controller = new AbortController();
    let active = true;
    setState('loading');

    fetcher(controller.signal)
      .then((value) => {
        if (!active) return;
        setData(value);
        setState('ready');
      })
      .catch((error: unknown) => {
        if (!active || controller.signal.aborted) return;
        setState(error instanceof Error && error.message === 'UNAUTHORIZED' ? 'unauthorized' : 'error');
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [buildMock, fetcher, retryKey]);

  return { state, data, retry };
}

function loadRecentInspections(signal: AbortSignal): Promise<DashboardInspection[]> {
  return getRecentInspections(RECENT_INSPECTION_LIMIT, signal);
}

function buildMockRecentInspections(today: Date): DashboardInspection[] {
  return mockRecentInspections(today, RECENT_INSPECTION_LIMIT);
}

export function useDashboardSummary(): DashboardResource<DashboardSummary> {
  return useDashboardResource(getDashboardSummary, mockDashboardSummary);
}

export function useRecentInspections(): DashboardResource<DashboardInspection[]> {
  return useDashboardResource(loadRecentInspections, buildMockRecentInspections);
}
