'use client';

import Link from 'next/link';
import { ArrowLeft, ChevronRight } from 'lucide-react';
import { copy } from '@/lib/copy/id';
import { useBackNavigation } from '@/hooks/useBackNavigation';

interface PageBackNavProps {
  /** Rute induk, dari config/routes.ts. Dipakai saat tidak ada halaman sebelumnya di tab ini. */
  fallbackHref: string;
  parentLabel: string;
  currentLabel: string;
}

/**
 * Navigasi kembali satu tingkat: tombol ringan di bawah lg; di lg ke atas tombol ikon
 * panah (logika kembali yang sama) lalu breadcrumb.
 * Tombolnya kembali ke halaman terakhir di dalam aplikasi, atau ke rute fallback bila
 * halaman ini dibuka langsung dari tautan, tab baru, atau setelah muat ulang.
 */
export function PageBackNav({ fallbackHref, parentLabel, currentLabel }: PageBackNavProps) {
  const handleBack = useBackNavigation();

  return (
    <nav aria-label={copy.actions.breadcrumb} className="min-w-0">
      <Link
        href={fallbackHref}
        onClick={handleBack}
        className="-ml-3 inline-flex h-control w-fit items-center gap-2 rounded-pill px-3 text-base font-semibold text-brand-700 transition-colors hover:bg-brand-50 hover:text-brand-900 lg:hidden"
      >
        <ArrowLeft className="h-5 w-5 shrink-0" aria-hidden="true" />
        {copy.actions.back}
      </Link>

      <div className="hidden min-w-0 items-center gap-3 lg:flex">
        <Link
          href={fallbackHref}
          onClick={handleBack}
          aria-label={copy.actions.back}
          className="glass-2 flex min-h-touch min-w-touch shrink-0 items-center justify-center rounded-pill text-ink transition-colors"
        >
          <ArrowLeft className="h-5 w-5 shrink-0" aria-hidden="true" />
        </Link>

        <ol className="flex min-w-0 items-center gap-1.5 py-0.5 text-sm text-ink-muted">
          <li className="shrink-0">
            <Link
              href={fallbackHref}
              className="font-semibold text-brand-700 hover:underline focus-visible:underline"
            >
              {parentLabel}
            </Link>
          </li>
          <li aria-hidden="true" className="flex shrink-0 items-center">
            <ChevronRight className="h-4 w-4" />
          </li>
          <li aria-current="page" className="truncate text-ink">
            {currentLabel}
          </li>
        </ol>
      </div>
    </nav>
  );
}
