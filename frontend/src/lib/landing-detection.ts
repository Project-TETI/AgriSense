import type { CSSProperties } from 'react';
import type { HeroDetection } from '@/config/landing';

const pct = (value: number) => `${(value * 100).toFixed(2)}%`;

/** Posisi kotak dalam persen ukuran foto, sehingga ikut menyusut/membesar. */
export function relativeBoxStyle(box: HeroDetection['box']): CSSProperties {
  return { left: pct(box.x), top: pct(box.y), width: pct(box.w), height: pct(box.h) };
}

/** Rasio bingkai foto contoh + variabel durasi animasi pindai/kotak (dari config). */
export function detectionFrameStyle(
  photo: { width: number; height: number },
  motion: { scanMs: number; boxMs: number; staggerMs: number },
): CSSProperties {
  return {
    aspectRatio: `${photo.width} / ${photo.height}`,
    '--hero-scan-duration': `${motion.scanMs}ms`,
    '--hero-box-duration': `${motion.boxMs}ms`,
    '--hero-box-stagger': `${motion.staggerMs}ms`,
  } as CSSProperties;
}
