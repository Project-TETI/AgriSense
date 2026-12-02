import type { DetectedDiseaseDto, DetectionBoxDto } from '@/types/inspection';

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
  created_at: string;
  condition: MonitoringCondition | null;
  detected_classes: string[];
}

export interface LocationInspectionDto {
  inspection_id: string;
  plant: string;
  plant_display_name: string;
  status: string;
  condition: string;
  detected_diseases: DetectedDiseaseDto[];
  detections: DetectionBoxDto[];
  is_blurry?: boolean | null;
  blur_score?: number | null;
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
  detectedClasses: string[];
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
