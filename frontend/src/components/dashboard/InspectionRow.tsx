'use client';

import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ChevronRight, Leaf } from 'lucide-react';
import { copy } from '@/lib/copy/id';
import { formatDateTime } from '@/lib/format';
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

/** Kolom tetap di >=640px agar badge & bar sejajar antarbaris; menumpuk di bawahnya. */
export function InspectionRow({ inspection }: InspectionRowProps) {
  const presentation = presentationForHistory(inspection.status);

  return (
    <li>
      <Link
        href={`/riwayat/${inspection.id}`}
        className="glass-2 inspection-grid rounded-card p-3 transition-[transform,box-shadow,border-color] hover:-translate-y-px hover:border-brand-300 hover:shadow-2 focus-visible:-translate-y-px focus-visible:border-brand-300 focus-visible:shadow-2"
      >
        <InspectionPhoto
          key={inspection.imageUrl}
          src={inspection.imageUrl}
          plantName={inspection.plantName}
        />

        <div className="inspection-text min-w-0">
          <h3 className="truncate text-base font-semibold text-ink">{inspection.plantName}</h3>
          <p className="truncate text-sm text-ink">{inspection.resultName}</p>
          <p className="text-sm text-ink-muted">{formatDateTime(inspection.createdAt)}</p>
        </div>

        <div className="inspection-meta">
          <span className="inspection-badge">
            <StatusBadge presentation={presentation} />
          </span>
          <span className="inspection-meter min-w-0 flex-1 sm:flex-none">
            <ConfidenceMeter score={inspection.confidenceScore} />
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
