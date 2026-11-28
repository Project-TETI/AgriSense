'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { validatePhoto, type PhotoCheck } from '@/lib/photo';

export type PhotoError = Exclude<PhotoCheck, 'ok'>;

export interface PhotoPicker {
  file: File | null;
  previewUrl: string | null;
  error: PhotoError | null;
  select: (file: File | null) => void;
  clear: () => void;
}

/** Simpan satu foto terpilih beserta object URL-nya; URL lama selalu dilepas. */
export function usePhotoPicker(): PhotoPicker {
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [error, setError] = useState<PhotoError | null>(null);
  const urlRef = useRef<string | null>(null);

  const releaseUrl = useCallback(() => {
    if (urlRef.current) {
      URL.revokeObjectURL(urlRef.current);
      urlRef.current = null;
    }
  }, []);

  useEffect(() => releaseUrl, [releaseUrl]);

  const clear = useCallback(() => {
    releaseUrl();
    setFile(null);
    setPreviewUrl(null);
    setError(null);
  }, [releaseUrl]);

  const select = useCallback(
    (nextFile: File | null) => {
      if (!nextFile) return;

      const check = validatePhoto(nextFile);
      if (check !== 'ok') {
        releaseUrl();
        setFile(null);
        setPreviewUrl(null);
        setError(check);
        return;
      }

      releaseUrl();
      const url = URL.createObjectURL(nextFile);
      urlRef.current = url;
      setFile(nextFile);
      setPreviewUrl(url);
      setError(null);
    },
    [releaseUrl],
  );

  return { file, previewUrl, error, select, clear };
}
