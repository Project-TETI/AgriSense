'use client';

import { useMemo } from 'react';
import type { HistorySortValue } from '@/config/history';
import { groupByDate } from '@/lib/history-groups';
import { HistoryRow } from '@/components/riwayat/HistoryRow';
import type { HistoryItem } from '@/types/inspection';

interface HistoryListProps {
  items: HistoryItem[];
  sort: HistorySortValue;
  /** Baris baru pertama setelah "Tampilkan lebih banyak". */
  focusId: string | null;
}

export function HistoryList({ items, sort, focusId }: HistoryListProps) {
  const groups = useMemo(() => groupByDate(items, new Date(), sort), [items, sort]);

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
    </div>
  );
}
