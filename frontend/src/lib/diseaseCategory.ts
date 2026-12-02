/**
 * Pemetaan class_name → kategori penyebab.
 *
 * TODO: Minta backend menambahkan kolom `category` di response penyakit
 * agar tidak perlu derivasi di sisi klien.
 */

export type DiseaseCategory = 'Jamur' | 'Bakteri' | 'Virus' | 'Hama' | 'Lainnya';

const CLASS_TO_CATEGORY: Record<string, DiseaseCategory> = {
  early_blight: 'Jamur',
  late_blight: 'Jamur',
  leaf_mold: 'Jamur',
  septoria_leaf_spot: 'Jamur',
  target_spot: 'Jamur',
  bacterial_spot: 'Bakteri',
  mosaic_virus: 'Virus',
  yellow_leaf_curl_virus: 'Virus',
  twospotted_spider_mite: 'Hama',
};

/** Kembalikan kategori penyebab berdasarkan class_name; unknown → "Lainnya". */
export function categoryOf(className: string): DiseaseCategory {
  return CLASS_TO_CATEGORY[className] ?? 'Lainnya';
}
