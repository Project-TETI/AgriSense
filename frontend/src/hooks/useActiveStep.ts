'use client';

import { useCallback, useState, type PointerEvent } from 'react';

/**
 * Langkah aktif yang dipilih pengguna: hover mouse, fokus keyboard, atau
 * ketuk/klik. Tidak berganti sendiri; bawaan langkah pertama, dan pilihan
 * terakhir tetap aktif saat pointer keluar.
 */
export function useActiveStep() {
  const [activeIndex, setActiveIndex] = useState(0);

  const bind = useCallback(
    (index: number) => ({
      onPointerEnter: (event: PointerEvent<HTMLElement>) => {
        if (event.pointerType === 'mouse') setActiveIndex(index);
      },
      onFocus: () => setActiveIndex(index),
      onClick: () => setActiveIndex(index),
    }),
    [],
  );

  return { activeIndex, bind };
}
