'use client';

import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ChevronRight, Leaf } from 'lucide-react';
import { copy } from '@/lib/copy/id';
import { categoryOf } from '@/lib/diseaseCategory';
import { diseaseImageSrc } from '@/lib/diseaseImage';
import { routes } from '@/config/routes';
import type { Disease } from '@/types/disease';

export type DiseaseCardVariant = 'feature' | 'row';

interface DiseaseCardProps {
  disease: Disease;
  variant?: DiseaseCardVariant;
  priority?: boolean;
}

/** Chip kategori varian baris: satu warna netral-brand untuk semua kategori. */
const CHIP_INLINE =
  'inline-flex rounded-pill bg-brand-100 px-2.5 py-0.5 text-sm font-semibold text-brand-700';

export function DiseaseCard({ disease, variant = 'feature', priority = false }: DiseaseCardProps) {
  const category = categoryOf(disease.class_name);
  const imageSrc = diseaseImageSrc(disease.plant.name, disease.class_name);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const showImage = failedSrc !== imageSrc;
  const href = routes.penyakitDetail(disease.plant.name, disease.class_name);

  if (variant === 'row') {
    return (
      <Link
        href={href}
        className="glass-2 group flex min-h-row items-center gap-3 rounded-card p-3 transition-[transform,box-shadow,border-color] hover:border-brand-300 hover:shadow-2 focus-visible:border-brand-300 focus-visible:shadow-2 motion-safe:hover:-translate-y-px motion-safe:focus-visible:-translate-y-px"
      >
        <span className="relative block h-14 w-14 shrink-0 overflow-hidden rounded-card bg-brand-100">
          {showImage ? (
            <Image
              src={imageSrc}
              alt={disease.display_name}
              fill
              sizes="56px"
              className="object-cover"
              onError={() => setFailedSrc(imageSrc)}
            />
          ) : (
            <span className="absolute inset-0 flex items-center justify-center">
              <Leaf className="h-6 w-6 text-brand-400" aria-hidden="true" />
            </span>
          )}
        </span>

        <span className="min-w-0 flex-1">
          <span className="block line-clamp-2 text-base font-semibold text-ink">
            {disease.display_name}
          </span>
          <span className={`mt-1 ${CHIP_INLINE}`}>{category}</span>
          <span className="mt-1 block line-clamp-2 text-sm text-ink-muted">
            {disease.description}
          </span>
        </span>

        <ChevronRight className="h-5 w-5 shrink-0 text-ink-muted" aria-hidden="true" />
      </Link>
    );
  }

  return (
    <Link
      href={href}
      className="edu-card glass-1 group flex h-full flex-col overflow-hidden rounded-card transition-[transform,box-shadow] hover:shadow-2 focus-visible:shadow-2 motion-safe:hover:-translate-y-px motion-safe:focus-visible:-translate-y-px"
    >
      <span className="edu-media relative block aspect-[16/10] w-full overflow-hidden bg-brand-100">
        {showImage ? (
          <Image
            src={imageSrc}
            alt={disease.display_name}
            fill
            sizes="(min-width: 1280px) 33vw, (min-width: 768px) 50vw, 100vw"
            className="object-cover"
            priority={priority}
            onError={() => setFailedSrc(imageSrc)}
          />
        ) : (
          <span className="absolute inset-0 flex items-center justify-center">
            <Leaf className="h-10 w-10 text-brand-400" aria-hidden="true" />
          </span>
        )}
      </span>

      <span className="flex flex-1 flex-col gap-2 p-4">
        <span className="block line-clamp-2 text-base font-bold text-ink">
          {disease.display_name}
        </span>
        {disease.cause ? (
          <span className="block line-clamp-1 text-sm italic text-ink-muted">{disease.cause}</span>
        ) : null}
        <span className="block line-clamp-3 flex-1 text-base text-ink-muted">
          {disease.description}
        </span>
        <span className="mt-auto inline-flex min-h-touch items-center justify-end gap-1 pt-2 text-sm font-semibold text-brand-700">
          {copy.penyakit.viewDetail}
          <ChevronRight
            className="h-4 w-4 transition-transform motion-safe:group-hover:translate-x-0.5 motion-safe:group-focus-visible:translate-x-0.5"
            aria-hidden="true"
          />
        </span>
      </span>
    </Link>
  );
}
