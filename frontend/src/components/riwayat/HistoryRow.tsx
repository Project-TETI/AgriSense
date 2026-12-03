'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { ChevronRight, Clock } from 'lucide-react';
import { routes } from '@/config/routes';
import { copy, fillCopy } from '@/lib/copy/id';
import { formatHistoryDateTime, formatHistoryTime, formatPercent } from '@/lib/format';
import { resultTones } from '@/config/periksa';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { ConfidenceMeter } from '@/components/ui/ConfidenceMeter';
import { HistoryThumb } from '@/components/riwayat/HistoryThumb';
import type { HistoryItem } from '@/types/inspection';

interface HistoryRowProps {
  item: HistoryItem;
  /** Kelompok Hari ini / Kemarin cukup menampilkan jam. */
  compactTime: boolean;
  /** Baris pertama yang baru ditambahkan menerima fokus. */
  autoFocus?: boolean;
}

export function HistoryRow({ item, compactTime, autoFocus = false }: HistoryRowProps) {
  const linkRef = useRef<HTMLAnchorElement>(null);
  const tone = resultTones[item.status];
  const time = compactTime ? formatHistoryTime(item.createdAt) : formatHistoryDateTime(item.createdAt);
  const confidence = fillCopy(copy.riwayat.confidence, {
    percent: formatPercent(item.confidencePercent / 100),
  });

  useEffect(() => {
    if (autoFocus) linkRef.current?.focus();
  }, [autoFocus]);

  return (
    <li>
      <Link
        ref={linkRef}
        href={routes.riwayatDetail(item.id)}
        className="glass-2 history-row min-h-row rounded-card p-3 transition-[transform,box-shadow,border-color] hover:-translate-y-px hover:border-brand-300 hover:shadow-2 focus-visible:-translate-y-px focus-visible:border-brand-300 focus-visible:shadow-2 motion-reduce:transition-none motion-reduce:hover:translate-y-0 motion-reduce:focus-visible:translate-y-0 md:p-4"
      >
        <span className="history-photo block">
          <HistoryThumb src={item.thumbnailUrl} plantName={item.plantName} />
        </span>

        <span className="history-name block">
          <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink-muted">
            <span className="truncate">{item.plantName}</span>
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="sr-only">{copy.riwayat.timeLabel}: </span>
              {time}
            </span>
          </span>
          <span className="mt-0.5 block truncate text-title font-bold text-ink" title={item.resultName}>
            {item.resultName}
          </span>
        </span>

        <span className="history-meta">
          <span className="history-badge">
            <StatusBadge status={item.status} size="sm" />
          </span>
          <span className="history-score block">
            <span className="block text-sm font-semibold text-ink">{confidence}</span>
            <span className="mt-1 hidden md:block">
              <ConfidenceMeter score={item.confidencePercent / 100} tone={tone.meterTone} decorative />
            </span>
          </span>
        </span>

        <span className="history-chevron">
          <span className="sr-only">{copy.riwayat.openDetail}</span>
          <ChevronRight className="h-5 w-5 shrink-0 text-ink-muted" aria-hidden="true" />
        </span>
      </Link>
    </li>
  );
}
