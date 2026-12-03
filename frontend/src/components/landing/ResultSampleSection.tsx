'use client';

import { useMemo, type CSSProperties } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { resultSample, revealMotion } from '@/config/landing';
import { routes } from '@/config/routes';
import { copy } from '@/lib/copy/id';
import { landingResultSample } from '@/lib/landing-result-sample';
import { useInView } from '@/hooks/useInView';
import { ResultStatusCard } from '@/components/periksa/ResultStatusCard';
import { DiseaseInfoCard } from '@/components/periksa/DiseaseInfoCard';

/** Kartu contoh tidak menampilkan tombol coba lagi (hanya muncul pada "Belum pasti"). */
const noop = () => undefined;

/**
 * Isi section "Transparansi hasil": foto contoh di kiri, kartu hasil dari
 * komponen yang sama dengan Periksa/Riwayat di kanan (dipakai tanpa diubah).
 */
export function ResultSampleSection() {
  const texts = copy.landing.resultSample;
  const result = useMemo(() => landingResultSample(), []);
  const [rootRef, inView] = useInView<HTMLDivElement>(revealMotion.inViewThreshold);

  const rootStyle = {
    '--reveal-duration': `${revealMotion.durationMs}ms`,
    '--reveal-stagger': `${revealMotion.staggerMs}ms`,
  } as CSSProperties;

  return (
    <div
      ref={rootRef}
      style={rootStyle}
      className={`reveal-on-view mt-8 grid items-start gap-6 md:grid-cols-2 md:gap-8 lg:gap-12 ${inView ? 'is-revealed' : ''}`}
    >
      <figure className="reveal-item min-w-0" style={{ '--reveal-index': 0 } as CSSProperties}>
        <div
          className="relative w-full overflow-hidden rounded-card bg-brand-100"
          style={{ aspectRatio: `${resultSample.photo.width} / ${resultSample.photo.height}` }}
        >
          <Image
            src={resultSample.photo.src}
            alt={texts.photoAlt}
            fill
            sizes="(min-width: 768px) 50vw, 100vw"
            className="object-cover"
          />
        </div>
        <figcaption className="mt-3 text-sm text-ink-muted">{texts.caption}</figcaption>
      </figure>

      <div className="reveal-item min-w-0 space-y-4" style={{ '--reveal-index': 1 } as CSSProperties}>
        <ResultStatusCard result={result} onRetry={noop} />
        <DiseaseInfoCard diseases={result.detectedDiseases} />
        <Link
          href={routes.penyakit}
          className="inline-flex min-h-touch items-center gap-2 text-sm font-bold text-brand-700 hover:underline"
        >
          {texts.learnMore}
          <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}
