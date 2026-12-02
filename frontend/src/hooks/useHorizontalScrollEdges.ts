'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

interface ScrollEdges {
  /** Masih ada isi di sisi kiri yang bisa digeser. */
  canScrollStart: boolean;
  /** Masih ada isi di sisi kanan yang bisa digeser. */
  canScrollEnd: boolean;
}

const EDGE_TOLERANCE = 1;

/** Memantau posisi geser sebuah baris horizontal agar fade tepi hanya muncul bila perlu. */
export function useHorizontalScrollEdges<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [edges, setEdges] = useState<ScrollEdges>({ canScrollStart: false, canScrollEnd: false });

  const measure = useCallback(() => {
    const node = ref.current;
    if (!node) return;
    const maxScroll = node.scrollWidth - node.clientWidth;
    setEdges({
      canScrollStart: node.scrollLeft > EDGE_TOLERANCE,
      canScrollEnd: maxScroll > EDGE_TOLERANCE && node.scrollLeft < maxScroll - EDGE_TOLERANCE,
    });
  }, []);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    measure();
    node.addEventListener('scroll', measure, { passive: true });
    const observer = new ResizeObserver(measure);
    observer.observe(node);

    return () => {
      node.removeEventListener('scroll', measure);
      observer.disconnect();
    };
  }, [measure]);

  return { ref, measure, ...edges };
}
