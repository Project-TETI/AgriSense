'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { countMonitoringLocations, toMonitoringLocations } from '@/lib/monitoring';
import { getLocationMap, listLocations } from '@/services/location-monitoring';
import type { MonitoringCounts, MonitoringLocation, MonitoringLocationDto } from '@/types/monitoring';

export type MonitoringStatus = 'loading' | 'error' | 'ready';

/** Permintaan menggerakkan peta; nonce dipakai agar gerakan terulang ke lokasi yang sama. */
export interface MonitoringFocus {
  id: string;
  nonce: number;
}

export interface MonitoringLocationsState {
  status: MonitoringStatus;
  unauthorized: boolean;
  locations: MonitoringLocation[];
  counts: MonitoringCounts;
  selectedId: string | null;
  selectedLocation: MonitoringLocation | null;
  focus: MonitoringFocus | null;
  select: (locationId: string) => void;
  retry: () => void;
  onLocationCreated: (location: MonitoringLocationDto) => void;
}

const EMPTY_COUNTS: MonitoringCounts = { total: 0, healthy: 0, sick: 0, uncertain: 0, unavailable: 0 };

function isUnauthorizedError(error: unknown): boolean {
  return error instanceof Error && error.message === 'UNAUTHORIZED';
}

/**
 * Sumber data peta monitoring: daftar lokasi digabung dengan kondisi pemeriksaan terakhir.
 * Diambil ulang setiap kali dipasang, jadi hasil pemeriksaan baru langsung terlihat.
 */
export function useMonitoringLocations(): MonitoringLocationsState {
  const [locations, setLocations] = useState<MonitoringLocation[]>([]);
  const [counts, setCounts] = useState<MonitoringCounts>(EMPTY_COUNTS);
  const [status, setStatus] = useState<MonitoringStatus>('loading');
  const [unauthorized, setUnauthorized] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [focus, setFocus] = useState<MonitoringFocus | null>(null);
  const pendingFocusRef = useRef<string | null>(null);
  const focusNonceRef = useRef(0);
  const loadedOnceRef = useRef(false);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    if (!loadedOnceRef.current) setStatus('loading');
    setUnauthorized(false);

    Promise.all([listLocations(controller.signal), getLocationMap(controller.signal)])
      .then(([locationDtos, points]) => {
        if (!active) return;
        const merged = toMonitoringLocations(locationDtos, points);
        loadedOnceRef.current = true;
        setLocations(merged);
        setCounts(countMonitoringLocations(merged));
        setStatus('ready');

        const pending = pendingFocusRef.current;
        pendingFocusRef.current = null;
        if (pending !== null && merged.some((location) => location.id === pending)) {
          focusNonceRef.current += 1;
          setSelectedId(pending);
          setFocus({ id: pending, nonce: focusNonceRef.current });
          return;
        }
        setSelectedId((current) =>
          current !== null && merged.some((location) => location.id === current) ? current : null,
        );
      })
      .catch((error: unknown) => {
        if (!active || controller.signal.aborted) return;
        pendingFocusRef.current = null;
        setStatus('error');
        setUnauthorized(isUnauthorizedError(error));
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [reloadKey]);

  const select = useCallback((locationId: string) => {
    setSelectedId(locationId);
  }, []);

  const retry = useCallback(() => {
    setReloadKey((value) => value + 1);
  }, []);

  const onLocationCreated = useCallback((location: MonitoringLocationDto) => {
    pendingFocusRef.current = location.id;
    setReloadKey((value) => value + 1);
  }, []);

  const selectedLocation = locations.find((location) => location.id === selectedId) ?? null;

  return {
    status,
    unauthorized,
    locations,
    counts,
    selectedId,
    selectedLocation,
    focus,
    select,
    retry,
    onLocationCreated,
  };
}
