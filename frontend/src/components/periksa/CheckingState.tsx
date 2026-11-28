'use client';

import Image from 'next/image';
import { Loader2 } from 'lucide-react';
import { copy } from '@/lib/copy/id';

interface CheckingStateProps {
  previewUrl: string;
  onCancel: () => void;
}

export function CheckingState({ previewUrl, onCancel }: CheckingStateProps) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-4 p-5 text-center md:p-8">
      <span className="relative block aspect-[4/3] w-full max-w-xs overflow-hidden rounded-card bg-brand-100">
        <Image src={previewUrl} alt={copy.periksa.preview.alt} fill unoptimized className="object-cover" />
      </span>

      <Loader2 className="h-8 w-8 animate-spin text-brand-700 motion-reduce:animate-none" aria-hidden="true" />

      <div role="status">
        <p className="text-lg font-bold text-ink">{copy.periksa.checking.title}</p>
        <p className="mt-1 text-sm text-ink-muted">{copy.periksa.checking.hint}</p>
      </div>

      <button
        type="button"
        onClick={onCancel}
        className="inline-flex min-h-touch items-center text-base font-semibold text-brand-700 underline underline-offset-4"
      >
        {copy.periksa.checking.cancel}
      </button>
    </div>
  );
}
