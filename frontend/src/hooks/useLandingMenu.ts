'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useOnClickOutside } from '@/hooks/useOnClickOutside';

/**
 * Status menu hamburger navbar landing (mobile).
 * Menutup saat: toggle ditekan lagi, Escape (fokus kembali ke tombol),
 * atau ketukan di luar root (bar + panel).
 */
export function useLandingMenu<R extends HTMLElement, B extends HTMLElement>() {
  const [isOpen, setIsOpen] = useState(false);
  const rootRef = useRef<R>(null);
  const buttonRef = useRef<B>(null);

  const close = useCallback(() => setIsOpen(false), []);
  const toggle = useCallback(() => setIsOpen((open) => !open), []);

  useOnClickOutside(rootRef, close, isOpen);

  useEffect(() => {
    if (!isOpen) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      setIsOpen(false);
      buttonRef.current?.focus();
    }
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [isOpen]);

  return { isOpen, toggle, close, rootRef, buttonRef };
}
