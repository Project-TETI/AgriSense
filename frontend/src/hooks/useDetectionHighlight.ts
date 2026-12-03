'use client';

import { useCallback, useRef, useState, type FocusEvent, type PointerEvent } from 'react';

interface DetectionHandlers {
  onPointerDown: (event: PointerEvent<HTMLElement>) => void;
  onPointerEnter: (event: PointerEvent<HTMLElement>) => void;
  onPointerLeave: (event: PointerEvent<HTMLElement>) => void;
  onFocus: () => void;
  onBlur: (event: FocusEvent<HTMLElement>) => void;
  onClick: () => void;
}

/**
 * Kotak deteksi yang sedang disorot. Mouse: hover. Keyboard: fokus. Sentuh:
 * ketuk untuk menyorot, ketuk lagi untuk melepas (hover sentuh diabaikan).
 */
export function useDetectionHighlight() {
  const [activeId, setActiveId] = useState<string | null>(null);
  /** Jenis pointer terakhir; klik dari sentuhan menjadi sakelar, klik lain hanya menyorot. */
  const lastPointer = useRef<string>('');

  const bind = useCallback(
    (id: string): DetectionHandlers => ({
      onPointerDown: (event) => {
        lastPointer.current = event.pointerType;
      },
      onPointerEnter: (event) => {
        if (event.pointerType === 'mouse') setActiveId(id);
      },
      onPointerLeave: (event) => {
        if (event.pointerType === 'mouse') setActiveId((current) => (current === id ? null : current));
      },
      onFocus: () => {
        // Fokus dari ketukan diurus oleh onClick (sakelar), agar tidak langsung dilepas lagi.
        if (lastPointer.current === 'touch' || lastPointer.current === 'pen') return;
        setActiveId(id);
      },
      onBlur: (event) => {
        const next = event.relatedTarget;
        if (next instanceof HTMLElement && next.dataset.detectionId) return;
        setActiveId((current) => (current === id ? null : current));
      },
      onClick: () => {
        const isTouch = lastPointer.current === 'touch' || lastPointer.current === 'pen';
        lastPointer.current = '';
        setActiveId((current) => (isTouch && current === id ? null : id));
      },
    }),
    [],
  );

  return { activeId, bind };
}
