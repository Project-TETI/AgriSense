'use client';

import { useEffect, useRef } from 'react';
import Image from 'next/image';
import { X } from 'lucide-react';
import { copy } from '@/lib/copy/id';
import { formatFileSize } from '@/lib/format';
import { Skeleton, SkeletonRegion } from '@/components/ui/Skeleton';

interface CheckingStateProps {
  previewUrl: string;
  fileName: string;
  fileSize: number;
  onCancel: () => void;
}

/** Bagian kartu info penyakit yang ditunggu; dipakai hanya untuk mengunci jumlah dan tinggi blok. */
const INFO_SECTIONS = ['about', 'cause', 'actions'] as const;

/**
 * Langkah 2: tata letak meniru Hasil (kiri 5 kolom foto, kanan 7 kolom kartu) supaya isi tidak
 * melompat saat hasil datang.
 */
export function CheckingState({ previewUrl, fileName, fileSize, onCancel }: CheckingStateProps) {
  const titleRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    titleRef.current?.focus();
  }, []);

  return (
    <div className="grid grid-cols-1 items-stretch gap-5 xl:grid-cols-12">
      <div className="glass-1 flex flex-col gap-3 rounded-card p-4 md:p-5 xl:col-span-5">
        <span className="relative block aspect-[4/3] w-full overflow-hidden rounded-card bg-brand-100">
          <Image src={previewUrl} alt={copy.periksa.preview.alt} fill unoptimized className="object-cover" />

          <span aria-hidden="true" className="pointer-events-none absolute inset-0">
            <span className="absolute inset-0 bg-brand-600/10" />

            <span className="absolute left-3 top-3 h-7 w-7 rounded-tl-sm border-l-2 border-t-2 border-brand-200" />
            <span className="absolute right-3 top-3 h-7 w-7 rounded-tr-sm border-r-2 border-t-2 border-brand-200" />
            <span className="absolute bottom-3 left-3 h-7 w-7 rounded-bl-sm border-b-2 border-l-2 border-brand-200" />
            <span className="absolute bottom-3 right-3 h-7 w-7 rounded-br-sm border-b-2 border-r-2 border-brand-200" />

            <span className="absolute inset-x-0 top-0 h-10 -translate-y-1/2 animate-scan bg-gradient-to-b from-transparent via-brand-200/60 to-transparent motion-reduce:hidden">
              <span className="absolute inset-x-0 top-1/2 h-px bg-brand-100" />
            </span>
          </span>
        </span>

        <p className="truncate text-sm text-ink-muted">
          {fileName} &middot; {formatFileSize(fileSize)}
        </p>
      </div>

      <div className="flex flex-col gap-4 xl:col-span-7">
        <div>
          <h2 ref={titleRef} tabIndex={-1} className="text-lg font-bold text-ink">
            {copy.periksa.checking.title}
          </h2>
          <p className="mt-1 text-sm text-ink-muted">{copy.periksa.checking.hint}</p>
          <div
            role="progressbar"
            aria-busy="true"
            aria-label={copy.periksa.checking.title}
            className="relative mt-3 h-1.5 w-full overflow-hidden rounded-pill bg-brand-200"
          >
            <span
              aria-hidden="true"
              className="absolute inset-y-0 left-0 w-full animate-shimmer bg-gradient-to-r from-transparent via-brand-600 to-transparent motion-reduce:animate-none motion-reduce:bg-none motion-reduce:bg-brand-400"
            />
          </div>
        </div>

        <SkeletonRegion className="flex flex-1 flex-col gap-4">
          <section className="glass-2 flex flex-col gap-4 rounded-card p-5 md:p-6">
            <div className="flex items-start gap-3">
              <Skeleton className="h-12 w-12 shrink-0 rounded-pill" />
              <div className="min-w-0 flex-1">
                <Skeleton className="h-8 w-3/5 rounded-item" />
                <Skeleton className="mt-2 h-6 w-4/5 rounded-item" />
              </div>
            </div>

            <div>
              <Skeleton className="h-4 w-24 rounded-item" />
              <Skeleton className="mt-1.5 h-6 w-2/5 rounded-item" />
            </div>

            <div>
              <Skeleton className="h-4 w-20 rounded-item" />
              <Skeleton className="mt-1.5 h-6 w-1/2 rounded-item" />
            </div>

            <div className="w-full">
              <div className="flex items-baseline justify-between gap-2">
                <Skeleton className="h-4 w-24 rounded-item" />
                <Skeleton className="h-4 w-12 rounded-item" />
              </div>
              <Skeleton className="mt-1 h-2 w-full rounded-pill" />
            </div>
          </section>

          <section className="glass-1 flex flex-col gap-4 rounded-card p-5 md:p-6">
            {INFO_SECTIONS.map((key, index) => (
              <div key={key} className={index === 0 ? undefined : 'border-t border-line pt-4'}>
                <div className="flex items-center gap-2">
                  <Skeleton className="h-5 w-5 shrink-0 rounded-sm" />
                  <Skeleton className="h-5 w-2/5 rounded-item" />
                </div>
                <Skeleton className="mt-2 h-5 w-full rounded-item" />
                <Skeleton className="mt-1.5 h-5 w-4/5 rounded-item" />
              </div>
            ))}
          </section>
        </SkeletonRegion>
      </div>

      <div className="xl:col-span-12">
        <button
          type="button"
          onClick={onCancel}
          className="btn-secondary h-control w-full px-6 text-base sm:w-auto"
        >
          <X className="h-5 w-5 shrink-0" aria-hidden="true" />
          {copy.periksa.checking.cancel}
        </button>
      </div>
    </div>
  );
}
