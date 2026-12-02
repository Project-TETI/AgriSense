import { CircleHelp, HeartPulse, MapPin, TriangleAlert, type LucideIcon } from 'lucide-react';
import { MAP_POINT_LIMIT } from '@/config/map';
import { copy, fillCopy } from '@/lib/copy/id';
import { formatNumber } from '@/lib/format';
import { Skeleton } from '@/components/ui/Skeleton';
import type { MonitoringCounts } from '@/types/monitoring';

interface MonitoringSummaryProps {
  counts: MonitoringCounts;
}

interface SummaryFigure {
  key: keyof MonitoringCounts;
  label: string;
  Icon: LucideIcon;
  iconClass: string;
}

const FIGURES: SummaryFigure[] = [
  { key: 'total', label: copy.monitoring.totalLocations, Icon: MapPin, iconClass: 'text-brand-700' },
  { key: 'healthy', label: copy.monitoring.healthyLocations, Icon: HeartPulse, iconClass: 'text-status-healthy' },
  { key: 'sick', label: copy.monitoring.sickLocations, Icon: TriangleAlert, iconClass: 'text-status-danger' },
  { key: 'uncertain', label: copy.monitoring.uncertainLocations, Icon: CircleHelp, iconClass: 'text-ink-muted' },
];

const GRID_CLASS = 'grid grid-cols-2 gap-3 xl:grid-cols-4';
const CARD_CLASS = 'glass-1 flex min-h-[5.5rem] items-center gap-3 rounded-item px-4 py-3';
const ICON_CLASS = 'flex h-10 w-10 shrink-0 items-center justify-center rounded-pill bg-brand-50';

export function MonitoringSummary({ counts }: MonitoringSummaryProps) {
  return (
    <section aria-label={copy.monitoring.title} className="space-y-3">
      <div className={GRID_CLASS}>
        {FIGURES.map(({ key, label, Icon, iconClass }) => (
          <div key={key} className={CARD_CLASS}>
            <span className={`${ICON_CLASS} ${iconClass}`}>
              <Icon className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs font-medium text-ink-muted">{label}</p>
              <p className="text-xl font-bold text-ink" aria-live="polite">{formatNumber(counts[key])}</p>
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
      {counts.total >= MAP_POINT_LIMIT ? (
        <p className="text-xs text-ink-muted">{copy.monitoring.mapLimitNotice}</p>
      ) : null}
    </section>
  );
}

/** Kartu ringkasan saat angka belum ada: label dan ikon tetap nyata. */
export function MonitoringSummaryFigures() {
  return (
    <div className={GRID_CLASS}>
      {FIGURES.map(({ key, label, Icon, iconClass }) => (
        <div key={key} className={CARD_CLASS}>
          <span className={`${ICON_CLASS} ${iconClass}`}>
            <Icon className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-xs font-medium text-ink-muted">{label}</p>
            <Skeleton className="mt-1 h-6 w-12 rounded-pill" />
          </div>
        </div>
      ))}
    </div>
  );
}
