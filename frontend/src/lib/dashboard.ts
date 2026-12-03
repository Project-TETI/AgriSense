import { dayKeyOf } from '@/lib/format';
import type {
  DashboardInspection,
  DashboardSummary,
  DayKey,
  WeeklyActivityPoint,
} from '@/types/inspection';

/**
 * Urutan tampilan hari pada grafik, satu-satunya sumber urutan.
 * Label tiap kunci ada di copy.chart.days.
 */
export const WEEKDAY_ORDER: readonly DayKey[] = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];

/** Jumlah hari yang ditampilkan grafik aktivitas, termasuk hari ini. */
export const WEEK_LENGTH = WEEKDAY_ORDER.length;

/**
 * Tinggi terendah batang grafik dalam persen.
 * Batang tetap terlihat saat belum ada pemeriksaan, jadi grafik tidak hilang.
 */
export const MIN_BAR_PERCENT = 6;

/** Kunci tanggal lokal (tahun-bulan-hari) untuk mengelompokkan pemeriksaan per hari. */
function localDateKey(date: Date): string {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()].join('-');
}

/** Tujuh hari terakhir, urut dari paling lama hingga hari ini. */
export function weekDays(today: Date): Date[] {
  const year = today.getFullYear();
  const month = today.getMonth();
  const date = today.getDate();
  return Array.from(
    { length: WEEK_LENGTH },
    (_, index) => new Date(year, month, date - (WEEK_LENGTH - 1 - index)),
  );
}

function countPerDay(inspections: DashboardInspection[], today: Date): WeeklyActivityPoint[] {
  const counts = new Map<string, number>();
  for (const inspection of inspections) {
    const created = new Date(inspection.createdAt);
    if (Number.isNaN(created.getTime())) continue;
    const key = localDateKey(created);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return weekDays(today).map((day) => ({
    dayKey: dayKeyOf(day),
    count: counts.get(localDateKey(day)) ?? 0,
  }));
}

/** Ringkasan beranda diturunkan sepenuhnya dari daftar pemeriksaan. */
export function summarizeInspections(
  inspections: DashboardInspection[],
  today: Date,
): DashboardSummary {
  const countByStatus = (status: DashboardInspection['status']): number =>
    inspections.filter((inspection) => inspection.status === status).length;

  return {
    totalInspections: inspections.length,
    healthyCount: countByStatus('healthy'),
    needsActionCount: countByStatus('diseased'),
    uncertainCount: countByStatus('uncertain'),
    weeklyActivity: countPerDay(inspections, today),
  };
}

/** Pemeriksaan terbaru lebih dulu, dibatasi sebanyak limit. */
export function recentInspections(
  inspections: DashboardInspection[],
  limit: number,
): DashboardInspection[] {
  return [...inspections]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, limit);
}

/**
 * Satu halaman daftar pemeriksaan: terbaru lebih dulu, lalu dipotong sesuai offset dan
 * limit, dengan total seluruh daftar. Urutan dan parameternya sama dengan daftar backend.
 */
export function inspectionPage(
  inspections: DashboardInspection[],
  limit: number,
  offset: number,
): { inspections: DashboardInspection[]; total: number } {
  const sorted = [...inspections].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );
  const start = Math.max(offset, 0);
  const end = limit > 0 ? start + limit : start;
  return { inspections: sorted.slice(start, end), total: sorted.length };
}

/** Bagian daun sehat dari pemeriksaan yang hasilnya sudah pasti (0–1). */
export function healthyRatio(summary: DashboardSummary): number {
  const known = summary.healthyCount + summary.needsActionCount;
  return known > 0 ? summary.healthyCount / known : 0;
}

/**
 * Lengkapi grafik menjadi tujuh hari terakhir.
 * Hari tanpa data tetap muncul dengan hitungan nol.
 */
export function weeklyPoints(
  points: WeeklyActivityPoint[],
  today: Date,
): WeeklyActivityPoint[] {
  const counts = new Map(points.map((point) => [point.dayKey, point.count]));
  return weekDays(today).map((day) => {
    const dayKey = dayKeyOf(day);
    return { dayKey, count: counts.get(dayKey) ?? 0 };
  });
}

/**
 * Urutkan titik ke urutan tetap Sen–Min.
 * Kunci hari yang tidak dikenal atau berulang diabaikan; hari tanpa data jadi nol.
 */
export function orderByWeekday(points: WeeklyActivityPoint[]): WeeklyActivityPoint[] {
  const byDay = new Map<DayKey, WeeklyActivityPoint>();
  for (const point of points) {
    if (!WEEKDAY_ORDER.includes(point.dayKey) || byDay.has(point.dayKey)) continue;
    byDay.set(point.dayKey, point);
  }
  return WEEKDAY_ORDER.map((dayKey) => byDay.get(dayKey) ?? { dayKey, count: 0 });
}

/** Titik siap tampil: tujuh hari terakhir yang berakhir hari ini, diurutkan Sen–Min. */
export function chartPoints(points: WeeklyActivityPoint[], today: Date): WeeklyActivityPoint[] {
  return orderByWeekday(weeklyPoints(points, today));
}

export function isWeekEmpty(points: WeeklyActivityPoint[]): boolean {
  return points.every((point) => point.count === 0);
}

/** Tinggi batang grafik dalam persen, tidak pernah lebih rendah dari MIN_BAR_PERCENT. */
export function barHeightPercent(count: number, max: number): number {
  const ratio = max > 0 ? count / max : 0;
  return Math.max(Math.round(ratio * 100), MIN_BAR_PERCENT);
}

export function maxCount(points: WeeklyActivityPoint[]): number {
  return Math.max(...points.map((point) => point.count), 0);
}
