'use client';

import type { ReactNode } from 'react';
import { useReveal } from '@/hooks/useReveal';

interface RevealProps {
  className?: string;
  children: ReactNode;
}

/**
 * Pembungkus animasi muncul landing. Anak dengan kelas `reveal-item` (atau
 * `reveal-item reveal-item--pop` untuk penanda) muncul sekali saat grup masuk
 * layar, dengan jeda dari `revealDelay()` (lib/landing-reveal). Gaya gerak di
 * globals.css (.reveal); tidak mengubah tata letak.
 */
export function Reveal({ className = '', children }: RevealProps) {
  const [ref, phase] = useReveal<HTMLDivElement>();

  return (
    <div ref={ref} data-reveal={phase} className={`reveal ${className}`}>
      {children}
    </div>
  );
}
