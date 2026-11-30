'use client';

import { ChevronDown, SlidersHorizontal } from 'lucide-react';
import {
  historyFilters,
  historySortOptions,
  type HistoryFilterValue,
  type HistorySortValue,
} from '@/config/history';
import { copy } from '@/lib/copy/id';
import { formatNumber } from '@/lib/format';
import type { HistoryCounts } from '@/types/inspection';

interface HistoryControlsProps {
  status: HistoryFilterValue;
  sort: HistorySortValue;
  counts: HistoryCounts;
  onStatusChange: (next: HistoryFilterValue) => void;
  onSortChange: (next: HistorySortValue) => void;
}

export function HistoryControls({
  status,
  sort,
  counts,
  onStatusChange,
  onSortChange,
}: HistoryControlsProps) {
  const sortLabel = historySortOptions.find((option) => option.value === sort)?.label ?? '';

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
      <div
        role="radiogroup"
        aria-label={copy.riwayat.filterLabel}
        className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:gap-3"
      >
        {historyFilters.map((option) => {
          const isActive = option.value === status;
          return (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={isActive}
              onClick={() => onStatusChange(option.value)}
              className={`inline-flex h-control min-w-0 items-center justify-center gap-1.5 rounded-pill border px-4 text-base font-semibold transition-colors ${
                isActive
                  ? 'border-brand-700 bg-brand-700 text-white'
                  : 'border-line bg-white/70 text-ink hover:bg-white'
              }`}
            >
              <span className="truncate">{option.label}</span>
              <span className={`text-sm ${isActive ? 'text-brand-200' : 'text-ink-muted'}`}>
                {formatNumber(counts[option.countKey])}
              </span>
            </button>
          );
        })}
      </div>

      <div className="relative w-full sm:w-auto">
        <select
          aria-label={copy.riwayat.sortLabel}
          value={sort}
          onChange={(event) => onSortChange(event.target.value as HistorySortValue)}
          className="peer absolute inset-0 h-full w-full cursor-pointer appearance-none opacity-0"
        >
          {historySortOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {`${copy.riwayat.sortLabel}: ${option.label}`}
            </option>
          ))}
        </select>
        <span
          aria-hidden="true"
          className="glass-2 pointer-events-none flex h-control w-full items-center justify-between gap-2 rounded-pill px-4 text-base text-ink-muted peer-focus-visible:ring-2 peer-focus-visible:ring-brand-600 peer-focus-visible:ring-offset-2"
        >
          <SlidersHorizontal className="h-5 w-5 shrink-0" aria-hidden="true" />
          <span className="truncate">
            {copy.riwayat.sortLabel}: <strong className="font-bold text-ink">{sortLabel}</strong>
          </span>
          <ChevronDown className="h-5 w-5 shrink-0" aria-hidden="true" />
        </span>
      </div>
    </div>
  );
}
