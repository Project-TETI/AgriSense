import { CircleHelp, HeartPulse, MapPin, TriangleAlert } from 'lucide-react';
import { copy, fillCopy } from '@/lib/copy/id';
import { formatNumber } from '@/lib/format';
import type { LocationMapPointDto } from '@/types/monitoring';

interface MonitoringSummaryProps {
  points: LocationMapPointDto[];
}

export function MonitoringSummary({ points }: MonitoringSummaryProps) {
  const counts = points.reduce(
    (result, point) => {
      if (point.condition === 'healthy') result.healthy += 1;
      else if (point.condition === 'sick') result.sick += 1;
      else if (point.condition === 'uncertain') result.uncertain += 1;
      else result.unavailable += 1;
      return result;
    },
    { healthy: 0, sick: 0, uncertain: 0, unavailable: 0 },
  );

  const metrics = [
    { label: copy.monitoring.totalLocations, value: points.length, Icon: MapPin, tone: 'text-brand-700' },
    { label: copy.monitoring.healthyLocations, value: counts.healthy, Icon: HeartPulse, tone: 'text-status-healthy' },
    { label: copy.monitoring.sickLocations, value: counts.sick, Icon: TriangleAlert, tone: 'text-status-danger' },
    { label: copy.monitoring.uncertainLocations, value: counts.uncertain, Icon: CircleHelp, tone: 'text-ink-muted' },
  ];

  return (
    <section aria-label={copy.monitoring.title} className="space-y-3">
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {metrics.map(({ label, value, Icon, tone }) => (
          <div key={label} className="glass-1 flex min-h-[5.5rem] items-center gap-3 rounded-item px-4 py-3">
            <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-pill bg-brand-50 ${tone}`}>
              <Icon className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs font-medium text-ink-muted">{label}</p>
              <p className="text-xl font-bold text-ink" aria-live="polite">{formatNumber(value)}</p>
            </div>
          </div>
        ))}
      </div>
      {counts.unavailable > 0 ? (
        <p className="flex items-start gap-2 text-sm text-ink-muted" role="status">
          <CircleHelp className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          {fillCopy(copy.monitoring.unavailableLocations, { count: formatNumber(counts.unavailable) })}
        </p>
      ) : null}
      {points.length === 500 ? (
        <p className="text-xs text-ink-muted">{copy.monitoring.mapLimitNotice}</p>
      ) : null}
    </section>
  );
}
