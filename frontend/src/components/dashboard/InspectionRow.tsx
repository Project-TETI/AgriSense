import Link from 'next/link';
import Image from 'next/image';
import { ChevronRight } from 'lucide-react';
import { copy } from '@/lib/copy/id';
import { formatDateTime } from '@/lib/format';
import { diseaseLabelOf, presentationOf } from '@/lib/inspection-status';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { ConfidenceMeter } from '@/components/ui/ConfidenceMeter';
import type { Inspection } from '@/types/inspection';

interface InspectionRowProps {
  inspection: Inspection;
}

/** Kolom tetap di >=640px agar badge & bar sejajar antarbaris; menumpuk di bawahnya. */
export function InspectionRow({ inspection }: InspectionRowProps) {
  const presentation = presentationOf(inspection);
  const diseaseLabel = diseaseLabelOf(inspection) ?? presentation.label;

  return (
    <li>
      <Link
        href={`/riwayat/${inspection.id}`}
        className="glass-2 inspection-grid rounded-card p-3 transition-[transform,box-shadow,border-color] hover:-translate-y-px hover:border-brand-300 hover:shadow-2 focus-visible:-translate-y-px focus-visible:border-brand-300 focus-visible:shadow-2"
      >
        <Image
          src={inspection.thumbnail_url}
          alt={`Foto daun ${inspection.crop_name}`}
          width={56}
          height={56}
          sizes="56px"
          loading="lazy"
          className="inspection-photo h-14 w-14 rounded-card object-cover"
        />

        <div className="inspection-text min-w-0">
          <h3 className="truncate text-base font-semibold text-ink">{inspection.crop_name}</h3>
          <p className="truncate text-sm text-ink">{diseaseLabel}</p>
          <p className="text-sm text-ink-muted">{formatDateTime(inspection.created_at)}</p>
        </div>

        <div className="inspection-meta">
          <span className="inspection-badge">
            <StatusBadge presentation={presentation} />
          </span>
          <span className="inspection-meter min-w-0 flex-1 sm:flex-none">
            <ConfidenceMeter score={inspection.confidence_score} />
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
