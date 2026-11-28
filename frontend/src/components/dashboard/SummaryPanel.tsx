import { Search, ShieldCheck, AlertTriangle, type LucideIcon } from 'lucide-react';
import { copy, fillCopy } from '@/lib/copy/id';
import { formatNumber, formatPercent } from '@/lib/format';
import type { DashboardSummary } from '@/types/inspection';

interface SummaryPanelProps {
  summary: DashboardSummary;
}

interface SummaryFigure {
  id: string;
  label: string;
  value: number;
  icon: LucideIcon;
  iconClass: string;
}

function figuresFrom(summary: DashboardSummary): SummaryFigure[] {
  return [
    { id: 'total', label: copy.stats.total, value: summary.totalInspections, icon: Search, iconClass: 'text-brand-700' },
    {
      id: 'healthy',
      label: copy.stats.healthy,
      value: summary.healthyCount,
      icon: ShieldCheck,
      iconClass: 'text-status-healthy',
    },
    {
      id: 'needs',
      label: copy.stats.needsAction,
      value: summary.needsActionCount,
      icon: AlertTriangle,
      iconClass: 'text-status-danger',
    },
  ];
}

export function SummaryPanel({ summary }: SummaryPanelProps) {
  const known = summary.healthyCount + summary.needsActionCount;
  const healthyRatio = known > 0 ? summary.healthyCount / known : 0;
  const healthyPercent = Math.round(healthyRatio * 100);

  return (
    <section
      aria-labelledby="summary-title"
      className="summary-panel glass-1 flex h-full flex-col gap-4 rounded-card p-6"
    >
      <h2 id="summary-title" className="text-title font-semibold text-ink">
        {copy.stats.heading}
      </h2>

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
          className="flex h-2.5 w-full overflow-hidden rounded-pill bg-brand-200"
          role="progressbar"
          aria-label={copy.stats.healthy}
          aria-valuenow={healthyPercent}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div className="h-full bg-status-healthy" style={{ width: `${healthyPercent}%` }} />
          <div className="h-full flex-1 bg-status-danger" />
        </div>
        <p className="mt-2 text-sm text-ink-muted">
          {fillCopy(copy.stats.healthyShare, { percent: formatPercent(healthyRatio) })}
        </p>
      </div>
    </section>
  );
}
