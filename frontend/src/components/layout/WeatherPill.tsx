import { Droplets, Sun } from 'lucide-react';
import { copy } from '@/lib/copy/id';
import { formatTemperature } from '@/lib/format';
import type { FieldCondition } from '@/types/inspection';

interface WeatherPillProps {
  condition: FieldCondition;
}

export function WeatherPill({ condition }: WeatherPillProps) {
  return (
    <p className="glass-2 inline-flex min-h-touch flex-wrap items-center gap-x-4 gap-y-1 rounded-pill px-4 py-2 text-sm text-ink">
      <span className="sr-only">{copy.weather.label}</span>
      <span className="inline-flex items-center gap-2">
        <Sun className="h-5 w-5 shrink-0 text-brand-600" aria-hidden="true" />
        {formatTemperature(condition.temperatureCelsius)} {copy.weather[condition.conditionKey]}
      </span>
      <span className="inline-flex items-center gap-2">
        <Droplets className="h-5 w-5 shrink-0 text-brand-600" aria-hidden="true" />
        {copy.weather.humidity} {condition.humidityPercent}%
      </span>
    </p>
  );
}
