'use client';

import type { ReactNode } from 'react';
import { landingNavbar } from '@/config/landing';
import { useScrolled } from '@/hooks/useScrolled';

interface LandingNavbarProps {
  /** Kelas kontainer yang sama dengan hero, supaya tepi isi sejajar. */
  containerClassName: string;
  children: ReactNode;
}

/**
 * Dua keadaan navbar landing:
 * - di puncak: rata, tanpa kartu, isi sejajar tepi kontainer hero;
 * - setelah digulir: kartu solid melayang (glass-2: latar putih, border, bayangan tipis),
 *   sedikit lebih ringkas.
 *
 * Tinggi total header sama di kedua keadaan (padding luar + padding kartu
 * dijumlah sama), dan margin negatif kartu = padding-nya, sehingga isi tidak
 * bergeser dan halaman di bawahnya tidak melompat.
 */
export function LandingNavbar({ containerClassName, children }: LandingNavbarProps) {
  const [sentinelRef, scrolled] = useScrolled<HTMLDivElement>();

  const transitionStyle = { transitionDuration: `${landingNavbar.transitionMs}ms` };

  return (
    <>
      <div
        ref={sentinelRef}
        aria-hidden="true"
        className="pointer-events-none absolute left-0 top-0 w-px"
        style={{ height: landingNavbar.scrollThresholdPx }}
      />
      <header
        className={`sticky top-0 transition-[padding] motion-reduce:transition-none ${
          scrolled ? 'pt-2 sm:pt-3' : 'pt-0'
        }`}
        style={{ zIndex: landingNavbar.zIndex, ...transitionStyle }}
      >
        <div className={containerClassName}>
          <div
            data-scrolled={scrolled || undefined}
            className={`-mx-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border px-3 transition-[padding,background-color,border-color,box-shadow,border-radius] motion-reduce:transition-none sm:-mx-5 sm:px-5 ${
              scrolled
                ? 'glass-2 rounded-card py-2 sm:py-2.5'
                : 'rounded-none border-transparent bg-transparent py-3 shadow-none sm:py-4'
            }`}
            style={transitionStyle}
          >
            {children}
          </div>
        </div>
      </header>
    </>
  );
}
