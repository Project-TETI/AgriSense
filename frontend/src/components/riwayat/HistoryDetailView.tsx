'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Leaf } from 'lucide-react';
import { routes } from '@/config/routes';
import { copy, fillCopy } from '@/lib/copy/id';
import { formatHistoryDateTime } from '@/lib/format';
import { toDashboardInspection } from '@/services/mappers/dashboard';
import { toInspectionResult } from '@/services/mappers/inspection';
import { getInspectionDetail } from '@/services/dashboard-client';
import { DiseaseInfoCard } from '@/components/periksa/DiseaseInfoCard';
import { ResultStatusCard } from '@/components/periksa/ResultStatusCard';
import { HistoryError } from '@/components/riwayat/HistoryNotice';
import { Skeleton, SkeletonRegion } from '@/components/ui/Skeleton';
import type { InspectionResponseDto } from '@/services/mappers/inspection';

interface HistoryDetailViewProps {
  id: string;
}

type Phase = 'loading' | 'ready' | 'error';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? '';

export function HistoryDetailView({ id }: HistoryDetailViewProps) {
  const router = useRouter();
  const [detail, setDetail] = useState<InspectionResponseDto | null>(null);
  const [phase, setPhase] = useState<Phase>('loading');
  const [imageFailed, setImageFailed] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    setDetail(null);
    setImageFailed(false);
    setPhase('loading');

    getInspectionDetail(id, controller.signal)
      .then((inspection) => {
        if (!active) return;
        setDetail(inspection);
        setPhase('ready');
      })
      .catch(() => {
        if (!active || controller.signal.aborted) return;
        setPhase('error');
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [id, reloadKey]);

  const backLink = (
    <Link href={routes.riwayat} className="btn-secondary h-control w-fit px-5 text-base">
      <ArrowLeft className="h-5 w-5 shrink-0" aria-hidden="true" />
      {copy.riwayat.title}
    </Link>
  );

  if (phase === 'error') {
    return (
      <div className="space-y-5">
        {backLink}
        <HistoryError onRetry={() => setReloadKey((key) => key + 1)} />
      </div>
    );
  }

  if (phase === 'loading' || detail === null) {
    return (
      <div className="space-y-5">
        {backLink}
        <SkeletonRegion className="grid grid-cols-1 items-stretch gap-5 xl:grid-cols-12">
          <Skeleton className="aspect-[4/3] rounded-card xl:col-span-5 xl:col-start-1 xl:row-span-2 xl:row-start-1" />
          <Skeleton className="h-64 rounded-card xl:col-span-7 xl:col-start-6 xl:row-start-1" />
          <Skeleton className="h-48 rounded-card xl:col-span-7 xl:col-start-6 xl:row-start-2" />
        </SkeletonRegion>
      </div>
    );
  }

  const result = toInspectionResult(detail);
  const inspection = toDashboardInspection(detail, API_BASE_URL);
  const info = result.outcome === 'diseased' ? result.info : undefined;

  return (
    <div className="space-y-5">
      {backLink}
      <div className="grid grid-cols-1 items-stretch gap-5 xl:grid-cols-12">
        <div className="xl:col-span-7 xl:col-start-6 xl:row-start-1">
          <ResultStatusCard result={result} onRetry={() => router.push(routes.periksa)} />
        </div>

        <section className="glass-1 flex flex-col gap-3 rounded-card p-4 md:p-5 xl:col-span-5 xl:col-start-1 xl:row-span-2 xl:row-start-1">
          <span className="relative block aspect-[4/3] w-full overflow-hidden rounded-card bg-brand-100">
            {inspection.imageUrl && !imageFailed ? (
              <Image
                src={inspection.imageUrl}
                alt={fillCopy(copy.riwayat.photoAlt, { plant: result.plantName })}
                fill
                unoptimized
                className="object-cover"
                onError={() => setImageFailed(true)}
              />
            ) : (
              <span className="flex h-full w-full items-center justify-center">
                <Leaf className="h-10 w-10 text-brand-400" aria-hidden="true" />
              </span>
            )}
          </span>
          <p className="text-sm text-ink-muted">{formatHistoryDateTime(detail.created_at)}</p>
        </section>

        {info ? (
          <div className="xl:col-span-7 xl:col-start-6 xl:row-start-2">
            <DiseaseInfoCard info={info} />
          </div>
        ) : null}
      </div>
    </div>
  );
}
