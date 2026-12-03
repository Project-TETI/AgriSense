'use client';

import { useEffect, useState } from 'react';
import { revealMotion } from '@/config/landing';
import { useInView } from '@/hooks/useInView';

/**
 * - idle: belum diamati (HTML server / tanpa JS): isi tampil apa adanya.
 * - shown: sudah terlihat saat dimuat: langsung tampil, tanpa animasi, tanpa kedip.
 * - armed: di luar layar: disembunyikan (opacity/transform saja, tanpa layout shift).
 * - revealing: masuk layar: animasi berjalan (will-change aktif).
 * - settled: animasi selesai: gaya akhir statis, will-change dilepas.
 */
export type RevealPhase = 'idle' | 'shown' | 'armed' | 'revealing' | 'settled';

/** Item yang dianimasikan; jedanya dari variabel --reveal-delay pada style item. */
export const REVEAL_ITEM_SELECTOR = '.reveal-item';

function maxItemDelayMs(root: HTMLElement): number {
  let max = 0;
  root.querySelectorAll<HTMLElement>(REVEAL_ITEM_SELECTOR).forEach((item) => {
    const delay = Number.parseFloat(item.style.getPropertyValue('--reveal-delay'));
    if (Number.isFinite(delay) && delay > max) max = delay;
  });
  return max;
}

export function useReveal<T extends HTMLElement>() {
  const [ref, inView, visibleOnLoad] = useInView<T>(revealMotion.inViewThreshold);
  const [settled, setSettled] = useState(false);

  const phase: RevealPhase =
    visibleOnLoad === null
      ? 'idle'
      : visibleOnLoad
        ? 'shown'
        : !inView
          ? 'armed'
          : settled
            ? 'settled'
            : 'revealing';

  useEffect(() => {
    if (phase !== 'revealing' || !ref.current) return;
    const timer = window.setTimeout(
      () => setSettled(true),
      maxItemDelayMs(ref.current) + revealMotion.durationMs,
    );
    return () => window.clearTimeout(timer);
  }, [phase, ref]);

  return [ref, phase] as const;
}
