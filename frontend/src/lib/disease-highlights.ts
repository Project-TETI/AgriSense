import type { Disease } from '@/types/disease';

/**
 * Penyakit yang ditonjolkan di Beranda: N item pertama dengan urutan
 * yang sama seperti daftar Info Penyakit.
 */
export function diseaseHighlights(diseases: Disease[], count: number): Disease[] {
  return diseases.slice(0, Math.max(count, 0));
}
