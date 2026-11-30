import {
  HISTORY_FETCH_LIMIT,
  statusOf,
  type HistoryFilterValue,
  type HistorySortValue,
} from '@/config/history';
import { mockHistory } from '@/mocks/history';
import { toHistoryItem } from '@/services/mappers/history';
import type { HistoryCounts, HistoryItem, HistoryPage, Inspection } from '@/types/inspection';

const USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK !== 'false';
const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? '';

/** Peragaan keadaan tampilan; hanya hidup saat NEXT_PUBLIC_USE_MOCK bernilai 'true'. */
export const DEMO_ENABLED = process.env.NEXT_PUBLIC_USE_MOCK === 'true';

export type HistoryDemo = 'kosong' | 'filter-kosong' | 'gagal' | 'memuat';

const DEMO_VALUES: readonly HistoryDemo[] = ['kosong', 'filter-kosong', 'gagal', 'memuat'];

export function parseHistoryDemo(raw: string | null): HistoryDemo | null {
  if (!DEMO_ENABLED) return null;
  return DEMO_VALUES.find((value) => value === raw) ?? null;
}

export interface HistoryQuery {
  status: HistoryFilterValue;
  sort: HistorySortValue;
  limit: number;
  offset: number;
  demo?: HistoryDemo | null;
}

const EMPTY_COUNTS: HistoryCounts = { all: 0, sakit: 0, sehat: 0, belumPasti: 0 };

function countsOf(items: HistoryItem[]): HistoryCounts {
  return {
    all: items.length,
    sakit: items.filter((item) => item.status === 'diseased').length,
    sehat: items.filter((item) => item.status === 'healthy').length,
    belumPasti: items.filter((item) => item.status === 'uncertain').length,
  };
}

function sortItems(items: HistoryItem[], sort: HistorySortValue): HistoryItem[] {
  const direction = sort === 'terlama' ? 1 : -1;
  return [...items].sort(
    (a, b) => direction * (new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()),
  );
}

/** Saring, urutkan, dan potong satu kumpulan riwayat utuh menjadi satu halaman. */
function pageFrom(all: HistoryItem[], query: HistoryQuery): HistoryPage {
  const status = statusOf(query.status);
  const filtered = status === null ? all : all.filter((item) => item.status === status);
  const sorted = sortItems(filtered, query.sort);
  return {
    items: sorted.slice(query.offset, query.offset + query.limit),
    total: filtered.length,
    counts: countsOf(all),
  };
}

async function getJson<T>(path: string): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: { Accept: 'application/json' },
    next: { revalidate: 60 },
  });
  if (!response.ok) {
    throw new Error(`Permintaan gagal: ${response.status}`);
  }
  return (await response.json()) as T;
}

export async function listHistory(query: HistoryQuery): Promise<HistoryPage> {
  if (USE_MOCK) {
    const demo = DEMO_ENABLED ? (query.demo ?? null) : null;
    if (demo === 'memuat') return new Promise<HistoryPage>(() => {});
    if (demo === 'gagal') throw new Error('Riwayat gagal dimuat');
    if (demo === 'kosong') return { items: [], total: 0, counts: EMPTY_COUNTS };
    if (demo === 'filter-kosong') {
      return { items: [], total: mockHistory.length, counts: countsOf(mockHistory) };
    }
    return pageFrom(mockHistory, query);
  }

  // Backend belum punya endpoint riwayat tersaring, jadi dipakai daftar pemeriksaan yang sudah
  // ada (sama dengan dashboard), lalu penyaringan dan penghitungan dilakukan di sisi klien.
  const payload = await getJson<{ data: Inspection[] }>(
    `/api/v1/inspections?limit=${HISTORY_FETCH_LIMIT}`,
  );
  return pageFrom(payload.data.map(toHistoryItem), query);
}
