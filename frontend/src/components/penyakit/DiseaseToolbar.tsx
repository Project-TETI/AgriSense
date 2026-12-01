'use client';

import { useCallback, useId } from 'react';
import { ChevronDown, Search, X } from 'lucide-react';
import { copy, fillCopy } from '@/lib/copy/id';
import type { DiseaseCategory } from '@/lib/diseaseCategory';

const CATEGORIES: readonly { value: DiseaseCategory | 'Semua'; label: string }[] = [
  { value: 'Semua', label: copy.penyakit.categoryAll },
  { value: 'Jamur', label: copy.penyakit.categoryJamur },
  { value: 'Bakteri', label: copy.penyakit.categoryBakteri },
  { value: 'Virus', label: copy.penyakit.categoryVirus },
  { value: 'Hama', label: copy.penyakit.categoryHama },
];

interface DiseaseToolbarProps {
  query: string;
  category: DiseaseCategory | 'Semua';
  resultCount: number;
  hasActiveFilter: boolean;
  onQueryChange: (query: string) => void;
  onCategoryChange: (category: DiseaseCategory | 'Semua') => void;
  onReset: () => void;
}

export function DiseaseToolbar({
  query,
  category,
  resultCount,
  hasActiveFilter,
  onQueryChange,
  onCategoryChange,
  onReset,
}: DiseaseToolbarProps) {
  const searchId = useId();
  const selectId = useId();

  const handleSelectChange = useCallback(
    (e: React.ChangeEvent<HTMLSelectElement>) => {
      onCategoryChange(e.target.value as DiseaseCategory | 'Semua');
    },
    [onCategoryChange],
  );

  return (
    <div className="glass-1 rounded-card p-4 md:p-6">
      {/* Search + dropdown row */}
      <div className="flex flex-col gap-3 md:flex-row md:items-end">
        {/* Search input */}
        <div className="flex-1">
          <label htmlFor={searchId} className="sr-only">
            {copy.penyakit.searchLabel}
          </label>
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-muted"
              aria-hidden="true"
            />
            <input
              id={searchId}
              type="search"
              value={query}
              onChange={(e) => onQueryChange(e.target.value)}
              placeholder={copy.penyakit.searchPlaceholder}
              className="glass-2 min-h-touch w-full rounded-item py-2.5 pl-10 pr-4 text-base text-ink placeholder:text-ink-muted"
            />
          </div>
        </div>

        {/* Category dropdown */}
        <div className="shrink-0">
          <label htmlFor={selectId} className="mb-1 block text-sm font-semibold text-ink">
            {copy.penyakit.categoryLabel}
          </label>
          <div className="relative">
            <select
              id={selectId}
              value={category}
              onChange={handleSelectChange}
              className="glass-2 min-h-touch w-full cursor-pointer appearance-none rounded-item py-2.5 pl-4 pr-10 text-base font-semibold text-ink md:w-44"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat.value} value={cat.value}>
                  {cat.label}
                </option>
              ))}
            </select>
            <ChevronDown
              className="pointer-events-none absolute right-3 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-muted"
              aria-hidden="true"
            />
          </div>
        </div>
      </div>

      {/* Result count + reset */}
      <div className="mt-3 flex items-center gap-3">
        <p aria-live="polite" className="text-sm text-ink-muted">
          {fillCopy(copy.penyakit.resultCount, { count: String(resultCount) })}
        </p>
        {hasActiveFilter ? (
          <button
            type="button"
            onClick={onReset}
            className="inline-flex min-h-touch items-center gap-1 text-sm font-semibold text-brand-700 hover:text-brand-800"
          >
            <X className="h-4 w-4" aria-hidden="true" />
            {copy.penyakit.reset}
          </button>
        ) : null}
      </div>
    </div>
  );
}
