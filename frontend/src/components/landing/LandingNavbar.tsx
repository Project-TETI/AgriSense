'use client';

import { useId, type ReactNode } from 'react';
import Link from 'next/link';
import { Menu, X } from 'lucide-react';
import { landingNavbar } from '@/config/landing';
import { routes } from '@/config/routes';
import { useLandingMenu } from '@/hooks/useLandingMenu';
import { useScrolled } from '@/hooks/useScrolled';
import { copy } from '@/lib/copy/id';

interface LandingNavbarProps {
  /** Kelas kontainer yang sama dengan hero, supaya tepi isi sejajar. */
  containerClassName: string;
  /** Logo; tampil di mobile dan desktop. */
  brand: ReactNode;
  /** Tautan bagian halaman untuk panel menu mobile. */
  navItems: readonly (readonly [href: string, label: string])[];
  /** Isi navbar desktop (md ke atas), tidak diubah. */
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
 *
 * Di bawah md: hanya logo + tombol "Menu" (pola MobileTopBar aplikasi). Panel
 * menu melayang di bawah bar (glass-2 rounded-card, sama dengan kartu navbar).
 */
export function LandingNavbar({ containerClassName, brand, navItems, children }: LandingNavbarProps) {
  const [sentinelRef, scrolled] = useScrolled<HTMLDivElement>();
  const { isOpen, toggle, close, rootRef, buttonRef } = useLandingMenu<HTMLDivElement, HTMLButtonElement>();
  const panelId = useId();

  const transitionStyle = { transitionDuration: `${landingNavbar.transitionMs}ms` };
  const panelLink =
    'flex min-h-touch items-center rounded-item px-3 py-2 text-sm font-semibold text-ink-muted hover:bg-brand-50 hover:text-brand-700';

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
            ref={rootRef}
            data-scrolled={scrolled || undefined}
            className={`relative -mx-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border px-3 transition-[padding,background-color,border-color,box-shadow,border-radius] motion-reduce:transition-none sm:-mx-5 sm:px-5 ${
              scrolled
                ? 'glass-2 rounded-card py-2 sm:py-2.5 md:px-8'
                : 'rounded-none border-transparent bg-transparent py-3 shadow-none sm:py-4'
            }`}
            style={transitionStyle}
          >
            {brand}

            <div className="hidden md:contents">{children}</div>

            <button
              ref={buttonRef}
              type="button"
              onClick={toggle}
              aria-expanded={isOpen}
              aria-controls={panelId}
              aria-label={isOpen ? copy.nav.close : copy.nav.open}
              className="glass-2 flex min-h-touch shrink-0 items-center gap-2 rounded-pill px-4 text-nav font-semibold text-ink md:hidden"
            >
              {isOpen ? (
                <X className="h-5 w-5 shrink-0" aria-hidden="true" />
              ) : (
                <Menu className="h-5 w-5 shrink-0" aria-hidden="true" />
              )}
              {copy.nav.menu}
            </button>

            <div
              id={panelId}
              className={`glass-2 absolute inset-x-0 top-full mt-2 rounded-card p-3 transition-[opacity,transform,visibility] motion-reduce:transition-none md:hidden ${
                isOpen ? 'visible translate-y-0 opacity-100' : 'invisible -translate-y-1 opacity-0'
              }`}
              style={transitionStyle}
            >
              <nav aria-label={copy.landing.nav.label}>
                <ul className="grid gap-1">
                  {navItems.map(([href, label]) => (
                    <li key={href}>
                      <a href={href} onClick={close} className={panelLink}>
                        {label}
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>
              <div className="mt-3 grid grid-cols-2 gap-2 border-t border-line pt-3">
                <Link
                  href={routes.login}
                  onClick={close}
                  className="flex min-h-touch items-center justify-center rounded-item px-3 py-2 text-sm font-bold text-brand-700 hover:bg-brand-50"
                >
                  {copy.landing.nav.login}
                </Link>
                <Link href={routes.register} onClick={close} className="btn-primary min-h-touch px-3.5 py-2 text-sm">
                  {copy.landing.nav.register}
                </Link>
              </div>
            </div>
          </div>
        </div>
      </header>
    </>
  );
}
