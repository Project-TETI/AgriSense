'use client';

import { copy } from '@/lib/copy/id';
import { routes } from '@/config/routes';
import { diseaseConfig } from '@/config/disease';
import { Panel } from '@/components/ui/Panel';
import { PanelLink } from '@/components/ui/PanelLink';
import { ErrorState } from '@/components/dashboard/ErrorState';
import { SkeletonRegion } from '@/components/ui/Skeleton';
import { DiseaseCard } from '@/components/penyakit/DiseaseCard';
import { DiseaseCardSkeleton } from '@/components/penyakit/DiseaseCardSkeleton';
import { useDiseaseHighlights } from '@/hooks/useDashboardCards';
import type { Disease } from '@/types/disease';

const SKELETON_CARDS = Array.from({ length: diseaseConfig.highlightCount }, (_, card) => card);

/** Kartu sama dengan Info Penyakit; sempit: geser horizontal, lebar: tiga kolom. */
function HighlightList({ diseases }: { diseases: Disease[] }) {
  return (
    <div className="edu-shell">
      <ul className="edu-row no-scrollbar">
        {diseases.map((disease) => (
          <li key={disease.id}>
            <DiseaseCard disease={disease} />
          </li>
        ))}
      </ul>
    </div>
  );
}

function HighlightSkeleton() {
  return (
    <div className="edu-shell">
      <SkeletonRegion>
        <ul className="edu-row no-scrollbar">
          {SKELETON_CARDS.map((card) => (
            <li key={card}>
              <DiseaseCardSkeleton />
            </li>
          ))}
        </ul>
      </SkeletonRegion>
    </div>
  );
}

export function DiseaseTips() {
  const { state, data, retry } = useDiseaseHighlights();

  return (
    <Panel
      title={copy.diseases.heading}
      titleId="disease-tips-title"
      action={<PanelLink href={routes.penyakit} label={copy.actions.seeAllDiseases} />}
    >
      {state === 'loading' ? (
        <HighlightSkeleton />
      ) : state === 'error' || data === null ? (
        <div className="flex min-h-48 items-start">
          <ErrorState title={copy.diseases.unavailable} onRetry={retry} />
        </div>
      ) : (
        <HighlightList diseases={data} />
      )}
    </Panel>
  );
}
