import Link from 'next/link';
import Image from 'next/image';
import { copy } from '@/lib/copy/id';
import { Panel } from '@/components/ui/Panel';
import { PanelLink } from '@/components/ui/PanelLink';
import type { DiseaseGuide } from '@/types/inspection';

interface DiseaseTipsProps {
  guides: DiseaseGuide[];
}

/** <768px: scroll horizontal dengan snap. >=768px: grid 3 kolom. */
export function DiseaseTips({ guides }: DiseaseTipsProps) {
  return (
    <Panel
      title={copy.diseases.heading}
      titleId="disease-tips-title"
      action={<PanelLink href="/penyakit" label={copy.actions.seeAllDiseases} />}
    >
      <ul className="no-scrollbar -mx-1 flex snap-x snap-mandatory gap-4 overflow-x-auto px-1 pb-1 md:mx-0 md:grid md:grid-cols-3 md:overflow-visible md:px-0">
        {guides.map((guide) => (
          <li key={guide.id} className="w-[76%] shrink-0 snap-start md:w-auto">
            <Link
              href={`/penyakit/${guide.id}`}
              className="edu-card glass-2 flex h-full flex-col gap-3 rounded-card p-3 transition-[transform,box-shadow] hover:-translate-y-px hover:shadow-2 focus-visible:-translate-y-px focus-visible:shadow-2"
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
    </Panel>
  );
}
