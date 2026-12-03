import { categoryOf, type DiseaseCategory } from '@/lib/diseaseCategory';
import type { Disease } from '@/types/disease';

export type DiseaseCategoryFilter = DiseaseCategory | 'Semua';

export interface DiseaseFacet {
  category: DiseaseCategory;
  count: number;
}

export interface DiseaseQuery {
  category: DiseaseCategoryFilter;
  search: string;
}

/** Pencarian tidak peka huruf besar-kecil dan mengabaikan spasi tepi. */
export function normalizeSearch(value: string): string {
  return value.trim().toLowerCase();
}

function matchesSearch(disease: Disease, search: string): boolean {
  if (!search) return true;
  return (
    disease.display_name.toLowerCase().includes(search) ||
    disease.description.toLowerCase().includes(search) ||
    (disease.symptoms?.toLowerCase().includes(search) ?? false)
  );
}

/** Saring menurut kata kunci saja; dipakai juga untuk menghitung isi tiap chip. */
export function filterBySearch(diseases: Disease[], search: string): Disease[] {
  const needle = normalizeSearch(search);
  return needle ? diseases.filter((disease) => matchesSearch(disease, needle)) : diseases;
}

export function filterDiseases(diseases: Disease[], query: DiseaseQuery): Disease[] {
  const byCategory =
    query.category === 'Semua'
      ? diseases
      : diseases.filter((disease) => categoryOf(disease.class_name) === query.category);
  return filterBySearch(byCategory, query.search);
}

/** Kategori yang benar-benar ada di data, urut sesuai daftar urutan yang diberikan. */
export function diseaseFacets(
  diseases: Disease[],
  order: readonly DiseaseCategory[],
): DiseaseFacet[] {
  const counts = new Map<DiseaseCategory, number>();
  for (const disease of diseases) {
    const category = categoryOf(disease.class_name);
    counts.set(category, (counts.get(category) ?? 0) + 1);
  }
  return order
    .map((category) => ({ category, count: counts.get(category) ?? 0 }))
    .filter((facet) => facet.count > 0);
}

export function hasActiveDiseaseQuery(query: DiseaseQuery): boolean {
  return query.category !== 'Semua' || normalizeSearch(query.search) !== '';
}
