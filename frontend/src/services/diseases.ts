import { isMockMode } from '@/lib/mock-mode';
import { mockDiseases } from '@/mocks/diseases';
import type { Disease, DiseaseDetailResponse, DiseasesResponse } from '@/types/disease';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? '';
const USE_MOCK = isMockMode(false);

async function getJson<T>(path: string): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: { Accept: 'application/json' },
    next: { revalidate: 60 },
  });
  if (response.status === 401) {
    throw new Error('UNAUTHORIZED');
  }
  if (response.status === 404) {
    throw new Error('NOT_FOUND');
  }
  if (!response.ok) {
    throw new Error(`Permintaan gagal: ${response.status}`);
  }
  return (await response.json()) as T;
}

/** Ambil semua penyakit dari katalog. */
export async function listDiseases(): Promise<Disease[]> {
  if (USE_MOCK) return mockDiseases;
  const payload = await getJson<DiseasesResponse>('/api/v1/diseases');
  return payload.diseases;
}

/** Ambil satu penyakit berdasarkan nama tanaman dan class_name. */
export async function getDiseaseDetail(
  plantName: string,
  className: string,
): Promise<Disease> {
  if (USE_MOCK) {
    const found = mockDiseases.find(
      (disease) => disease.plant.name === plantName && disease.class_name === className,
    );
    // Galat sama dengan 404 backend, jadi tampilan "tidak ditemukan" tetap dipakai.
    if (!found) throw new Error('NOT_FOUND');
    return found;
  }
  const payload = await getJson<DiseaseDetailResponse>(
    `/api/v1/plants/${encodeURIComponent(plantName)}/diseases/${encodeURIComponent(className)}`,
  );
  return payload.disease;
}
