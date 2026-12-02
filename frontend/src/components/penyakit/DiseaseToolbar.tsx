'use client';

import { useEffect, useId } from 'react';
import { useHorizontalScrollEdges } from '@/hooks/useHorizontalScrollEdges';
import { Search, X } from 'lucide-react';
import { copy, fillCopy } from '@/lib/copy/id';
import type { DiseaseCategory } from '@/lib/diseaseCategory';
import type { DiseaseCategoryFilter, DiseaseFacet } from '@/lib/disease-filter';

const CATEGORY_LABELS: Record<DiseaseCategory, string> = {
  Jamur: copy.penyakit.categoryJamur,
  Bakteri: copy.penyakit.categoryBakteri,
  Virus: copy.penyakit.categoryVirus,
  Hama: copy.penyakit.categoryHama,
  Lainnya: copy.penyakit.categoryLainnya,
};

const CHIP_BASE =
  'inline-flex h-control shrink-0 snap-start items-center gap-2 rounded-pill border px-4 text-base font-semibold transition-colors';
const CHIP_ON = 'border-brand-700 bg-brand-700 text-white';
const CHIP_OFF = 'border-line bg-white text-ink hover:border-brand-300 hover:bg-brand-50';

interface DiseaseToolbarProps {
  query: string;
  category: DiseaseCategoryFilter;
  /** Jumlah per kategori yang ada di data (sudah mengikuti kata pencarian). */
  facets: DiseaseFacet[];
  totalCount: number;
  resultCount: number;
  hasActiveFilter: boolean;
  onQueryChange: (query: string) => void;
  onCategoryChange: (category: DiseaseCategoryFilter) => void;
  onReset: () => void;
}

interface ChipProps {
  label: string;
  count: number;
  active: boolean;
  onClick: () => void;
}

function CategoryChip({ label, count, active, onClick }: ChipProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`${CHIP_BASE} ${active ? CHIP_ON : CHIP_OFF}`}
    >
      {label}
      <span className={`text-sm font-bold tabular-nums ${active ? 'text-white/80' : 'text-ink-muted'}`}>
        {count}
      </span>
    </button>
  );
}

export function DiseaseToolbar({
  query,
  category,
  facets,
  totalCount,
  resultCount,
  hasActiveFilter,
  onQueryChange,
  onCategoryChange,
  onReset,
}: DiseaseToolbarProps) {
  const searchId = useId();
  const chipsLabelId = useId();
  const {
    ref: chipRowRef,
    measure: measureChipRow,
    canScrollStart,
    canScrollEnd,
  } = useHorizontalScrollEdges<HTMLDivElement>();

  /** Jumlah chip berubah saat pencarian menyaring kategori, jadi ukur ulang tepinya. */
  useEffect(() => {
    measureChipRow();
  }, [facets, measureChipRow]);

  return (
    <div className="space-y-3">
      <div className="lg:flex lg:items-center lg:gap-4">
        <div className="lg:w-80 lg:shrink-0">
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
              onChange={(event) => onQueryChange(event.target.value)}
              placeholder={copy.penyakit.searchPlaceholder}
              className="glass-2 h-control w-full rounded-pill pl-10 pr-12 text-base text-ink placeholder:text-ink-muted"
            />
            {query ? (
              <button
                type="button"
                onClick={() => onQueryChange('')}
                aria-label={copy.penyakit.searchClear}
                className="absolute right-1 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-pill text-ink-muted hover:text-ink"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            ) : null}
          </div>
        </div>

        <div className="mt-4 min-w-0 lg:mt-0 lg:flex-1">
          <p id={chipsLabelId} className="mb-2 text-sm font-semibold text-ink lg:sr-only">
            {copy.penyakit.causeLabel}
          </p>
          <div
            role="group"
            aria-labelledby={chipsLabelId}
            ref={chipRowRef}
            data-fade-start={String(canScrollStart)}
            data-fade-end={String(canScrollEnd)}
            className="chip-row no-scrollbar flex gap-2 lg:flex-wrap"
          >
            <CategoryChip
              label={copy.penyakit.categoryAll}
              count={totalCount}
              active={category === 'Semua'}
              onClick={() => onCategoryChange('Semua')}
            />
            {facets.map((facet) => (
              <CategoryChip
                key={facet.category}
                label={CATEGORY_LABELS[facet.category]}
                count={facet.count}
                active={category === facet.category}
                onClick={() => onCategoryChange(facet.category)}
              />
            ))}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between gap-3">
        <p aria-live="polite" className="text-sm text-ink-muted">
          {fillCopy(copy.penyakit.resultCount, { count: String(resultCount) })}
        </p>
        {hasActiveFilter ? (
          <button
            type="button"
            onClick={onReset}
            className="inline-flex min-h-touch items-center gap-1 text-sm font-semibold text-brand-700 hover:text-brand-900"
          >
            <X className="h-4 w-4 shrink-0" aria-hidden="true" />
            {copy.penyakit.clearFilter}
          </button>
        ) : null}
      </div>
    </div>
  );
}
