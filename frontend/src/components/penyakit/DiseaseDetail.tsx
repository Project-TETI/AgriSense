'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowLeft, Leaf } from 'lucide-react';
import { copy } from '@/lib/copy/id';
import { categoryOf } from '@/lib/diseaseCategory';
import { diseaseImageSrc } from '@/lib/diseaseImage';
import { routes } from '@/config/routes';
import type { Disease } from '@/types/disease';

interface DiseaseDetailProps {
  disease: Disease;
}

/** Pisahkan recommendation menjadi daftar langkah bernomor. */
function parseSteps(raw: string): string[] {
  return raw
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
}

export function DiseaseDetail({ disease }: DiseaseDetailProps) {
  const cat = categoryOf(disease.class_name);
  const steps = parseSteps(disease.recommendation);
  const imageSrc = diseaseImageSrc(disease.plant.name, disease.class_name);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  return (
    <div className="space-y-6">
      {/* Back link */}
      <Link
        href={routes.penyakit}
        className="inline-flex min-h-touch items-center gap-2 text-sm font-semibold text-brand-700 hover:text-brand-800"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        {copy.penyakit.backToList}
      </Link>

      <div className="grid gap-6 xl:grid-cols-2">
        <div className="glass-1 relative flex aspect-[16/10] items-center justify-center overflow-hidden rounded-card bg-brand-100">
          {failedSrc !== imageSrc ? (
            <Image
              src={imageSrc}
              alt={disease.display_name}
              fill
              sizes="(min-width: 1280px) 50vw, 100vw"
              className="object-cover"
              onError={() => setFailedSrc(imageSrc)}
            />
          ) : (
            <Leaf className="h-16 w-16 text-brand-400" aria-hidden="true" />
          )}
        </div>

        {/* Right: info */}
        <div className="space-y-4">
          {/* Title + category */}
          <div className="space-y-2">
            <span className="inline-block rounded-pill bg-brand-100 px-3 py-0.5 text-sm font-semibold text-brand-700">
              {cat}
            </span>
            <h1 className="text-xl font-bold tracking-tight text-ink">
              {disease.display_name}
            </h1>
          </div>

          {/* Symptoms card */}
          {disease.symptoms ? (
            <section className="glass-1 space-y-2 rounded-card p-6">
              <h2 className="text-title font-bold text-ink">{copy.penyakit.sectionSymptoms}</h2>
              <p className="text-base text-ink-muted">{disease.symptoms}</p>
            </section>
          ) : null}

          {/* Cause card */}
          <section className="glass-1 space-y-2 rounded-card p-6">
            <h2 className="text-title font-bold text-ink">{copy.penyakit.sectionCause}</h2>
            <p className="text-sm text-ink-muted">{disease.cause}</p>
          </section>

          {/* Recommendation card */}
          {steps.length > 0 ? (
            <section className="glass-1 space-y-2 rounded-card p-6">
              <h2 className="text-title font-bold text-ink">
                {copy.penyakit.sectionRecommendation}
              </h2>
              <ol className="list-decimal space-y-1 pl-5 text-base text-ink-muted">
                {steps.map((step, i) => (
                  <li key={i}>{step}</li>
                ))}
              </ol>
            </section>
          ) : null}
        </div>
      </div>
    </div>
  );
}
