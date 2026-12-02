'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { MapPinned } from 'lucide-react';
import { OfflineBanner } from '@/components/layout/OfflineBanner';
import {
  LocationPanel,
  type LocationPanelHistoryState,
  type LocationPanelMode,
} from '@/components/monitoring/LocationPanel';
import { MonitoringSummary } from '@/components/monitoring/MonitoringSummary';
import { CreateLocationDialog } from '@/components/monitoring/CreateLocationDialog';
import { copy } from '@/lib/copy/id';
import { routes } from '@/config/routes';
import { getLocationInspectionPage, getLocationMap } from '@/services/location-monitoring';
import type { LocationMapPointDto } from '@/types/monitoring';

const HISTORY_PAGE_SIZE = 10;

const LeafletMap = dynamic(
  () => import('@/components/monitoring/LeafletMap').then((module) => module.LeafletMap),
  { ssr: false },
);

function isUnauthorizedError(error: unknown): boolean {
  return error instanceof Error && error.message === 'UNAUTHORIZED';
}

function MapSkeleton() {
  return (
    <div
      className="flex h-[62vh] min-h-[26rem] max-h-[48rem] items-center justify-center rounded-card bg-brand-100"
      aria-label={copy.monitoring.mapLoading}
      aria-busy="true"
    >
      <div className="flex items-center gap-3 rounded-item bg-white/90 px-5 py-4 text-sm font-semibold text-ink shadow-1">
        <MapPinned className="h-5 w-5 animate-pulse text-brand-700" aria-hidden="true" />
        {copy.monitoring.mapLoading}
      </div>
    </div>
  );
}

function SummarySkeleton() {
  return (
    <div className="grid grid-cols-2 gap-3 xl:grid-cols-4" aria-hidden="true">
      {[0, 1, 2, 3].map((item) => (
        <div key={item} className="glass-1 flex min-h-[5.5rem] animate-pulse items-center gap-3 rounded-item p-4">
          <span className="h-10 w-10 rounded-pill bg-brand-100" />
          <span className="space-y-2">
            <span className="block h-3 w-20 rounded-pill bg-brand-100" />
            <span className="block h-5 w-10 rounded-pill bg-brand-100" />
          </span>
        </div>
      ))}
    </div>
  );
}

function MapError({ unauthorized, onRetry }: { unauthorized: boolean; onRetry: () => void }) {
  return (
    <section
      className="glass-1 flex min-h-[26rem] flex-col items-center justify-center rounded-card p-6 text-center"
      role="alert"
    >
      <span className="flex h-14 w-14 items-center justify-center rounded-pill bg-status-danger-soft text-status-danger-ink">
        <MapPinned className="h-7 w-7" aria-hidden="true" />
      </span>
      <h2 className="mt-4 max-w-md text-title font-bold text-ink">
        {unauthorized ? copy.monitoring.signInAgain : copy.monitoring.mapError}
      </h2>
      {!unauthorized ? <p className="mt-2 text-sm text-ink-muted">{copy.monitoring.networkHint}</p> : null}
      <div className="mt-5 flex flex-wrap justify-center gap-3">
        {unauthorized ? (
          <Link href={routes.login} className="btn-secondary min-h-touch px-5 text-sm">
            {copy.auth.loginAction}
          </Link>
        ) : null}
        <button type="button" onClick={onRetry} className="btn-primary min-h-touch px-5 text-sm">
          {copy.monitoring.retryMap}
        </button>
      </div>
    </section>
  );
}

export function MonitoringView() {
  const [points, setPoints] = useState<LocationMapPointDto[] | null>(null);
  const [mapLoading, setMapLoading] = useState(true);
  const [mapError, setMapError] = useState(false);
  const [mapUnauthorized, setMapUnauthorized] = useState(false);
  const [mapRetry, setMapRetry] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [panelMode, setPanelMode] = useState<LocationPanelMode>('detail');
  const [historyOffset, setHistoryOffset] = useState(0);
  const [historyRetry, setHistoryRetry] = useState(0);
  const [historyState, setHistoryState] = useState<LocationPanelHistoryState>({ status: 'idle' });
  const [createLocationOpen, setCreateLocationOpen] = useState(false);
  const [locationCreated, setLocationCreated] = useState(false);
  const createLocationTriggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    setMapLoading(true);
    setMapError(false);
    setMapUnauthorized(false);

    getLocationMap(controller.signal)
      .then((result) => {
        if (!active) return;
        setPoints(result);
        setSelectedId((current) =>
          current && result.some((point) => point.id === current) ? current : (result[0]?.id ?? null),
        );
        setMapLoading(false);
      })
      .catch((error: unknown) => {
        if (!active || controller.signal.aborted) return;
        setMapError(true);
        setMapUnauthorized(isUnauthorizedError(error));
        setMapLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [mapRetry]);

  const selectedPoint = points?.find((point) => point.id === selectedId) ?? null;

  useEffect(() => {
    if (selectedId && points && !points.some((point) => point.id === selectedId)) {
      setPanelMode('detail');
      setHistoryState({ status: 'idle' });
      setHistoryOffset(0);
    }
  }, [points, selectedId]);

  useEffect(() => {
    if (panelMode !== 'history' || !selectedPoint) return;

    const controller = new AbortController();
    let active = true;
    setHistoryState({ status: 'loading' });
    getLocationInspectionPage(selectedPoint.id, HISTORY_PAGE_SIZE, historyOffset, controller.signal)
      .then((page) => {
        if (active) setHistoryState({ status: 'ready', page });
      })
      .catch((error: unknown) => {
        if (!active || controller.signal.aborted) return;
        setHistoryState({ status: 'error', unauthorized: isUnauthorizedError(error) });
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [historyOffset, historyRetry, panelMode, selectedPoint]);

  const handleSelect = useCallback((point: LocationMapPointDto) => {
    setSelectedId(point.id);
    setPanelMode('detail');
    setHistoryOffset(0);
    setHistoryState({ status: 'idle' });
  }, []);

  const openHistory = useCallback(() => {
    setHistoryOffset(0);
    setPanelMode('history');
  }, []);

  const retryHistory = useCallback(() => {
    setHistoryRetry((value) => value + 1);
  }, []);

  const showMapWorkspace = points !== null;

  return (
    <main id="konten-utama" className="w-full max-w-shell space-y-5 overflow-x-hidden pb-8 pt-4 md:pb-6 lg:pt-5">
      <OfflineBanner />
      <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-2">
          <h1 className="text-xl font-bold text-ink sm:text-2xl">{copy.monitoring.title}</h1>
          <p className="max-w-2xl text-sm leading-6 text-ink-muted sm:text-base">{copy.monitoring.subtitle}</p>
        </div>
        <button
          ref={createLocationTriggerRef}
          type="button"
          onClick={() => {
            setLocationCreated(false);
            setCreateLocationOpen(true);
          }}
          className="btn-primary min-h-touch w-full shrink-0 px-4 text-sm sm:w-auto"
        >
          <MapPinned className="h-5 w-5" aria-hidden="true" />
          {copy.monitoring.createLocation}
        </button>
      </header>

      {locationCreated ? (
        <p className="rounded-item border border-status-healthy-line bg-status-healthy-soft px-4 py-3 text-sm text-status-healthy-ink" role="status">
          {copy.monitoring.locationCreatedHint}{' '}
          <Link href={routes.periksa} className="font-bold underline underline-offset-2">
            {copy.actions.primary}
          </Link>
        </p>
      ) : null}

      {points !== null ? <MonitoringSummary points={points} /> : <SummarySkeleton />}

      {mapError && !showMapWorkspace ? (
        <MapError unauthorized={mapUnauthorized} onRetry={() => setMapRetry((value) => value + 1)} />
      ) : showMapWorkspace ? (
        <div className="space-y-3">
          {mapError ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-item border border-status-danger-line bg-status-danger-soft px-4 py-3 text-sm text-status-danger-ink" role="alert">
              <span>{mapUnauthorized ? copy.monitoring.signInAgain : copy.monitoring.mapError}</span>
              <button
                type="button"
                onClick={() => setMapRetry((value) => value + 1)}
                className="min-h-touch rounded-item px-3 font-bold underline underline-offset-2"
              >
                {copy.monitoring.retryMap}
              </button>
            </div>
          ) : mapLoading ? (
            <p className="text-xs text-ink-muted" role="status">{copy.monitoring.mapLoading}</p>
          ) : null}
          <div className="grid min-w-0 grid-cols-1 items-stretch gap-4 lg:grid-cols-[minmax(0,1.8fr)_minmax(20rem,0.9fr)]">
            <section className="h-[62vh] min-h-[26rem] max-h-[48rem] min-w-0" aria-label={copy.monitoring.mapLabel}>
              <LeafletMap points={points} selectedId={selectedId} onSelect={handleSelect} />
            </section>
            <LocationPanel
              point={selectedPoint}
              hasLocations={points.length > 0}
              mode={panelMode}
              historyState={historyState}
              onShowHistory={openHistory}
              onBackToDetail={() => setPanelMode('detail')}
              onRetryHistory={retryHistory}
              onPageChange={setHistoryOffset}
            />
          </div>
        </div>
      ) : mapLoading ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.8fr)_minmax(20rem,0.9fr)]">
          <MapSkeleton />
          <div className="glass-1 min-h-[26rem] animate-pulse rounded-card p-5" aria-hidden="true">
            <div className="h-5 w-36 rounded-pill bg-brand-100" />
            <div className="mt-6 h-24 rounded-item bg-brand-100" />
            <div className="mt-4 h-24 rounded-item bg-brand-100" />
            <div className="mt-6 h-control rounded-item bg-brand-100" />
          </div>
        </div>
      ) : null}
      <CreateLocationDialog
        open={createLocationOpen}
        returnFocusRef={createLocationTriggerRef}
        onClose={() => setCreateLocationOpen(false)}
        onCreated={() => {
          setLocationCreated(true);
          setMapRetry((value) => value + 1);
        }}
      />
    </main>
  );
}
