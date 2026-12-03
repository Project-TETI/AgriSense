'use client';

import { useEffect, useRef, useState, type RefObject } from 'react';

/**
 * true sekali saja saat elemen masuk viewport (lalu berhenti mengamati).
 * Tanpa IntersectionObserver langsung dianggap terlihat.
 */
export function useInView<T extends HTMLElement>(threshold: number): [RefObject<T>, boolean] {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setInView(true);
        observer.disconnect();
      },
      { threshold },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [threshold]);

  return [ref, inView];
}
