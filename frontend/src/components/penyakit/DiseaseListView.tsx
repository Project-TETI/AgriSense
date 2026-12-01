'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Leaf, ServerOff } from 'lucide-react';
import Link from 'next/link';
import { copy } from '@/lib/copy/id';
import { routes } from '@/config/routes';
import { categoryOf, type DiseaseCategory } from '@/lib/diseaseCategory';
import { listDiseases } from '@/services/diseases';
import { DiseaseToolbar } from '@/components/penyakit/DiseaseToolbar';
import { DiseaseGrid } from '@/components/penyakit/DiseaseGrid';
import { DiseaseCardSkeleton } from '@/components/penyakit/DiseaseCardSkeleton';
import { DiseaseBanner, DiseaseCta } from '@/components/penyakit/DiseaseCta';
import { SkeletonRegion } from '@/components/ui/Skeleton';
import type { Disease } from '@/types/disease';

type CategoryFilter = DiseaseCategory | 'Semua';
type Phase = 'loading' | 'ready' | 'error';

const DEBOUNCE_MS = 300;
const SKELETON_COUNT = [1, 2, 3, 4, 5, 6];

function isValidCategory(value: string | null): value is DiseaseCategory {
  return value === 'Jamur' || value === 'Bakteri' || value === 'Virus' || value === 'Hama';
}

export function DiseaseListView() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const qParam = searchParams.get('q') ?? '';
  const catParam = searchParams.get('category');
  const initialCategory: CategoryFilter = isValidCategory(catParam) ? catParam : 'Semua';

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
        if (value) params.set('q', value);
        else params.delete('q');
        const query = params.toString();
        router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
      }, DEBOUNCE_MS);
    },
    [pathname, router, searchParams],
  );

  const handleCategoryChange = useCallback(
    (cat: CategoryFilter) => {
      const params = new URLSearchParams(searchParams.toString());
      if (cat === 'Semua') params.delete('category');
      else params.set('category', cat);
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

  // Client-side filtering
  const filtered = useMemo(() => {
    let result = diseases;

    // Category filter
    if (initialCategory !== 'Semua') {
      result = result.filter((d) => categoryOf(d.class_name) === initialCategory);
    }

    // Search filter
    if (debouncedQuery.trim()) {
      const q = debouncedQuery.trim().toLowerCase();
      result = result.filter(
        (d) =>
          d.display_name.toLowerCase().includes(q) ||
          d.description.toLowerCase().includes(q) ||
          (d.symptoms?.toLowerCase().includes(q) ?? false),
      );
    }

    return result;
  }, [diseases, initialCategory, debouncedQuery]);

  const hasActiveFilter = initialCategory !== 'Semua' || debouncedQuery.trim() !== '';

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
        <div className="glass-1 h-28 rounded-card" />
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
          {SKELETON_COUNT.map((n) => (
            <DiseaseCardSkeleton key={n} />
          ))}
        </div>
      </SkeletonRegion>
    );
  }

  // Ready state
  return (
    <div className="space-y-6">
      <DiseaseToolbar
        query={inputQuery}
        category={initialCategory}
        resultCount={filtered.length}
        hasActiveFilter={hasActiveFilter}
        onQueryChange={handleQueryChange}
        onCategoryChange={handleCategoryChange}
        onReset={handleReset}
      />

      <DiseaseBanner />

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
              {copy.penyakit.emptyAction}
            </button>
          </section>
        </div>
      ) : (
        <DiseaseGrid diseases={filtered} />
      )}

      <DiseaseCta />
    </div>
  );
}
