'use client';

import { useEffect, useState } from 'react';
import { ClipboardList } from 'lucide-react';
import { copy } from '@/lib/copy/id';
import { routes } from '@/config/routes';
import { Panel } from '@/components/ui/Panel';
import { PanelLink } from '@/components/ui/PanelLink';
import { InspectionRow } from '@/components/dashboard/InspectionRow';
import { EmptyState } from '@/components/dashboard/EmptyState';
import { ErrorState } from '@/components/dashboard/ErrorState';
import { Skeleton, SkeletonRegion } from '@/components/ui/Skeleton';
import { getRecentInspections } from '@/services/dashboard-client';
import type { DashboardInspection } from '@/types/inspection';

const RECENT_LIMIT = 3;
const SKELETON_ROWS = [0, 1, 2];

type LoadState = 'loading' | 'ready' | 'unauthorized' | 'error';

function RecentInspectionsSkeleton() {
  return (
    <SkeletonRegion>
      <ul className="flex flex-col gap-3">
        {SKELETON_ROWS.map((row) => (
          <li key={row} className="glass-2 inspection-grid rounded-card p-3">
            <Skeleton className="inspection-photo h-14 w-14 rounded-card" />
            <div className="inspection-text min-w-0 space-y-2">
              <Skeleton className="h-5 w-2/3 rounded-pill" />
              <Skeleton className="h-4 w-3/4 rounded-pill" />
              <Skeleton className="h-4 w-1/2 rounded-pill" />
            </div>
            <div className="inspection-meta">
              <Skeleton className="h-7 w-24 rounded-pill" />
              <Skeleton className="h-10 w-32 rounded-card" />
            </div>
          </li>
        ))}
      </ul>
    </SkeletonRegion>
  );
}

export function RecentInspections() {
  const [inspections, setInspections] = useState<DashboardInspection[]>([]);
  const [state, setState] = useState<LoadState>('loading');
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    setState('loading');

    getRecentInspections(RECENT_LIMIT, controller.signal)
      .then((data) => {
        if (!active) return;
        setInspections(data);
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
  }, [retryKey]);

  return (
    <Panel
      title={copy.history.heading}
      titleId="recent-inspections-title"
      action={<PanelLink href="/riwayat" label={copy.actions.seeAllHistory} />}
    >
      {state === 'loading' ? (
        <RecentInspectionsSkeleton />
      ) : state === 'unauthorized' ? (
        <ErrorState
          variant="info"
          icon={ClipboardList}
          title={copy.dashboard.unauthorized.history.title}
          body={copy.dashboard.unauthorized.history.body}
          action={{
            href: routes.login,
            label: copy.dashboard.unauthorized.history.action,
          }}
        />
      ) : state === 'error' ? (
        <ErrorState onRetry={() => setRetryKey((key) => key + 1)} />
      ) : inspections.length === 0 ? (
        <EmptyState />
      ) : (
        <ul className="flex flex-col gap-3">
          {inspections.map((inspection) => (
            <InspectionRow key={inspection.id} inspection={inspection} />
          ))}
        </ul>
      )}
    </Panel>
  );
}
