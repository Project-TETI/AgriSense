'use client';

import { useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { upload } from '@/config/upload';
import { usePhotoPicker } from '@/hooks/usePhotoPicker';
import { StepIndicator } from '@/components/periksa/StepIndicator';
import { UploadDropzone } from '@/components/periksa/UploadDropzone';
import { PhotoPreview } from '@/components/periksa/PhotoPreview';
import { PhotoTips } from '@/components/periksa/PhotoTips';

interface PeriksaFlowProps {
  /** Tahap Memeriksa dan Hasil dipasang menyusul. */
  onContinue?: () => void;
}

function noop() {}

export function PeriksaFlow({ onContinue = noop }: PeriksaFlowProps) {
  const { file, previewUrl, error, select, clear } = usePhotoPicker();
  const [isDragging, setIsDragging] = useState(false);
  const pickRef = useRef<HTMLInputElement>(null);
  const captureRef = useRef<HTMLInputElement>(null);

  function onInputChange(event: ChangeEvent<HTMLInputElement>) {
    select(event.target.files?.[0] ?? null);
    event.target.value = '';
  }

  function onDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragging(false);
    select(event.dataTransfer.files?.[0] ?? null);
  }

  function onDragOver(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragging(true);
  }

  return (
    <>
      <StepIndicator current={1} />

      <div className="grid grid-cols-1 items-stretch gap-5 xl:grid-cols-12">
        <div
          className="glass-1 min-h-panel rounded-card p-4 md:p-5 xl:col-span-7"
          onDragOver={onDragOver}
          onDragLeave={() => setIsDragging(false)}
          onDrop={onDrop}
        >
          {file && previewUrl ? (
            <PhotoPreview
              previewUrl={previewUrl}
              fileName={file.name}
              fileSize={file.size}
              onContinue={onContinue}
              onChange={clear}
            />
          ) : (
            <UploadDropzone
              error={error}
              isDragging={isDragging}
              onPick={() => pickRef.current?.click()}
              onCapture={() => captureRef.current?.click()}
            />
          )}
        </div>

        <div className="xl:col-span-5">
          <PhotoTips />
        </div>
      </div>

      <input ref={pickRef} type="file" accept={upload.accept} onChange={onInputChange} className="hidden" />
      <input
        ref={captureRef}
        type="file"
        accept={upload.accept}
        capture="environment"
        onChange={onInputChange}
        className="hidden"
      />
    </>
  );
}
