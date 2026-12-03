import type { CSSProperties } from 'react';
import { revealMotion } from '@/config/landing';

/** Variabel CSS durasi dan easing animasi muncul; dipasang sekali di akar landing. */
export const revealRootStyle = {
  '--reveal-duration': `${revealMotion.durationMs}ms`,
  '--reveal-ease': revealMotion.easing,
} as CSSProperties;

/** Style jeda satu item: langkah ke-`step` dengan jarak `staggerMs`, ditambah `offsetMs`. */
export function revealDelay(step: number, staggerMs: number = revealMotion.staggerMs, offsetMs = 0): CSSProperties {
  return { '--reveal-delay': `${offsetMs + step * staggerMs}ms` } as CSSProperties;
}
