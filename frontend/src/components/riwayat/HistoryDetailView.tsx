'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AlertTriangle } from 'lucide-react';
import { routes } from '@/config/routes';
import { copy, fillCopy } from '@/lib/copy/id';
import { formatHistoryDateTime } from '@/lib/format';
import { requestErrorKind, type RequestErrorKind } from '@/lib/request-error';
import { toDashboardInspection } from '@/services/mappers/dashboard';
import { toInspectionResult } from '@/services/mappers/inspection';
import { getInspectionDetail } from '@/services/dashboard-client';
import { DiseaseInfoCard } from '@/components/periksa/DiseaseInfoCard';
import { DetectionImagePreview } from '@/components/periksa/DetectionImagePreview';
import { ResultStatusCard } from '@/components/periksa/ResultStatusCard';
import {
  HistoryError,
  HistoryNotFound,
  HistoryUnauthorized,
} from '@/components/riwayat/HistoryNotice';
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
  const [errorKind, setErrorKind] = useState<RequestErrorKind | null>(null);
  const [imageFailed, setImageFailed] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    setDetail(null);
    setImageFailed(false);
    setErrorKind(null);
    setPhase('loading');

    getInspectionDetail(id, controller.signal)
      .then((inspection) => {
        if (!active) return;
        setDetail(inspection);
        setPhase('ready');
      })
      .catch((error: unknown) => {
        if (!active || controller.signal.aborted) return;
        setErrorKind(requestErrorKind(error));
        setPhase('error');
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [id, reloadKey]);

  if (phase === 'error') {
    return (
      <div className="space-y-5">
        {errorKind === 'unauthorized' ? (
          <HistoryUnauthorized />
        ) : errorKind === 'notFound' ? (
          <HistoryNotFound />
        ) : (
          <HistoryError onRetry={() => setReloadKey((key) => key + 1)} />
        )}
      </div>
    );
  }

  if (phase === 'loading' || detail === null) {
    return (
      <div className="space-y-5">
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

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 items-stretch gap-5 xl:grid-cols-12">
        <div className="space-y-4 xl:col-span-7 xl:col-start-6 xl:row-start-1">
          <ResultStatusCard result={result} onRetry={() => router.push(routes.periksa)} />
          {result.metadata?.isBlurry ? (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-card border border-status-warn-line bg-status-warn-soft px-4 py-3 text-sm text-status-warn-ink"
            >
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
              <p>
                <strong>Foto terdeteksi agak buram.</strong> Hasil analisis tetap ditampilkan, namun untuk akurasi terbaik disarankan mengambil ulang foto yang lebih fokus.
              </p>
            </div>
          ) : null}
        </div>

        <section className="glass-1 flex flex-col gap-3 rounded-card p-4 md:p-5 xl:col-span-5 xl:col-start-1 xl:row-span-2 xl:row-start-1">
          <DetectionImagePreview
            src={inspection.imageUrl && !imageFailed ? inspection.imageUrl : undefined}
            alt={fillCopy(copy.riwayat.photoAlt, { plant: result.plantName })}
            detections={result.detections}
            imageWidth={result.metadata?.imageWidth}
            imageHeight={result.metadata?.imageHeight}
            onError={() => setImageFailed(true)}
          />
          <p className="text-sm text-ink-muted">{formatHistoryDateTime(detail.created_at)}</p>
        </section>

        {result.outcome === 'diseased' && result.detectedDiseases.length > 0 ? (
          <div className="xl:col-span-7 xl:col-start-6 xl:row-start-2">
            <DiseaseInfoCard diseases={result.detectedDiseases} />
          </div>
        ) : null}
      </div>
    </div>
  );
}
