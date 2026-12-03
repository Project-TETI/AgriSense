'use client';

import { useEffect, useRef, useState, type RefObject } from 'react';

/**
 * true setelah halaman digulir melewati penanda di puncak dokumen. Penanda adalah
 * elemen setinggi ambang yang diletakkan di atas halaman; IntersectionObserver
 * melapor saat ia keluar dari viewport, jadi tidak perlu pendengar scroll.
 */
export function useScrolled<T extends HTMLElement>(): [RefObject<T>, boolean] {
  const sentinelRef = useRef<T>(null);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(([entry]) => {
      setScrolled(!entry.isIntersecting);
    });
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, []);

  return [sentinelRef, scrolled];
}
