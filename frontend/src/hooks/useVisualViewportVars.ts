'use client';

import { useEffect, type RefObject } from 'react';

/**
 * Selama aktif, tulis tinggi dan offset atas area yang benar-benar terlihat
 * (window.visualViewport) ke variabel CSS --vv-height dan --vv-top pada elemen.
 * Dipakai lembar dialog HP agar footer tidak tertutup bilah browser atau
 * keyboard layar. Tanpa visualViewport, variabel tidak diisi (CSS memakai 100dvh).
 */
export function useVisualViewportVars<T extends HTMLElement>(ref: RefObject<T>, enabled: boolean): void {
  useEffect(() => {
    const node = ref.current;
    const viewport = typeof window === 'undefined' ? null : window.visualViewport;
    if (!enabled || !node || !viewport) return;

    const update = () => {
      node.style.setProperty('--vv-height', `${viewport.height}px`);
      node.style.setProperty('--vv-top', `${viewport.offsetTop}px`);
    };
    update();
    viewport.addEventListener('resize', update);
    viewport.addEventListener('scroll', update);
    return () => {
      viewport.removeEventListener('resize', update);
      viewport.removeEventListener('scroll', update);
      node.style.removeProperty('--vv-height');
      node.style.removeProperty('--vv-top');
    };
  }, [ref, enabled]);
}
