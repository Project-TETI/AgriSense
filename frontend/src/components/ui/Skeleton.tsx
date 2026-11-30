import type { ReactNode } from 'react';
import { copy } from '@/lib/copy/id';

/**
 * KONVENSI SKELETON (berlaku untuk semua halaman)
 * 1. Satu <SkeletonRegion> per bagian dinamis halaman, tampil sekaligus; kartu pembungkus,
 *    judul, ikon, dan label tetap dirender NYATA dengan kelas, tinggi, serta padding aslinya.
 * 2. Hanya isi dinamis yang menjadi blok <Skeleton>: netral (tanpa warna status), berukuran dan
 *    berposisi sama dengan isi asli agar tata letak tidak melompat. Jangan satu Skeleton raksasa
 *    berbentuk kartu.
 * 3. Tanpa spinner dan tanpa teks "memuat" yang terlihat; keterangan hanya sr-only di region.
 */

interface SkeletonProps {
  /** Radius, tinggi, dan lebar blok diatur dari sini agar mengikuti isi aslinya. */
  className?: string;
}

/** Blok pengganti satu potong isi dinamis. Dekoratif, jadi selalu disembunyikan dari pembaca layar. */
export function Skeleton({ className = '' }: SkeletonProps) {
  return (
    <span aria-hidden="true" className={`relative block overflow-hidden bg-brand-200/70 ${className}`}>
      <span className="absolute inset-y-0 left-0 w-full animate-shimmer bg-gradient-to-r from-transparent via-white/75 to-transparent motion-reduce:hidden" />
    </span>
  );
}

interface SkeletonRegionProps {
  /** Teks sr-only; default memakai kunci status yang sudah ada. */
  label?: string;
  className?: string;
  children: ReactNode;
}

/** Pembungkus satu bagian dinamis: menyuarakan status tunggu tanpa teks yang terlihat. */
export function SkeletonRegion({ label = copy.states.loading, className = '', children }: SkeletonRegionProps) {
  return (
    <div role="status" aria-busy="true" className={className}>
      <span className="sr-only">{label}</span>
      {children}
    </div>
  );
}
