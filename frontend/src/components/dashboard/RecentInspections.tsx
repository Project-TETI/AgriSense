'use client';

import { ClipboardList } from 'lucide-react';
import { copy } from '@/lib/copy/id';
import { routes } from '@/config/routes';
import { Panel } from '@/components/ui/Panel';
import { PanelLink } from '@/components/ui/PanelLink';
import { InspectionRow } from '@/components/dashboard/InspectionRow';
import { EmptyState } from '@/components/dashboard/EmptyState';
import { ErrorState } from '@/components/dashboard/ErrorState';
import { Skeleton, SkeletonRegion } from '@/components/ui/Skeleton';
import { RECENT_INSPECTION_LIMIT, useRecentInspections } from '@/hooks/useDashboardData';

const SKELETON_ROWS = Array.from({ length: RECENT_INSPECTION_LIMIT }, (_, row) => row);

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
  const { state, data, retry } = useRecentInspections();
  const inspections = data ?? [];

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
        <ErrorState onRetry={retry} />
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
