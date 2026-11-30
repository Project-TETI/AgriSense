'use client';

import { useMemo } from 'react';
import type { HistorySortValue } from '@/config/history';
import { groupByDate } from '@/lib/history-groups';
import { HistoryRow } from '@/components/riwayat/HistoryRow';
import { SkeletonRegion } from '@/components/ui/Skeleton';
import { HistoryRowSkeleton } from '@/components/riwayat/HistoryRowSkeleton';
import type { HistoryItem } from '@/types/inspection';

interface HistoryListProps {
  items: HistoryItem[];
  sort: HistorySortValue;
  /** Baris baru pertama setelah "Tampilkan lebih banyak". */
  focusId: string | null;
  /** Jumlah kartu rangka yang menyusul di bawah daftar saat baris baru sedang diambil. */
  pendingRows: number;
}

export function HistoryList({ items, sort, focusId, pendingRows }: HistoryListProps) {
  const groups = useMemo(() => groupByDate(items, new Date(), sort), [items, sort]);
  const pending = Array.from({ length: pendingRows }, (_, index) => index);

  return (
    <div className="space-y-5">
      {groups.map((group) => (
        <section key={group.key} className="space-y-3">
          <h2 className="text-sm font-semibold text-ink-muted">{group.label}</h2>
          <ul className="space-y-3">
            {group.items.map((item) => (
              <HistoryRow
                key={item.id}
                item={item}
                compactTime={group.compactTime}
                autoFocus={item.id === focusId}
              />
            ))}
          </ul>
        </section>
      ))}

      {pending.length > 0 ? (
        <SkeletonRegion>
          <ul className="space-y-3">
            {pending.map((row) => (
              <HistoryRowSkeleton key={row} />
            ))}
          </ul>
        </SkeletonRegion>
      ) : null}
    </div>
  );
}
