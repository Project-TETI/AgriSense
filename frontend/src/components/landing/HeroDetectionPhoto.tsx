'use client';

import type { CSSProperties } from 'react';
import Image from 'next/image';
import { heroDetections, heroPhoto, heroPhotoMotion } from '@/config/landing';
import { detectionFrameStyle, relativeBoxStyle } from '@/lib/landing-detection';
import { DetectionBoxVisual } from '@/components/landing/DetectionBoxVisual';
import { ScanSweep } from '@/components/landing/ScanSweep';
import { copy, fillCopy } from '@/lib/copy/id';
import { formatConfidence } from '@/lib/format';
import { useInView } from '@/hooks/useInView';
import { useDetectionHighlight } from '@/hooks/useDetectionHighlight';

/**
 * Foto hero dengan kotak deteksi contoh, digambar seperti hasil Periksa: kotak
 * bergaris warna status dan label "nama + persen" di kiri atas kotak. Kotak
 * memakai persen dari ukuran foto sehingga ikut menyusut/membesar.
 */
export function HeroDetectionPhoto() {
  const texts = copy.landing.heroPhoto;
  const [frameRef, inView] = useInView<HTMLDivElement>(heroPhotoMotion.inViewThreshold);
  const { activeId, bind } = useDetectionHighlight();

  const frameStyle = detectionFrameStyle(heroPhoto, heroPhotoMotion);

  return (
    <figure className="w-full lg:ml-auto lg:max-w-md">
      <div
        ref={frameRef}
        className={`hero-detect relative w-full overflow-hidden rounded-card bg-brand-100 ${inView ? 'is-revealed' : ''}`}
        style={frameStyle}
      >
        <Image
          src={heroPhoto.src}
          alt={texts.alt}
          fill
          priority
          sizes="(min-width: 1024px) 28rem, 100vw"
          className="object-cover"
        />

        <ScanSweep />

        {heroDetections.map((detection, index) => {
          const name = texts.diseases[detection.labelKey];
          const percent = formatConfidence(detection.confidence);
          const isActive = activeId === detection.id;

          return (
            <button
              key={detection.id}
              type="button"
              data-detection-id={detection.id}
              aria-pressed={isActive}
              aria-label={fillCopy(texts.boxLabel, { name, percent })}
              {...bind(detection.id)}
              className="hero-box absolute rounded"
              style={{ ...relativeBoxStyle(detection.box), '--hero-box-index': index } as CSSProperties}
            >
              <DetectionBoxVisual
                detection={detection}
                active={isActive}
                dimmed={activeId !== null && !isActive}
              />
            </button>
          );
        })}
      </div>

      <figcaption className="mt-3 text-sm text-ink-muted">
        <span className="block font-semibold text-ink">{texts.captionTitle}</span>
        {texts.captionBody}
      </figcaption>
    </figure>
  );
}
