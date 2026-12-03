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

/** Kartu contoh tidak menampilkan tombol coba lagi (hanya muncul pada "Belum pasti"). */
const noop = () => undefined;

/**
 * Isi section "Transparansi hasil": foto contoh di kiri, kartu hasil yang sama
 * dengan Periksa/Riwayat di kanan (status + tingkat yakin, Gejala, Yang perlu
 * dilakukan).
 *
 * Desktop: grid dua kolom; sel foto tanpa rasio (md:aspect-auto) dan tanpa isi
 * dalam alur, sehingga tinggi baris = tinggi kartu dan foto (object-cover)
 * meregang mengisinya. Di bawah grid satu baris: caption rata kiri, tautan rata
 * kanan. HP: foto rasio 4/3, kartu, lalu caption dan tautan bertumpuk.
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
      className={`reveal-on-view mt-8 ${inView ? 'is-revealed' : ''}`}
    >
      <div className="grid gap-6 md:grid-cols-2 md:gap-8 lg:gap-12">
        <div
          className="reveal-item relative aspect-[4/3] min-w-0 overflow-hidden rounded-card bg-brand-100 md:aspect-auto md:h-full"
          style={{ '--reveal-index': 0 } as CSSProperties}
        >
          <Image
            src={resultSample.photo.src}
            alt={texts.photoAlt}
            fill
            sizes="(min-width: 768px) 50vw, 100vw"
            className="object-cover"
            style={{ objectPosition: resultSample.photo.focus }}
          />
        </div>

        <div className="reveal-item min-w-0" style={{ '--reveal-index': 1 } as CSSProperties}>
          <ResultStatusCard result={result} onRetry={noop} showSpotCount={false} />
        </div>
      </div>

      <div className="mt-4 flex flex-col items-start gap-2 md:flex-row md:items-center md:justify-between md:gap-6">
        <p className="min-w-0 text-sm text-ink-muted">{texts.caption}</p>
        <Link
          href={routes.penyakit}
          className="inline-flex min-h-touch shrink-0 items-center gap-2 text-sm font-bold text-brand-700 hover:underline"
        >
          {texts.learnMore}
          <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}
