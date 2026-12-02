'use client';

import Image from 'next/image';
import type { ReactNode, RefObject } from 'react';
import { copy } from '@/lib/copy/id';
import { formatFileSize } from '@/lib/format';

interface PhotoPreviewProps {
  previewUrl: string;
  fileName: string;
  fileSize: number;
  locationPicker: ReactNode;
  onContinue: () => void;
  onChange: () => void;
  /** Dipakai alur Periksa untuk mengembalikan fokus setelah dialog galat ditutup. */
  continueRef?: RefObject<HTMLButtonElement>;
}

export function PhotoPreview({
  previewUrl,
  fileName,
  fileSize,
  locationPicker,
  onContinue,
  continueRef,
  onChange,
}: PhotoPreviewProps) {
  return (
    <div className="flex h-full flex-col gap-4">
      <span className="relative block aspect-[4/3] w-full overflow-hidden rounded-card bg-brand-100">
        <Image src={previewUrl} alt={copy.periksa.preview.alt} fill unoptimized className="object-cover" />
      </span>

      <div className="min-w-0">
        <h2 className="text-lg font-bold text-ink">{copy.periksa.preview.heading}</h2>
        <p className="mt-1 truncate text-sm text-ink-muted">
          {fileName} &middot; {formatFileSize(fileSize)}
        </p>
      </div>

      {locationPicker}

      <div className="mt-auto flex flex-col items-stretch gap-3 sm:flex-row sm:items-center">
        <button
          ref={continueRef}
          type="button"
          onClick={onContinue}
          className="btn-primary h-control px-6 text-base"
        >
          {copy.periksa.preview.confirm}
        </button>
        <button type="button" onClick={onChange} className="btn-secondary h-control px-6 text-base">
          {copy.periksa.preview.change}
        </button>
      </div>
    </div>
  );
}
