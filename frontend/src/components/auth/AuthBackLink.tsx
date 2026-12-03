'use client';

import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { routes } from '@/config/routes';
import { copy } from '@/lib/copy/id';
import { useBackNavigation } from '@/hooks/useBackNavigation';

/**
 * Tombol "Kembali" di atas kartu halaman auth (masuk, daftar, lupa kata sandi).
 * Gaya sama dengan tombol kembali mobile di PageBackNav; margin kiri negatif = padding,
 * sehingga ikon sejajar tepi kartu. Tanpa riwayat dalam aplikasi, kembali ke landing.
 */
export function AuthBackLink() {
  const handleBack = useBackNavigation();

  return (
    <Link
      href={routes.landing}
      onClick={handleBack}
      className="-ml-3 mb-2 inline-flex h-control w-fit items-center gap-2 rounded-pill px-3 text-base font-semibold text-brand-700 transition-colors hover:bg-brand-50 hover:text-brand-900 motion-reduce:transition-none"
    >
      <ArrowLeft className="h-5 w-5 shrink-0" aria-hidden="true" />
      {copy.actions.back}
    </Link>
  );
}
