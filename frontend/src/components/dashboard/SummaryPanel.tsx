'use client';

import { useEffect, useState } from 'react';
import { Search, ShieldCheck, AlertTriangle, UserRound, type LucideIcon } from 'lucide-react';
import { copy, fillCopy } from '@/lib/copy/id';
import { routes } from '@/config/routes';
import { formatNumber, formatPercent } from '@/lib/format';
import { getDashboardSummary } from '@/services/dashboard-client';
import { ErrorState } from '@/components/dashboard/ErrorState';
import { Skeleton, SkeletonRegion } from '@/components/ui/Skeleton';
import type { DashboardSummary } from '@/types/inspection';

interface SummaryFigure {
  id: string;
  label: string;
  icon: LucideIcon;
  iconClass: string;
}

interface SummaryFigureValue extends SummaryFigure {
  value: number;
}

const FIGURE_LABELS: SummaryFigure[] = [
  { id: 'total', label: copy.stats.total, icon: Search, iconClass: 'text-brand-700' },
  { id: 'healthy', label: copy.stats.healthy, icon: ShieldCheck, iconClass: 'text-status-healthy' },
  { id: 'needs', label: copy.stats.needsAction, icon: AlertTriangle, iconClass: 'text-status-danger' },
];

type LoadState = 'loading' | 'ready' | 'unauthorized' | 'error';

function figuresFrom(summary: DashboardSummary): SummaryFigureValue[] {
  return [
    { ...FIGURE_LABELS[0], value: summary.totalInspections },
    { ...FIGURE_LABELS[1], value: summary.healthyCount },
    { ...FIGURE_LABELS[2], value: summary.needsActionCount },
  ];
}

interface SummaryContentProps {
  summary: DashboardSummary;
}

function SummaryContent({ summary }: SummaryContentProps) {
  const known = summary.healthyCount + summary.needsActionCount;
  const healthyRatio = known > 0 ? summary.healthyCount / known : 0;
  const healthyPercent = Math.round(healthyRatio * 100);

  return (
    <>
      <ul className="summary-figures flex-1 items-center">
        {figuresFrom(summary).map((figure) => {
          const Icon = figure.icon;
          return (
            <li key={figure.id} className="summary-figure flex flex-col items-center gap-1 px-2 py-2 text-center">
              <Icon className={`h-4 w-4 ${figure.iconClass}`} aria-hidden="true" />
              <span className="text-xl font-bold leading-tight text-ink tabular-nums">
                {formatNumber(figure.value)}
              </span>
              <span className="text-sm text-ink-muted">{figure.label}</span>
            </li>
          );
        })}
      </ul>

      <div>
        <div
          className={`flex h-2.5 w-full overflow-hidden rounded-pill ${
            summary.totalInspections === 0 ? 'bg-gray-200' : 'bg-brand-200'
          }`}
          role="progressbar"
          aria-label={copy.stats.healthy}
          aria-valuenow={healthyPercent}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          {summary.totalInspections > 0 ? (
            <>
              <div className="h-full bg-status-healthy" style={{ width: `${healthyPercent}%` }} />
              <div className="h-full flex-1 bg-status-danger" />
            </>
          ) : null}
        </div>
        <p className="mt-2 text-sm text-ink-muted">
          {fillCopy(copy.stats.healthyShare, { percent: formatPercent(healthyRatio) })}
        </p>
      </div>
    </>
  );
}

function SummarySkeleton() {
  return (
    <SkeletonRegion className="flex flex-1 flex-col gap-4">
      <ul className="summary-figures flex-1 items-center">
        {FIGURE_LABELS.map((figure) => {
          const Icon = figure.icon;
          return (
            <li key={figure.id} className="summary-figure flex flex-col items-center gap-1 px-2 py-2 text-center">
              <Icon className={`h-4 w-4 ${figure.iconClass}`} aria-hidden="true" />
              <Skeleton className="h-6 w-12 rounded-pill" />
              <span className="text-sm text-ink-muted">{figure.label}</span>
            </li>
          );
        })}
      </ul>
      <div>
        <Skeleton className="h-2.5 w-full rounded-pill" />
        <Skeleton className="mt-2 h-4 w-2/3 rounded-pill" />
      </div>
    </SkeletonRegion>
  );
}

export function SummaryPanel() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [state, setState] = useState<LoadState>('loading');
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    setState('loading');

    getDashboardSummary(controller.signal)
      .then((data) => {
        if (!active) return;
        setSummary(data);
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
    <section
      aria-labelledby="summary-title"
      className="summary-panel glass-1 flex h-full flex-col gap-4 rounded-card p-6"
    >
      <h2 id="summary-title" className="text-title font-semibold text-ink">
        {copy.stats.heading}
      </h2>
      {state === 'loading' ? (
        <SummarySkeleton />
      ) : state === 'unauthorized' ? (
        <ErrorState
          variant="info"
          icon={UserRound}
          title={copy.dashboard.unauthorized.summary.title}
          body={copy.dashboard.unauthorized.summary.body}
          action={{
            href: routes.login,
            label: copy.dashboard.unauthorized.summary.action,
          }}
        />
      ) : state === 'error' ? (
        <ErrorState onRetry={() => setRetryKey((key) => key + 1)} />
      ) : summary ? (
        <SummaryContent summary={summary} />
      ) : null}
    </section>
  );
}
