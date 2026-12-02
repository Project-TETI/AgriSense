import type { DiseaseCategory } from '@/lib/diseaseCategory';

/** Urutan tampilan chip penyebab; hanya kategori yang ada di data yang muncul. */
export const DISEASE_CATEGORY_ORDER: readonly DiseaseCategory[] = [
  'Jamur',
  'Bakteri',
  'Virus',
  'Hama',
  'Lainnya',
];

/** Lebar minimum yang memakai kartu bergambar besar; di bawahnya kartu baris. */
export const DISEASE_FEATURE_QUERY = '(min-width: 48rem)';

/** Nama parameter URL agar pencarian dan filter tetap setelah kembali dari detail. */
export const DISEASE_QUERY_PARAM = 'q';
export const DISEASE_CATEGORY_PARAM = 'cause';

/** Jumlah penyakit yang ditonjolkan di kartu Beranda. */
export const diseaseConfig = {
  highlightCount: 3,
} as const;
