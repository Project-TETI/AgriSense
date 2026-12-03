'use client';

import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ChevronRight, Leaf } from 'lucide-react';
import { routes } from '@/config/routes';
import { copy } from '@/lib/copy/id';
import { formatConfidence, formatDateTimeShort } from '@/lib/format';
import { presentationForHistory } from '@/lib/inspection-status';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { ConfidenceMeter } from '@/components/ui/ConfidenceMeter';
import type { DashboardInspection } from '@/types/inspection';

interface InspectionRowProps {
  inspection: DashboardInspection;
}

interface InspectionPhotoProps {
  src: string;
  plantName: string;
}

function InspectionPhoto({ src, plantName }: InspectionPhotoProps) {
  const [failed, setFailed] = useState(!src);

  return (
    <span className="inspection-photo relative flex h-14 w-14 items-center justify-center overflow-hidden rounded-card bg-brand-100">
      {!failed ? (
        <Image
          src={src}
          alt={`Foto daun ${plantName}`}
          width={56}
          height={56}
          sizes="56px"
          loading="lazy"
          unoptimized
          className="h-14 w-14 rounded-card object-cover"
          onError={() => setFailed(true)}
        />
      ) : (
        <Leaf className="h-6 w-6 text-brand-400" aria-hidden="true" />
      )}
    </span>
  );
}

/** Satu baris flex: foto | teks | badge + persen (+ batang) | panah. */
export function InspectionRow({ inspection }: InspectionRowProps) {
  const presentation = presentationForHistory(inspection.status);

  return (
    <li className="inspection-row">
      <Link
        href={routes.riwayatDetail(inspection.id)}
        className="glass-2 inspection-grid min-h-row gap-3 rounded-card p-3 transition-[transform,box-shadow,border-color] hover:-translate-y-px hover:border-brand-300 hover:shadow-2 focus-visible:-translate-y-px focus-visible:border-brand-300 focus-visible:shadow-2"
      >
        <InspectionPhoto
          key={inspection.imageUrl}
          src={inspection.imageUrl}
          plantName={inspection.plantName}
        />

        <div className="inspection-text min-w-0">
          <h3 className="truncate text-base font-semibold text-ink">{inspection.plantName}</h3>
          <p className="truncate text-sm text-ink">{inspection.resultName}</p>
          <p className="whitespace-nowrap text-sm text-ink-muted">
            {formatDateTimeShort(inspection.createdAt)}
          </p>
        </div>

        <div className="inspection-meta flex flex-col gap-1">
          <span className="flex items-center justify-between gap-3">
            <StatusBadge presentation={presentation} />
            <span className="whitespace-nowrap text-sm font-bold tabular-nums text-ink">
              <span className="sr-only">{copy.history.confidence} </span>
              {formatConfidence(inspection.confidenceScore)}
            </span>
          </span>
          <span>
            <ConfidenceMeter score={inspection.confidenceScore} decorative />
          </span>
        </div>

        <span className="inspection-chevron">
          <ChevronRight className="h-5 w-5 text-ink-muted" aria-hidden="true" />
        </span>
        <span className="sr-only">{copy.history.openDetail}</span>
      </Link>
    </li>
  );
}
