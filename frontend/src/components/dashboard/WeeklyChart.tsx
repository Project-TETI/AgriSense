import { copy } from '@/lib/copy/id';
import { dayKeyOf, formatNumber } from '@/lib/format';
import { Panel } from '@/components/ui/Panel';
import type { WeeklyActivityPoint } from '@/types/inspection';

interface WeeklyChartProps {
  points: WeeklyActivityPoint[];
}

/** Nilai tampil di semua batang (tanpa hover); batang hari ini hijau tua. */
export function WeeklyChart({ points }: WeeklyChartProps) {
  const max = Math.max(...points.map((point) => point.count), 1);
  const todayKey = dayKeyOf(new Date());

  return (
    <Panel title={copy.chart.heading} titleId="weekly-chart-title" className="flex flex-col">
      <ul className="flex min-h-[180px] flex-1 items-end justify-between gap-2 border-b border-brand-300">
        {points.map((point) => {
          const isToday = point.dayKey === todayKey;
          const dayLabel = copy.chart.days[point.dayKey];
          return (
            <li key={point.dayKey} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
              <span className={`text-xs ${isToday ? 'font-bold text-brand-800' : 'text-ink-muted'}`}>
                {formatNumber(point.count)}
              </span>
              <span
                tabIndex={0}
                role="img"
                aria-label={`${dayLabel}${isToday ? ` (${copy.chart.today})` : ''}: ${formatNumber(point.count)} ${copy.chart.unit}`}
                className={`w-full max-w-11 rounded-t-lg ${
                  isToday ? 'bg-gradient-to-t from-brand-800 to-brand-600' : 'bg-brand-300'
                }`}
                style={{ height: `${Math.round((point.count / max) * 100)}%` }}
              />
            </li>
          );
        })}
      </ul>

      <ul aria-hidden="true" className="flex justify-between gap-2 pt-2">
        {points.map((point) => {
          const isToday = point.dayKey === todayKey;
          return (
            <li
              key={point.dayKey}
              className={`flex-1 text-center text-xs ${isToday ? 'font-bold text-ink' : 'text-ink-muted'}`}
            >
              {copy.chart.days[point.dayKey]}
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}
