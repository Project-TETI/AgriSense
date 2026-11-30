import type { HistorySortValue } from '@/config/history';
import { copy } from '@/lib/copy/id';
import { formatHistoryMonth } from '@/lib/format';
import type { HistoryItem } from '@/types/inspection';

export interface HistoryGroup {
  key: string;
  label: string;
  /** Hari ini dan Kemarin cukup menampilkan jam saja. */
  compactTime: boolean;
  items: HistoryItem[];
}

const DAY_IN_MS = 24 * 60 * 60 * 1000;

function startOfDay(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

interface Bucket {
  key: string;
  label: string;
  compactTime: boolean;
}

function bucketOf(date: Date, now: Date): Bucket {
  const dayDiff = Math.round((startOfDay(now) - startOfDay(date)) / DAY_IN_MS);
  if (dayDiff === 0) return { key: 'today', label: copy.riwayat.groups.today, compactTime: true };
  if (dayDiff === 1) {
    return { key: 'yesterday', label: copy.riwayat.groups.yesterday, compactTime: true };
  }
  if (dayDiff >= 2 && dayDiff <= 6) {
    return { key: 'week', label: copy.riwayat.groups.week, compactTime: false };
  }
  const month = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
  return { key: `month-${month}`, label: formatHistoryMonth(date), compactTime: false };
}

/** Kelompokkan baris menurut tanggal; urutan kelompok mengikuti urutan yang dipilih. */
export function groupByDate(
  items: HistoryItem[],
  now: Date,
  sortOrder: HistorySortValue,
): HistoryGroup[] {
  const groups = new Map<string, HistoryGroup>();
  const edge = new Map<string, number>();

  for (const item of items) {
    const date = new Date(item.createdAt);
    if (Number.isNaN(date.getTime())) continue;
    const bucket = bucketOf(date, now);
    const existing = groups.get(bucket.key);
    if (existing) {
      existing.items.push(item);
    } else {
      groups.set(bucket.key, { ...bucket, items: [item] });
    }
    const time = date.getTime();
    const current = edge.get(bucket.key);
    if (current === undefined) {
      edge.set(bucket.key, time);
    } else {
      edge.set(bucket.key, sortOrder === 'terlama' ? Math.min(current, time) : Math.max(current, time));
    }
  }

  const direction = sortOrder === 'terlama' ? 1 : -1;
  return Array.from(groups.values()).sort(
    (a, b) => direction * ((edge.get(a.key) ?? 0) - (edge.get(b.key) ?? 0)),
  );
}
