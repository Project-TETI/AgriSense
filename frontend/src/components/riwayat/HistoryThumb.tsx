'use client';

import { useState } from 'react';
import Image from 'next/image';
import { Leaf } from 'lucide-react';
import { copy, fillCopy } from '@/lib/copy/id';

interface HistoryThumbProps {
  src?: string;
  plantName: string;
}

/** Foto persegi; bila tidak ada atau gagal dimuat, kotak netral berisi ikon daun. */
export function HistoryThumb({ src, plantName }: HistoryThumbProps) {
  const [failed, setFailed] = useState(false);
  const showPhoto = Boolean(src) && !failed;

  return (
    <span className="relative block h-14 w-14 shrink-0 overflow-hidden rounded-item bg-brand-100 md:h-16 md:w-16">
      {showPhoto && src ? (
        <Image
          src={src}
          alt={fillCopy(copy.riwayat.photoAlt, { plant: plantName })}
          fill
          unoptimized
          sizes="64px"
          className="object-cover"
          onError={() => setFailed(true)}
        />
      ) : (
        <span className="flex h-full w-full items-center justify-center">
          <Leaf className="h-6 w-6 text-brand-400" aria-hidden="true" />
        </span>
      )}
    </span>
  );
}
