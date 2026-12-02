'use client';

import { useState } from 'react';
import Link from 'next/link';
import { AlertTriangle, CircleCheck, RotateCcw, Clock } from 'lucide-react';
import { copy } from '@/lib/copy/id';
import { mainNav } from '@/config/nav';
import { formatFileSize } from '@/lib/format';
import { ResultStatusCard } from '@/components/periksa/ResultStatusCard';
import { DiseaseInfoCard } from '@/components/periksa/DiseaseInfoCard';
import { DetectionImagePreview } from '@/components/periksa/DetectionImagePreview';
import type { InspectionResult } from '@/types/inspection';

interface ResultViewProps {
  result: InspectionResult;
  previewUrl: string;
  fileName: string;
  fileSize: number;
  onRetry: () => void;
}

const historyHref = mainNav.find((item) => item.id === 'history')?.href ?? '/';

export function ResultView({ result, previewUrl, fileName, fileSize, onRetry }: ResultViewProps) {
  const [failedImageUrl, setFailedImageUrl] = useState<string | null>(null);
  const imageSrc =
    result.imageUrl && result.imageUrl !== failedImageUrl ? result.imageUrl : previewUrl;

  return (
    <div className="grid grid-cols-1 items-stretch gap-5 xl:grid-cols-12">
      <div className="space-y-4 xl:col-span-7 xl:col-start-6 xl:row-start-1">
        <ResultStatusCard result={result} onRetry={onRetry} />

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

      <div className="glass-1 flex flex-col gap-3 rounded-card p-4 md:p-5 xl:col-span-5 xl:col-start-1 xl:row-span-2 xl:row-start-1">
        <DetectionImagePreview
          src={imageSrc}
          alt={copy.periksa.preview.alt}
          detections={result.detections}
          imageWidth={result.metadata?.imageWidth}
          imageHeight={result.metadata?.imageHeight}
          onError={() => {
            if (result.imageUrl) setFailedImageUrl(result.imageUrl);
          }}
        />
        <p className="truncate text-sm text-ink-muted">
          {fileName} &middot; {formatFileSize(fileSize)}
        </p>
      </div>

      {result.outcome === 'diseased' && result.detectedDiseases.length > 0 ? (
        <div className="xl:col-span-7 xl:col-start-6 xl:row-start-2">
          <DiseaseInfoCard diseases={result.detectedDiseases} />
        </div>
      ) : null}

      <div className="flex flex-col gap-3 xl:col-span-12 xl:row-start-3">
        <p className="flex items-center gap-2 text-sm text-ink-muted">
          <CircleCheck className="h-5 w-5 shrink-0 text-status-healthy" aria-hidden="true" />
          {copy.periksa.result.saved}
        </p>

        {result.outcome === 'uncertain' ? null : (
          <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center">
            <button type="button" onClick={onRetry} className="btn-primary h-control px-6 text-base">
              <RotateCcw className="h-5 w-5 shrink-0" aria-hidden="true" />
              {copy.periksa.result.again}
            </button>
            <Link href={historyHref} className="btn-secondary h-control px-6 text-base">
              <Clock className="h-5 w-5 shrink-0" aria-hidden="true" />
              {copy.periksa.result.history}
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
