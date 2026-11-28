/** Kontrak data sesuai PRD AgriSense (backend Go: /api/v1). */

export type InspectionStatus = 'SUCCESS' | 'UNCERTAIN' | 'REJECTED';

export type SeverityLevel = 'NONE' | 'LOW' | 'MEDIUM' | 'HIGH';

export interface DiseaseInfo {
  display_name: string;
  severity_level: SeverityLevel;
}

export interface Inspection {
  id: string;
  /** Nama tanaman yang difoto, mis. "Tomat Cherry". */
  crop_name: string;
  status: InspectionStatus;
  /** Label mentah model, mis. "tomato_early_blight". */
  predicted_class: string;
  /** Rentang 0–1. */
  confidence_score: number;
  /** ISO-8601. */
  created_at: string;
  thumbnail_url: string;
  disease_info: DiseaseInfo | null;
}

export interface WeeklyActivityPoint {
  /** Kunci hari (lihat copy.chart.days). */
  dayKey: 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';
  count: number;
}

export interface DashboardSummary {
  totalInspections: number;
  healthyCount: number;
  needsActionCount: number;
  weeklyActivity: WeeklyActivityPoint[];
}

export interface DiseaseGuide {
  id: string;
  display_name: string;
  latin_name: string;
  summary: string;
  thumbnail_url: string;
}

export interface FieldCondition {
  temperatureCelsius: number;
  humidityPercent: number;
  /** Kunci cuaca (lihat copy.weather). */
  conditionKey: 'clear' | 'cloudy' | 'rain';
}

export interface DashboardUser {
  name: string;
}
