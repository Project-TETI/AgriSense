'use client';

import { useEffect, useRef, useState, type RefObject } from 'react';

type InViewCallback = (entry: IntersectionObserverEntry) => void;

/**
 * Satu IntersectionObserver bersama per ambang. Setiap elemen didaftarkan dengan
 * callback-nya sendiri dan dilepas setelah terlihat sekali.
 */
const sharedObservers = new Map<number, { observer: IntersectionObserver; callbacks: Map<Element, InViewCallback> }>();

function observe(node: Element, threshold: number, callback: InViewCallback): () => void {
  let shared = sharedObservers.get(threshold);
  if (!shared) {
    const callbacks = new Map<Element, InViewCallback>();
    const observer = new IntersectionObserver(
      (entries) => entries.forEach((entry) => callbacks.get(entry.target)?.(entry)),
      { threshold },
    );
    shared = { observer, callbacks };
    sharedObservers.set(threshold, shared);
  }
  shared.callbacks.set(node, callback);
  shared.observer.observe(node);

  const current = shared;
  let stopped = false;
  return () => {
    if (stopped) return;
    stopped = true;
    current.observer.unobserve(node);
    current.callbacks.delete(node);
    if (current.callbacks.size === 0) {
      current.observer.disconnect();
      if (sharedObservers.get(threshold) === current) sharedObservers.delete(threshold);
    }
  };
}

/**
 * true sekali saja saat elemen masuk viewport (lalu berhenti mengamati).
 * Tanpa IntersectionObserver langsung dianggap terlihat.
 *
 * Nilai ketiga: apakah elemen sudah terlihat pada pengamatan pertama (saat halaman
 * dimuat/dihidrasi); null sebelum pengamatan pertama.
 */
export function useInView<T extends HTMLElement>(
  threshold: number,
): [RefObject<T>, boolean, boolean | null] {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(false);
  const [visibleOnLoad, setVisibleOnLoad] = useState<boolean | null>(null);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (typeof IntersectionObserver === 'undefined') {
      setVisibleOnLoad(true);
      setInView(true);
      return;
    }

    let first = true;
    const stop = observe(node, threshold, (entry) => {
      if (first) {
        first = false;
        setVisibleOnLoad(entry.isIntersecting);
      }
      if (!entry.isIntersecting) return;
      setInView(true);
      stop();
    });
    return stop;
  }, [threshold]);

  return [ref, inView, visibleOnLoad];
}
