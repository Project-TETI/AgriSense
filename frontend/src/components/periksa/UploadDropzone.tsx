'use client';

import { AlertTriangle, Camera, ImageIcon } from 'lucide-react';
import { copy, fillCopy } from '@/lib/copy/id';
import { upload } from '@/config/upload';
import type { PhotoError } from '@/hooks/usePhotoPicker';

interface UploadDropzoneProps {
  error: PhotoError | null;
  isDragging: boolean;
  onPick: () => void;
  onCapture: () => void;
}

export function UploadDropzone({ error, isDragging, onPick, onCapture }: UploadDropzoneProps) {
  const maxValues = { max: String(upload.maxSizeMb) };

  return (
    <div
      className={`flex h-full flex-col items-center justify-center gap-4 rounded-card border-2 border-dashed p-5 text-center transition-colors md:p-8 ${
        isDragging ? 'border-brand-600 bg-brand-50' : 'border-brand-300'
      }`}
    >
      <span className="flex h-20 w-20 items-center justify-center rounded-pill bg-brand-100">
        <Camera className="h-9 w-9 text-brand-700" aria-hidden="true" />
      </span>

      <div>
        <h2 className="text-lg font-bold text-ink">{copy.periksa.dropzone.title}</h2>
        <p className="mt-1 text-base text-ink-muted">{copy.periksa.dropzone.body}</p>
      </div>

      {error ? (
        <p
          role="alert"
          className="flex w-full max-w-md items-start gap-2 rounded-card border border-status-danger-line bg-status-danger-soft px-4 py-3 text-left text-sm font-semibold text-status-danger-ink"
        >
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          {fillCopy(copy.periksa.errors[error], maxValues)}
        </p>
      ) : null}

      <div className="flex w-full flex-col items-stretch gap-3 sm:w-auto sm:flex-row sm:items-center">
        <button type="button" onClick={onPick} className="btn-primary h-control px-6 text-base">
          <ImageIcon className="h-5 w-5 shrink-0" aria-hidden="true" />
          {copy.periksa.dropzone.pick}
        </button>
        <button type="button" onClick={onCapture} className="btn-secondary h-control px-6 text-base">
          <Camera className="h-5 w-5 shrink-0" aria-hidden="true" />
          {copy.periksa.dropzone.capture}
        </button>
      </div>

      <p className="text-sm text-ink-muted">{fillCopy(copy.periksa.dropzone.hint, maxValues)}</p>
    </div>
  );
}
