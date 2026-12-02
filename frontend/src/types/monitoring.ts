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
