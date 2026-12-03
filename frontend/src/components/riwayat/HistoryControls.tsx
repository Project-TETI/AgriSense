'use client';

import { SlidersHorizontal } from 'lucide-react';
import { Select } from '@/components/ui/Select';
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

      <Select
        className="w-full sm:w-auto"
        shape="pill"
        ariaLabel={copy.riwayat.sortLabel}
        options={historySortOptions}
        value={sort}
        onChange={(next) => onSortChange(next as HistorySortValue)}
        leadingIcon={<SlidersHorizontal className="h-5 w-5 shrink-0 text-ink-muted" aria-hidden="true" />}
        renderValue={(option) => (
          <>
            <span className="text-ink-muted">{copy.riwayat.sortLabel}: </span>
            <strong className="font-bold text-ink">{option.label}</strong>
          </>
        )}
      />
    </div>
  );
}
