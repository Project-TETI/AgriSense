'use client';

import type { CSSProperties, ReactNode } from 'react';
import Image from 'next/image';
import { heroDetections, heroLeafArea, heroPhoto, heroPhotoMotion, photoSteps } from '@/config/landing';
import { copy } from '@/lib/copy/id';
import { detectionFrameStyle, relativeBoxStyle } from '@/lib/landing-detection';
import { useActiveStep } from '@/hooks/useActiveStep';
import { DetectionBoxVisual } from '@/components/landing/DetectionBoxVisual';
import { ScanSweep } from '@/components/landing/ScanSweep';

interface PhotoStepsSectionProps {
  /** Kelas kontainer halaman (sama dengan navbar/hero). */
  containerClassName: string;
  /** Judul + paragraf section. */
  intro: ReactNode;
  /** Tombol CTA yang sudah ada. */
  cta: ReactNode;
}

const CORNERS = [
  'left-0 top-0 border-l-2 border-t-2 rounded-tl',
  'right-0 top-0 border-r-2 border-t-2 rounded-tr',
  'bottom-0 left-0 border-b-2 border-l-2 rounded-bl',
  'bottom-0 right-0 border-b-2 border-r-2 rounded-br',
];

/**
 * Section "Cukup gunakan foto daun": daftar langkah mengendalikan foto contoh.
 * Unggah = tanda sudut di area daun, Analisis = garis pindai + kotak muncul,
 * Hasil = kotak + chip nama penyakit dan keyakinan. Kotak memakai data dan
 * gambar yang sama dengan hero.
 */
export function PhotoStepsSection({ containerClassName, intro, cta }: PhotoStepsSectionProps) {
  const texts = copy.landing.howItWorks;
  const { activeIndex, bind } = useActiveStep();
  const step = photoSteps[activeIndex];
  const visuals = step.visuals;

  const frameStyle = detectionFrameStyle(heroPhoto, heroPhotoMotion);

  return (
    <div
      className={`${containerClassName} grid items-start gap-6 pb-14 md:grid-cols-2 md:gap-x-12 md:gap-y-6 lg:pb-20`}
    >
      <div className="min-w-0 md:col-start-2 md:row-start-1 md:self-end">{intro}</div>

      <figure className="min-w-0 md:col-start-1 md:row-span-2 md:row-start-1 md:self-center">
        <div
          data-step={step.key}
          className={`relative w-full overflow-hidden rounded-card bg-brand-100 ${
            visuals.scan ? 'hero-detect is-revealed' : ''
          }`}
          style={frameStyle}
        >
          <Image
            src={heroPhoto.src}
            alt={copy.landing.heroPhoto.alt}
            fill
            sizes="(min-width: 768px) 50vw, 100vw"
            className="object-cover"
          />

          {visuals.cornerMarks ? (
            <span aria-hidden="true" className="pointer-events-none absolute" style={relativeBoxStyle(heroLeafArea)}>
              {CORNERS.map((corner) => (
                <span key={corner} className={`absolute h-6 w-6 border-white drop-shadow ${corner}`} />
              ))}
            </span>
          ) : null}

          {visuals.scan ? (
            <ScanSweep key={`scan-${step.key}`} />
          ) : null}

          {visuals.boxes
            ? heroDetections.map((detection, index) => (
                <span
                  key={detection.id}
                  aria-hidden="true"
                  className="hero-box pointer-events-none absolute rounded"
                  style={{ ...relativeBoxStyle(detection.box), '--hero-box-index': index } as CSSProperties}
                >
                  <DetectionBoxVisual detection={detection} showLabel={visuals.labels} />
                </span>
              ))
            : null}
        </div>
        <figcaption className="mt-3 text-sm text-ink-muted">{texts.caption}</figcaption>
      </figure>

      <div className="min-w-0 md:col-start-2 md:row-start-2 md:self-start">
        <ol aria-label={texts.stepsLabel} className="divide-y divide-line border-y border-line">
          {photoSteps.map((item, index) => {
            const isActive = index === activeIndex;
            return (
              <li key={item.key}>
                <button
                  type="button"
                  aria-current={isActive ? 'step' : undefined}
                  {...bind(index)}
                  className={`flex min-h-touch w-full items-center gap-3 py-3 text-left text-base transition-colors hover:text-ink motion-reduce:transition-none ${
                    isActive ? 'font-bold text-ink' : 'font-semibold text-ink-muted'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-pill border text-sm font-bold ${
                      isActive ? 'border-brand-700 bg-brand-700 text-white' : 'border-brand-300 bg-white text-brand-700'
                    }`}
                  >
                    {index + 1}
                  </span>
                  <span className="min-w-0 flex-1 break-words">{texts.steps[item.key]}</span>
                </button>
              </li>
            );
          })}
        </ol>
        <div className="mt-6">{cta}</div>
      </div>
    </div>
  );
}
