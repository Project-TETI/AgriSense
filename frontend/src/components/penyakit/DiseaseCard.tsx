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

interface DiseaseCardProps {
  disease: Disease;
  priority?: boolean;
}

export function DiseaseCard({ disease, priority = false }: DiseaseCardProps) {
  const cat = categoryOf(disease.class_name);
  const imageSrc = diseaseImageSrc(disease.plant.name, disease.class_name);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  return (
    <Link
      href={routes.penyakitDetail(disease.plant.name, disease.class_name)}
      className="edu-card glass-1 flex h-full flex-col rounded-card transition-[transform,box-shadow] hover:-translate-y-px hover:shadow-2 focus-visible:-translate-y-px focus-visible:shadow-2"
    >
      <span className="edu-media relative block aspect-[16/10] w-full overflow-hidden rounded-t-card bg-brand-100">
        {failedSrc !== imageSrc ? (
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
        {/* Category pill */}
        <span className="self-start rounded-pill bg-brand-100 px-3 py-0.5 text-sm font-semibold text-brand-700">
          {cat}
        </span>

        {/* Title */}
        <span className="text-base font-bold text-ink">{disease.display_name}</span>

        {/* Description */}
        <span className="line-clamp-3 flex-1 text-base text-ink-muted">
          {disease.description}
        </span>

        {/* Footer CTA */}
        <span className="mt-auto inline-flex min-h-touch items-center gap-1 pt-2 text-sm font-semibold text-brand-700">
          {copy.penyakit.viewDetail}
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </span>
      </span>
    </Link>
  );
}
