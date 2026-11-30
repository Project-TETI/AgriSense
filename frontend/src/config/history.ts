import { copy } from '@/lib/copy/id';
import type { HistoryCounts, HistoryStatus } from '@/types/inspection';

/** Jumlah baris yang ditambahkan setiap kali "Tampilkan lebih banyak" ditekan. */
export const HISTORY_PAGE_SIZE = 6;

/** Batas pengambilan dari backend; penyaringan dan penghitungan dilakukan di sisi klien. */
export const HISTORY_FETCH_LIMIT = 100;

/** Jumlah kartu rangka yang muncul saat menambah baris. */
export const HISTORY_APPEND_SKELETON_ROWS = 3;

/** Nilai ?status= pada URL. */
export type HistoryFilterValue = 'semua' | 'sakit' | 'sehat' | 'belum-pasti';

/** Nilai ?urut= pada URL. */
export type HistorySortValue = 'terbaru' | 'terlama';

export interface HistoryFilterOption {
  value: HistoryFilterValue;
  label: string;
  /** Null berarti semua status. */
  status: HistoryStatus | null;
  countKey: keyof HistoryCounts;
}

export const historyFilters: readonly HistoryFilterOption[] = [
  { value: 'semua', label: copy.riwayat.filters.all, status: null, countKey: 'all' },
  { value: 'sakit', label: copy.riwayat.filters.sick, status: 'diseased', countKey: 'sakit' },
  { value: 'sehat', label: copy.riwayat.filters.healthy, status: 'healthy', countKey: 'sehat' },
  {
    value: 'belum-pasti',
    label: copy.riwayat.filters.uncertain,
    status: 'uncertain',
    countKey: 'belumPasti',
  },
];

export const historySortOptions: readonly { value: HistorySortValue; label: string }[] = [
  { value: 'terbaru', label: copy.riwayat.sort.newest },
  { value: 'terlama', label: copy.riwayat.sort.oldest },
];

export const historyDefaults = {
  status: 'semua' as HistoryFilterValue,
  sort: 'terbaru' as HistorySortValue,
  shown: HISTORY_PAGE_SIZE,
};

export function parseHistoryStatus(raw: string | null): HistoryFilterValue {
  const match = historyFilters.find((option) => option.value === raw);
  return match ? match.value : historyDefaults.status;
}

export function parseHistorySort(raw: string | null): HistorySortValue {
  const match = historySortOptions.find((option) => option.value === raw);
  return match ? match.value : historyDefaults.sort;
}

/** Jumlah baris yang ditampilkan, selalu kelipatan halaman dan minimal satu halaman. */
export function parseHistoryShown(raw: string | null): number {
  const parsed = Number.parseInt(raw ?? '', 10);
  if (!Number.isFinite(parsed) || parsed < HISTORY_PAGE_SIZE) return historyDefaults.shown;
  return Math.ceil(parsed / HISTORY_PAGE_SIZE) * HISTORY_PAGE_SIZE;
}

export function statusOf(value: HistoryFilterValue): HistoryStatus | null {
  return historyFilters.find((option) => option.value === value)?.status ?? null;
}
