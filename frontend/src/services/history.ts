import {
  HISTORY_API_PAGE_SIZE,
  statusOf,
  type HistoryFilterValue,
  type HistorySortValue,
} from '@/config/history';
import { getDashboardInspectionPage } from '@/services/dashboard-client';
import { toHistoryItem } from '@/services/mappers/history';
import type { HistoryCounts, HistoryItem, HistoryPage } from '@/types/inspection';

export interface HistoryQuery {
  status: HistoryFilterValue;
  sort: HistorySortValue;
  limit: number;
  offset: number;
}

function countsOf(items: readonly HistoryItem[]): HistoryCounts {
  return {
    all: items.length,
    sakit: items.filter((item) => item.status === 'diseased').length,
    sehat: items.filter((item) => item.status === 'healthy').length,
    belumPasti: items.filter((item) => item.status === 'uncertain').length,
  };
}

function sortItems(items: readonly HistoryItem[], sort: HistorySortValue): HistoryItem[] {
  const direction = sort === 'terlama' ? 1 : -1;
  return [...items].sort(
    (a, b) => direction * (new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()),
  );
}

export async function listHistory(signal: AbortSignal): Promise<HistoryItem[]> {
  const items: HistoryItem[] = [];
  let offset = 0;
  let total: number | null = null;

  while (total === null || offset < total) {
    if (offset > 1_000_000) {
      throw new Error('Riwayat pemeriksaan melebihi batas pengambilan');
    }

    const page = await getDashboardInspectionPage(HISTORY_API_PAGE_SIZE, offset, signal);
    total = page.total;
    if (page.inspections.length === 0 && offset < total) {
      throw new Error('Daftar pemeriksaan tidak lengkap');
    }
    items.push(...page.inspections.map(toHistoryItem));
    offset += page.inspections.length;
  }

  return items;
}

/** Saring, urutkan, dan potong riwayat yang sudah dimuat menjadi satu halaman tampilan. */
export function pageHistory(all: readonly HistoryItem[], query: HistoryQuery): HistoryPage {
  const status = statusOf(query.status);
  const filtered = status === null ? all : all.filter((item) => item.status === status);
  const sorted = sortItems(filtered, query.sort);
  return {
    items: sorted.slice(query.offset, query.offset + query.limit),
    total: filtered.length,
    counts: countsOf(all),
  };
}
