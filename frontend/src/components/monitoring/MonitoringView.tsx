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
import { MonitoringSummary, MonitoringSummaryFigures } from '@/components/monitoring/MonitoringSummary';
import { CreateLocationDialog } from '@/components/monitoring/CreateLocationDialog';
import { Skeleton, SkeletonRegion } from '@/components/ui/Skeleton';
import { copy } from '@/lib/copy/id';
import { routes } from '@/config/routes';
import { PageBackNav } from '@/components/ui/PageBackNav';
import { PageTitle } from '@/components/ui/PageTitle';
import { useMonitoringLocations } from '@/hooks/useMonitoringLocations';
import { getLocationInspectionPage } from '@/services/location-monitoring';
import type { MonitoringLocationDto } from '@/types/monitoring';

const HISTORY_PAGE_SIZE = 10;
const MAP_FRAME_CLASS = 'h-[62vh] min-h-[26rem] max-h-[48rem] min-w-0';
const WORKSPACE_CLASS =
  'grid min-w-0 grid-cols-1 items-stretch gap-4 lg:grid-cols-[minmax(0,1.8fr)_minmax(20rem,0.9fr)]';

const LeafletMap = dynamic(
  () => import('@/components/monitoring/LeafletMap').then((module) => module.LeafletMap),
  { ssr: false },
);

function isUnauthorizedError(error: unknown): boolean {
  return error instanceof Error && error.message === 'UNAUTHORIZED';
}

function MonitoringSkeleton() {
  return (
    <SkeletonRegion className="space-y-5">
      <MonitoringSummaryFigures />
      <div className={WORKSPACE_CLASS}>
        <div className={`${MAP_FRAME_CLASS} relative overflow-hidden rounded-card bg-brand-100`}>
          <div className="absolute left-3 top-3 rounded-item border border-line bg-white/95 p-3 shadow-1">
            <p className="mb-2 text-xs font-bold text-ink">{copy.monitoring.legendTitle}</p>
            <Skeleton className="h-3 w-28 rounded-pill" />
            <Skeleton className="mt-2 h-3 w-24 rounded-pill" />
            <Skeleton className="mt-2 h-3 w-28 rounded-pill" />
          </div>
        </div>
        <aside className="glass-1 min-w-0 rounded-card p-4 sm:p-5">
          <h2 className="mb-4 flex min-h-10 items-center text-title font-bold text-ink">
            {copy.monitoring.detailTitle}
          </h2>
          <Skeleton className="h-6 w-3/5 rounded-pill" />
          <Skeleton className="mt-5 h-4 w-24 rounded-pill" />
          <Skeleton className="mt-2 h-5 w-2/5 rounded-pill" />
          <Skeleton className="mt-5 h-4 w-28 rounded-pill" />
          <Skeleton className="mt-2 h-9 w-32 rounded-pill" />
          <Skeleton className="mt-6 h-control w-full rounded-item" />
        </aside>
      </div>
    </SkeletonRegion>
  );
}

function MonitoringError({ unauthorized, onRetry }: { unauthorized: boolean; onRetry: () => void }) {
  return (
    <section className="glass-1 flex min-h-[26rem] flex-col items-center justify-center rounded-card p-6 text-center" role="alert">
      <span className="flex h-14 w-14 items-center justify-center rounded-pill bg-status-danger-soft text-status-danger-ink">
        <MapPinned className="h-7 w-7" aria-hidden="true" />
      </span>
      <h2 className="mt-4 max-w-md text-title font-bold text-ink">
        {unauthorized ? copy.monitoring.signInAgain : copy.monitoring.mapError}
      </h2>
      {unauthorized ? null : <p className="mt-2 text-sm text-ink-muted">{copy.monitoring.networkHint}</p>}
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
  const {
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
  } = useMonitoringLocations();
  const [panelMode, setPanelMode] = useState<LocationPanelMode>('detail');
  const [historyOffset, setHistoryOffset] = useState(0);
  const [historyRetry, setHistoryRetry] = useState(0);
  const [historyState, setHistoryState] = useState<LocationPanelHistoryState>({ status: 'idle' });
  const [createLocationOpen, setCreateLocationOpen] = useState(false);
  const [locationCreated, setLocationCreated] = useState(false);
  const createLocationTriggerRef = useRef<HTMLButtonElement>(null);

  const historyLocationId = panelMode === 'history' ? selectedId : null;

  useEffect(() => {
    if (historyLocationId === null) return;

    const controller = new AbortController();
    let active = true;
    setHistoryState({ status: 'loading' });
    getLocationInspectionPage(historyLocationId, HISTORY_PAGE_SIZE, historyOffset, controller.signal)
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
  }, [historyLocationId, historyOffset, historyRetry]);

  const handleSelect = useCallback(
    (locationId: string) => {
      select(locationId);
      setPanelMode('detail');
      setHistoryOffset(0);
      setHistoryState({ status: 'idle' });
    },
    [select],
  );

  const openHistory = useCallback(() => {
    setHistoryOffset(0);
    setPanelMode('history');
  }, []);

  const inspectedCount = counts.total - counts.unavailable;

  return (
    <main id="konten-utama" className="w-full max-w-shell space-y-5 overflow-x-hidden pb-8 pt-4 md:pb-6 lg:pt-5">
      <OfflineBanner />
      <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <PageBackNav
            fallbackHref={routes.home}
            parentLabel={copy.nav.home}
            currentLabel={copy.monitoring.title}
          />
          <PageTitle>{copy.monitoring.title}</PageTitle>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-ink-muted sm:text-base">
            {copy.monitoring.subtitle}
          </p>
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
        <p
          className="rounded-item border border-status-healthy-line bg-status-healthy-soft px-4 py-3 text-sm text-status-healthy-ink"
          role="status"
        >
          {copy.monitoring.locationCreatedHint}
        </p>
      ) : null}

      {status === 'loading' ? (
        <MonitoringSkeleton />
      ) : status === 'error' ? (
        <MonitoringError unauthorized={unauthorized} onRetry={retry} />
      ) : (
        <>
          <MonitoringSummary counts={counts} />
          <div className={WORKSPACE_CLASS}>
            <section className={MAP_FRAME_CLASS} aria-label={copy.monitoring.mapLabel}>
              <LeafletMap locations={locations} selectedId={selectedId} focus={focus} onSelect={handleSelect} />
            </section>
            <LocationPanel
              location={selectedLocation}
              locationCount={counts.total}
              inspectedCount={inspectedCount}
              mode={panelMode}
              historyState={historyState}
              onShowHistory={openHistory}
              onBackToDetail={() => setPanelMode('detail')}
              onRetryHistory={() => setHistoryRetry((value) => value + 1)}
              onPageChange={setHistoryOffset}
            />
          </div>
        </>
      )}

      <CreateLocationDialog
        open={createLocationOpen}
        returnFocusRef={createLocationTriggerRef}
        onClose={() => setCreateLocationOpen(false)}
        onCreated={(location: MonitoringLocationDto) => {
          setLocationCreated(true);
          setPanelMode('detail');
          setHistoryOffset(0);
          setHistoryState({ status: 'idle' });
          onLocationCreated(location);
        }}
      />
    </main>
  );
}
