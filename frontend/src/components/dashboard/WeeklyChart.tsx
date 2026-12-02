'use client';

import { useMemo } from 'react';
import { UserRound } from 'lucide-react';
import { copy } from '@/lib/copy/id';
import { routes } from '@/config/routes';
import { dayKeyOf, formatNumber } from '@/lib/format';
import { barHeightPercent, chartPoints, isWeekEmpty, maxCount } from '@/lib/dashboard';
import { useDashboardSummary } from '@/hooks/useDashboardData';
import { ErrorState } from '@/components/dashboard/ErrorState';
import { Panel } from '@/components/ui/Panel';
import { Skeleton, SkeletonRegion } from '@/components/ui/Skeleton';
import type { WeeklyActivityPoint } from '@/types/inspection';

function WeeklyChartSkeleton() {
  return (
    <SkeletonRegion className="flex min-h-[200px] flex-1 items-end justify-between gap-2 pt-4">
      {['h-16', 'h-28', 'h-12', 'h-36', 'h-24', 'h-20', 'h-32'].map((hClass, i) => (
        <div key={i} className="flex flex-1 flex-col items-center gap-2">
          <Skeleton className={`w-full max-w-11 rounded-t-lg ${hClass}`} />
          <Skeleton className="h-3 w-7 rounded-pill" />
        </div>
      ))}
    </SkeletonRegion>
  );
}

function ChartBars({ points }: { points: WeeklyActivityPoint[] }) {
  const max = maxCount(points);
  const todayKey = dayKeyOf(new Date());

  return (
    <ul className="flex min-h-[200px] flex-1 justify-between">
      {points.map((point) => {
        const isToday = point.dayKey === todayKey;
        const dayLabel = copy.chart.days[point.dayKey];
        return (
          <li key={point.dayKey} className="group flex flex-1 flex-col px-1">
            <div className="flex flex-1 flex-col items-center justify-end gap-1.5 border-b border-brand-300">
              <span
                className={`text-xs transition-colors duration-150 ${
                  isToday
                    ? 'font-bold text-brand-800'
                    : 'text-ink-muted group-hover:font-bold group-hover:text-ink'
                }`}
              >
                {formatNumber(point.count)}
              </span>
              <span
                tabIndex={0}
                role="img"
                aria-label={`${dayLabel}${isToday ? ` (${copy.chart.today})` : ''}: ${formatNumber(point.count)} ${copy.chart.unit}`}
                className={`w-full max-w-11 rounded-t-lg transition-all duration-150 group-hover:-translate-y-0.5 focus-visible:-translate-y-0.5 motion-reduce:transition-none motion-reduce:group-hover:translate-y-0 ${
                  isToday
                    ? 'bg-gradient-to-t from-brand-800 to-brand-600'
                    : 'bg-brand-300 group-hover:bg-brand-500 focus-visible:bg-brand-500'
                }`}
                style={{ height: `${barHeightPercent(point.count, max)}%` }}
              />
            </div>
            <span
              aria-hidden="true"
              className={`pt-2 text-center text-xs transition-colors duration-150 ${
                isToday ? 'font-bold text-ink' : 'text-ink-muted group-hover:font-bold group-hover:text-ink'
              }`}
            >
              {dayLabel}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

export function WeeklyChart() {
  const { state, data, retry } = useDashboardSummary();
  const points = useMemo(() => chartPoints(data?.weeklyActivity ?? [], new Date()), [data]);

  return (
    <Panel title={copy.chart.heading} titleId="weekly-chart-title" className="flex flex-col">
      {state === 'loading' ? (
        <WeeklyChartSkeleton />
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
        <ErrorState onRetry={retry} />
      ) : (
        <>
          <ChartBars points={points} />
          {isWeekEmpty(points) ? (
            <p className="pt-3 text-center text-sm text-ink-muted">{copy.chart.emptyWeek}</p>
          ) : null}
        </>
      )}
    </Panel>
  );
}
