import { copy } from '@/lib/copy/id';
import { dayKeyOf, formatNumber } from '@/lib/format';
import { Panel } from '@/components/ui/Panel';
import type { WeeklyActivityPoint } from '@/types/inspection';

interface WeeklyChartProps {
  points: WeeklyActivityPoint[];
}

export function WeeklyChart({ points }: WeeklyChartProps) {
  const max = Math.max(...points.map((point) => point.count), 1);
  const todayKey = dayKeyOf(new Date());

  return (
    <Panel title={copy.chart.heading} titleId="weekly-chart-title" className="flex flex-col">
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
                  style={{ height: `${Math.round((point.count / max) * 100)}%` }}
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
    </Panel>
  );
}