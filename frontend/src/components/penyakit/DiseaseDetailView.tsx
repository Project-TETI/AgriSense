'use client';

import { useEffect, useState } from 'react';
import { Leaf, ServerOff } from 'lucide-react';
import Link from 'next/link';
import { copy } from '@/lib/copy/id';
import { routes } from '@/config/routes';
import { getDiseaseDetail } from '@/services/diseases';
import { DiseaseDetail } from '@/components/penyakit/DiseaseDetail';
import { DiseaseCta } from '@/components/penyakit/DiseaseCta';
import { Skeleton, SkeletonRegion } from '@/components/ui/Skeleton';
import type { Disease } from '@/types/disease';

type Phase = 'loading' | 'ready' | 'not-found' | 'error';

interface DiseaseDetailViewProps {
  plant: string;
  className: string;
}

function DetailSkeleton() {
  return (
    <SkeletonRegion className="space-y-6">
      <Skeleton className="h-5 w-48 rounded-pill" />
      <div className="grid gap-6 xl:grid-cols-2">
        <Skeleton className="aspect-[16/10] w-full rounded-card" />
        <div className="space-y-4">
          <div className="space-y-2">
            <Skeleton className="h-6 w-20 rounded-pill" />
            <Skeleton className="h-8 w-3/4 rounded-pill" />
          </div>
          <Skeleton className="h-32 w-full rounded-card" />
          <Skeleton className="h-24 w-full rounded-card" />
          <Skeleton className="h-40 w-full rounded-card" />
        </div>
      </div>
    </SkeletonRegion>
  );
}

export function DiseaseDetailView({ plant, className }: DiseaseDetailViewProps) {
  const [disease, setDisease] = useState<Disease | null>(null);
  const [phase, setPhase] = useState<Phase>('loading');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    setPhase('loading');
    getDiseaseDetail(plant, className)
      .then((data) => {
        if (!active) return;
        setDisease(data);
        setPhase('ready');
      })
      .catch((err) => {
        if (!active) return;
        if (err instanceof Error && (err.message === 'NOT_FOUND' || err.message === 'UNAUTHORIZED')) {
          setPhase('not-found');
        } else {
          setPhase('error');
        }
      });
    return () => {
      active = false;
    };
  }, [plant, className, reloadKey]);

  if (phase === 'loading') return <DetailSkeleton />;

  if (phase === 'not-found') {
    return (
      <div className="flex min-h-panel items-center justify-center">
        <section className="glass-1 flex w-full max-w-md flex-col items-center gap-4 rounded-card px-5 py-8 text-center">
          <span className="flex h-20 w-20 items-center justify-center rounded-pill bg-brand-100 text-brand-700">
            <Leaf className="h-9 w-9" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-heading font-bold text-ink">{copy.penyakit.notFoundTitle}</h2>
            <p className="mt-2 text-base text-ink-muted">{copy.penyakit.notFoundBody}</p>
          </div>
          <Link href={routes.penyakit} className="btn-secondary min-h-touch px-6 text-base">
            {copy.penyakit.notFoundAction}
          </Link>
        </section>
      </div>
    );
  }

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

  return (
    <div className="space-y-6">
      <DiseaseDetail disease={disease!} />
      <DiseaseCta />
    </div>
  );
}
