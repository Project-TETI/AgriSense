import type { ReactNode } from 'react';

interface PageTitleProps {
  children: ReactNode;
}

/** Satu gaya judul halaman (h1) untuk semua halaman utama, tepat di bawah PageBackNav. */
export function PageTitle({ children }: PageTitleProps) {
  return <h1 className="mt-1 text-xl font-bold tracking-tight text-ink">{children}</h1>;
}
