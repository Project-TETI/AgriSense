'use client';

import { CloudOff } from 'lucide-react';
import { copy } from '@/lib/copy/id';
import { useFieldCondition } from '@/hooks/useDashboardCards';
import { WeatherPill } from '@/components/layout/WeatherPill';
import { Skeleton, SkeletonRegion } from '@/components/ui/Skeleton';

/** Kartu cuaca lahan: memuat, galat, dan coba lagi hanya untuk kartu ini. */
export function WeatherCard() {
  const { state, data, retry } = useFieldCondition();

  if (state === 'loading') {
    return (
      <SkeletonRegion className="inline-flex" label={copy.weather.label}>
        <Skeleton className="min-h-touch w-64 rounded-pill" />
      </SkeletonRegion>
    );
  }

  if (state === 'error' || data === null) {
    return (
      <p
        role="alert"
        className="glass-2 inline-flex min-h-touch items-center gap-2 rounded-pill px-4 py-2 text-sm text-ink-muted"
      >
        <CloudOff className="h-5 w-5 shrink-0" aria-hidden="true" />
        {copy.weather.unavailable}
        <button
          type="button"
          onClick={retry}
          className="-my-2 inline-flex min-h-touch items-center rounded-pill px-2 font-semibold text-brand-700 underline underline-offset-2"
        >
          {copy.actions.retry}
        </button>
      </p>
    );
  }

  return <WeatherPill condition={data} />;
}
