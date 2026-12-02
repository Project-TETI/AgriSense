'use client';

import Link from 'next/link';
import Image from 'next/image';
import { copy } from '@/lib/copy/id';
import { Panel } from '@/components/ui/Panel';
import { PanelLink } from '@/components/ui/PanelLink';
import { ErrorState } from '@/components/dashboard/ErrorState';
import { Skeleton, SkeletonRegion } from '@/components/ui/Skeleton';
import { DISEASE_GUIDE_LIMIT, useDiseaseGuides } from '@/hooks/useDashboardCards';
import type { DiseaseGuide } from '@/types/inspection';

const LIST_CLASS =
  'no-scrollbar -mx-1 flex snap-x snap-mandatory gap-4 overflow-x-auto px-1 pb-1 md:mx-0 md:grid md:grid-cols-3 md:overflow-visible md:px-0';
const ITEM_CLASS = 'w-[76%] shrink-0 snap-start md:w-auto';
const CARD_CLASS = 'edu-card glass-2 flex h-full flex-col gap-3 rounded-card p-3';
const SKELETON_CARDS = Array.from({ length: DISEASE_GUIDE_LIMIT }, (_, card) => card);

function GuideListSkeleton() {
  return (
    <SkeletonRegion>
      <ul className={LIST_CLASS}>
        {SKELETON_CARDS.map((card) => (
          <li key={card} className={ITEM_CLASS}>
            <div className={CARD_CLASS}>
              <Skeleton className="edu-media aspect-[16/10] w-full rounded-card" />
              <Skeleton className="h-5 w-2/3 rounded-pill" />
              <Skeleton className="h-4 w-full rounded-pill" />
              <Skeleton className="h-4 w-4/5 rounded-pill" />
            </div>
          </li>
        ))}
      </ul>
    </SkeletonRegion>
  );
}

/** <768px: scroll horizontal dengan snap. >=768px: grid 3 kolom. */
function GuideList({ guides }: { guides: DiseaseGuide[] }) {
  return (
    <ul className={LIST_CLASS}>
      {guides.map((guide) => (
        <li key={guide.id} className={ITEM_CLASS}>
          <Link
            href={`/penyakit/${guide.id}`}
            className={`${CARD_CLASS} transition-[transform,box-shadow] hover:-translate-y-px hover:shadow-2 focus-visible:-translate-y-px focus-visible:shadow-2`}
          >
            <span className="edu-media relative block aspect-[16/10] w-full overflow-hidden rounded-card">
              <Image
                src={guide.thumbnail_url}
                alt={`Contoh daun dengan ${guide.display_name}`}
                fill
                quality={85}
                sizes="(min-width: 1024px) 360px, 100vw"
                loading="lazy"
                className="object-cover"
              />
            </span>
            <h3 className="text-base font-semibold text-ink">{guide.display_name}</h3>
            <p className="line-clamp-2 text-sm text-ink-muted">{guide.summary}</p>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function DiseaseTips() {
  const { state, data, retry } = useDiseaseGuides();

  return (
    <Panel
      title={copy.diseases.heading}
      titleId="disease-tips-title"
      action={<PanelLink href="/penyakit" label={copy.actions.seeAllDiseases} />}
    >
      {state === 'loading' ? (
        <GuideListSkeleton />
      ) : state === 'error' || data === null ? (
        <div className="flex min-h-48 items-start">
          <ErrorState title={copy.diseases.unavailable} onRetry={retry} />
        </div>
      ) : (
        <GuideList guides={data} />
      )}
    </Panel>
  );
}
