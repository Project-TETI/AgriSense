export type MonitoringCondition = 'healthy' | 'sick' | 'uncertain';

export interface PlantDto {
  id: string;
  name: string;
  display_name: string;
  description?: string;
  created_at: string;
}

export interface MonitoringLocationDto {
  id: string;
  name: string;
  plant: string;
  plant_display_name: string;
  latitude: number;
  longitude: number;
  created_at: string;
}

export interface CreateLocationRequestDto {
  name: string;
  plant: string;
  latitude: number;
  longitude: number;
}

export interface LocationMapPointDto {
  id: string;
  latest_inspection_id: string;
  name: string;
  plant: string;
  latitude: number;
  longitude: number;
  status: string;
  predicted_class: string | null;
  confidence: number | null;
  created_at: string;
  condition: MonitoringCondition | null;
}

export interface LocationInspectionDto {
  inspection_id: string;
  plant: string;
  plant_display_name: string;
  predicted_class: string;
  confidence_score: number;
  status: string;
  disease_info: {
    class_name: string;
    display_name: string;
    cause: string;
    description: string;
    symptoms: string | null;
    recommendation: string;
  } | null;
  catalog_available: boolean | null;
  image_url: string;
  location_id: string | null;
  latitude: number | null;
  longitude: number | null;
  created_at: string;
  message?: string;
}

export interface LocationInspectionPageDto {
  inspections: LocationInspectionDto[];
  total: number;
  limit: number;
  offset: number;
}

/** Satu lokasi siap tampil: daftar lokasi digabung dengan pemeriksaan terakhirnya. */
export interface MonitoringLocation {
  id: string;
  name: string;
  plant: string;
  plantDisplayName: string;
  latitude: number;
  longitude: number;
  /** null berarti lokasi belum punya pemeriksaan yang bisa dinilai. */
  condition: MonitoringCondition | null;
  inspected: boolean;
  latestInspectionId: string | null;
  inspectionStatus: string | null;
  predictedClass: string | null;
  confidence: number | null;
  inspectedAt: string | null;
}

/** Angka kartu ringkasan peta. */
export interface MonitoringCounts {
  total: number;
  healthy: number;
  sick: number;
  uncertain: number;
  unavailable: number;
}
