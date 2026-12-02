/** Kontrak data katalog penyakit sesuai backend Go: /api/v1. */

export interface DiseaseApiPlant {
  id: string;
  name: string;
  display_name: string;
  description?: string;
  created_at: string;
}

export interface Disease {
  id: string;
  plant_id: string;
  class_name: string;
  display_name: string;
  cause: string;
  description: string;
  /** Bisa null dari backend (pointer *string). */
  symptoms: string | null;
  recommendation: string;
  plant: DiseaseApiPlant;
}

export interface DiseasesResponse {
  diseases: Disease[];
}

export interface DiseaseDetailResponse {
  disease: Disease;
}
