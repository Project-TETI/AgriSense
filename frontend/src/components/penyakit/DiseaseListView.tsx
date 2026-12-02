'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Leaf, ServerOff } from 'lucide-react';
import Link from 'next/link';
import { copy } from '@/lib/copy/id';
import { routes } from '@/config/routes';
import {
  DISEASE_CATEGORY_ORDER,
  DISEASE_CATEGORY_PARAM,
  DISEASE_FEATURE_QUERY,
  DISEASE_QUERY_PARAM,
} from '@/config/disease';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import {
  diseaseFacets,
  filterBySearch,
  filterDiseases,
  hasActiveDiseaseQuery,
  type DiseaseCategoryFilter,
} from '@/lib/disease-filter';
import { listDiseases } from '@/services/diseases';
import { DiseaseToolbar } from '@/components/penyakit/DiseaseToolbar';
import { DiseaseGrid } from '@/components/penyakit/DiseaseGrid';
import { DiseaseCardSkeleton } from '@/components/penyakit/DiseaseCardSkeleton';
import { DiseaseBanner, DiseaseCta } from '@/components/penyakit/DiseaseCta';
import { Skeleton, SkeletonRegion } from '@/components/ui/Skeleton';
import type { Disease } from '@/types/disease';

type Phase = 'loading' | 'ready' | 'error';

const DEBOUNCE_MS = 300;
const SKELETON_COUNT = [1, 2, 3, 4, 5, 6];
const SKELETON_CHIPS = [1, 2, 3, 4];

function isValidCategory(value: string | null): value is DiseaseCategoryFilter {
  return DISEASE_CATEGORY_ORDER.some((category) => category === value);
}

export function DiseaseListView() {
  const isFeature = useMediaQuery(DISEASE_FEATURE_QUERY);
  const cardVariant = isFeature ? 'feature' : 'row';
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const qParam = searchParams.get(DISEASE_QUERY_PARAM) ?? '';
  const catParam = searchParams.get(DISEASE_CATEGORY_PARAM);
  const activeCategory: DiseaseCategoryFilter = isValidCategory(catParam) ? catParam : 'Semua';

  const [diseases, setDiseases] = useState<Disease[]>([]);
  const [phase, setPhase] = useState<Phase>('loading');
  const [reloadKey, setReloadKey] = useState(0);

  // Debounced search query state
  const [debouncedQuery, setDebouncedQuery] = useState(qParam);
  const [inputQuery, setInputQuery] = useState(qParam);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Keep input in sync with URL param changes from outside
  useEffect(() => {
    setInputQuery(qParam);
    setDebouncedQuery(qParam);
  }, [qParam]);

  const handleQueryChange = useCallback(
    (value: string) => {
      setInputQuery(value);
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        setDebouncedQuery(value);
        const params = new URLSearchParams(searchParams.toString());
        if (value) params.set(DISEASE_QUERY_PARAM, value);
        else params.delete(DISEASE_QUERY_PARAM);
        const query = params.toString();
        router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
      }, DEBOUNCE_MS);
    },
    [pathname, router, searchParams],
  );

  const handleCategoryChange = useCallback(
    (cat: DiseaseCategoryFilter) => {
      const params = new URLSearchParams(searchParams.toString());
      if (cat === 'Semua') params.delete(DISEASE_CATEGORY_PARAM);
      else params.set(DISEASE_CATEGORY_PARAM, cat);
      const query = params.toString();
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    },
    [pathname, router, searchParams],
  );

  const handleReset = useCallback(() => {
    setInputQuery('');
    setDebouncedQuery('');
    router.replace(pathname, { scroll: false });
  }, [pathname, router]);

  // Fetch diseases
  useEffect(() => {
    let active = true;
    setPhase('loading');
    listDiseases()
      .then((data) => {
        if (!active) return;
        setDiseases(data);
        setPhase('ready');
      })
      .catch(() => {
        if (!active) return;
        setPhase('error');
      });
    return () => {
      active = false;
    };
  }, [reloadKey]);

  const searchMatches = useMemo(() => filterBySearch(diseases, debouncedQuery), [diseases, debouncedQuery]);
  const facets = useMemo(() => diseaseFacets(searchMatches, DISEASE_CATEGORY_ORDER), [searchMatches]);
  const filtered = useMemo(
    () => filterDiseases(diseases, { category: activeCategory, search: debouncedQuery }),
    [diseases, activeCategory, debouncedQuery],
  );

  const hasActiveFilter = hasActiveDiseaseQuery({ category: activeCategory, search: debouncedQuery });

  // Error state
  if (phase === 'error') {
    return (
      <div role="alert" className="flex min-h-panel items-center justify-center">
        <section className="glass-1 flex w-full max-w-md flex-col items-center gap-4 rounded-card px-5 py-8 text-center">
          <span className="flex h-20 w-20 items-center justify-center rounded-pill bg-status-danger-soft text-status-danger-ink">
            <ServerOff className="h-9 w-9" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-heading font-bold text-ink">{copy.penyakit.errorTitle}</h2>
            <p className="mt-2 text-base text-ink-muted">{copy.penyakit.errorBody}</p>
          </div>
          <button
            type="button"
            onClick={() => setReloadKey((k) => k + 1)}
            className="btn-primary min-h-touch px-6 text-base"
          >
            {copy.penyakit.errorAction}
          </button>
        </section>
      </div>
    );
  }

  // Loading state
  if (phase === 'loading') {
    return (
      <SkeletonRegion className="space-y-6">
        <div className="space-y-3">
          <div className="lg:flex lg:items-center lg:gap-4">
            <Skeleton className="h-control w-full rounded-pill lg:w-80 lg:shrink-0" />
            <div className="mt-3 flex gap-2 lg:mt-0 lg:flex-1">
              {SKELETON_CHIPS.map((chip) => (
                <Skeleton key={chip} className="h-control w-24 shrink-0 rounded-pill" />
              ))}
            </div>
          </div>
          <Skeleton className="h-4 w-24 rounded-pill" />
        </div>
        <div
          className={
            isFeature ? 'grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3' : 'flex flex-col gap-3'
          }
        >
          {SKELETON_COUNT.map((n) => (
            <DiseaseCardSkeleton key={n} variant={cardVariant} />
          ))}
        </div>
      </SkeletonRegion>
    );
  }

  // Ready state
  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <DiseaseToolbar
          query={inputQuery}
          category={activeCategory}
          facets={facets}
          totalCount={searchMatches.length}
          resultCount={filtered.length}
          hasActiveFilter={hasActiveFilter}
          onQueryChange={handleQueryChange}
          onCategoryChange={handleCategoryChange}
          onReset={handleReset}
        />

        <DiseaseBanner />
      </div>

      {filtered.length === 0 ? (
        <div className="flex min-h-panel items-center justify-center">
          <section className="glass-1 flex w-full max-w-md flex-col items-center gap-4 rounded-card px-5 py-8 text-center">
            <span className="flex h-20 w-20 items-center justify-center rounded-pill bg-brand-100 text-brand-700">
              <Leaf className="h-9 w-9" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-heading font-bold text-ink">{copy.penyakit.emptyTitle}</h2>
              <p className="mt-2 text-base text-ink-muted">{copy.penyakit.emptyBody}</p>
            </div>
            <button
              type="button"
              onClick={handleReset}
              className="btn-secondary min-h-touch px-6 text-base"
            >
              {copy.penyakit.clearFilter}
            </button>
          </section>
        </div>
      ) : (
        <DiseaseGrid diseases={filtered} variant={cardVariant} />
      )}

      <DiseaseCta />
    </div>
  );
}
