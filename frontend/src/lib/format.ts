import { copy } from '@/lib/copy/id';

const LOCALE = 'id-ID';
const TIME_ZONE = 'Asia/Jakarta';

export type GreetingKey = 'morning' | 'afternoon' | 'evening' | 'night';

export function greetingKeyFor(date: Date): GreetingKey {
  const hour = date.getHours();
  if (hour < 11) return 'morning';
  if (hour < 15) return 'afternoon';
  if (hour < 19) return 'evening';
  return 'night';
}

export function greetingFor(date: Date): string {
  return copy.greeting[greetingKeyFor(date)];
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat(LOCALE).format(value);
}

export function formatPredictionClass(className: string): string {
  return className
    .split(/[_\s]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

/** Terima 0–1, tampilkan sebagai persen bulat. */
export function confidencePercent(score: number): number {
  return Math.round(Math.min(Math.max(score, 0), 1) * 100);
}

export function formatConfidencePercent(percent: number): string {
  return `${formatNumber(percent)}%`;
}

export function formatConfidence(score: number): string {
  return formatConfidencePercent(confidencePercent(score));
}

/** Tanggal & jam pendek satu baris untuk baris daftar, mis. "2 Des 2026, 15.00". */
export function formatDateTimeShort(isoDate: string): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return '-';
  return new Intl.DateTimeFormat(LOCALE, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: TIME_ZONE,
  }).format(parsed);
}

export function formatDateTime(isoDate: string): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return '-';
  return new Intl.DateTimeFormat(LOCALE, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: TIME_ZONE,
  }).format(parsed);
}

const DAY_KEYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'] as const;

export type DayKey = (typeof DAY_KEYS)[number];

export function dayKeyOf(date: Date): DayKey {
  return DAY_KEYS[date.getDay()];
}

/** Tanggal panjang untuk top bar, mis. "Jumat, 28 November 2026". */
export function formatToday(date: Date): string {
  return new Intl.DateTimeFormat(LOCALE, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

export function formatPercent(ratio: number): string {
  return new Intl.NumberFormat(LOCALE, { style: 'percent', maximumFractionDigits: 0 }).format(
    Math.min(Math.max(ratio, 0), 1),
  );
}

/** Ukuran berkas ringkas dalam format id-ID, mis. "2,4 MB". */
export function formatFileSize(bytes: number): string {
  const kilobyte = 1024;
  const megabyte = kilobyte * kilobyte;
  const useMegabyte = bytes >= megabyte;
  const value = useMegabyte ? bytes / megabyte : bytes / kilobyte;
  const formatted = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 }).format(value);
  return `${formatted} ${useMegabyte ? 'MB' : 'KB'}`;
}

export function formatTemperature(celsius: number): string {
  return `${new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 }).format(celsius)}°C`;
}

const historyTimeFormat = new Intl.DateTimeFormat(LOCALE, { hour: '2-digit', minute: '2-digit' });
const historyDateFormat = new Intl.DateTimeFormat(LOCALE, {
  weekday: 'long',
  day: 'numeric',
  month: 'short',
});
const historyMonthFormat = new Intl.DateTimeFormat(LOCALE, { month: 'long', year: 'numeric' });

/** Hanya jam untuk kelompok Hari ini / Kemarin, mis. "14.20". */
export function formatHistoryTime(isoDate: string): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return '';
  return historyTimeFormat.format(parsed);
}

/** Tanggal dan jam untuk kelompok lain, mis. "Rabu, 25 Nov, 10.15". */
export function formatHistoryDateTime(isoDate: string): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return '';
  return `${historyDateFormat.format(parsed)}, ${historyTimeFormat.format(parsed)}`;
}

/** Label kelompok bulan, mis. "Oktober 2026". */
export function formatHistoryMonth(date: Date): string {
  return historyMonthFormat.format(date);
}
