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
  dayKey: DayKey;
  count: number;
}

export type DayKey = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';

export interface DashboardSummary {
  totalInspections: number;
  healthyCount: number;
  needsActionCount: number;
  uncertainCount: number;
  weeklyActivity: WeeklyActivityPoint[];
}

export interface DashboardSummaryDto {
  total_inspections: number;
  healthy_count: number;
  needs_action_count: number;
  uncertain_count: number;
  weekly_activity: DashboardWeeklyActivityDto[];
}

export interface DashboardSummaryResponseDto {
  summary: DashboardSummaryDto;
}

export interface DashboardWeeklyActivityDto {
  date: string;
  day_key: string;
  count: number;
}

export interface DashboardDiseaseInfoDto {
  class_name: string;
  display_name: string;
  cause: string;
  description: string;
  symptoms: string | null;
  recommendation: string;
}

export interface DetectedDiseaseDto {
  class_name: string;
  display_name: string;
  count: number;
  max_confidence: number;
  catalog_available: boolean;
  disease_info: DashboardDiseaseInfoDto | null;
}

export interface DetectionBoxDto {
  class_name: string;
  display_name: string;
  confidence: number;
  bbox: [number, number, number, number];
}

export interface DashboardInspectionDto {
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
  latitude: number | null;
  longitude: number | null;
  created_at: string;
  message?: string;
}

export interface DashboardInspectionListResponseDto {
  inspections: DashboardInspectionDto[];
  total: number;
  limit: number;
  offset: number;
}

export interface DashboardInspection {
  id: string;
  plantName: string;
  resultName: string;
  status: HistoryStatus;
  /** Backend confidence_score, on the 0–1 scale. */
  confidenceScore: number;
  createdAt: string;
  imageUrl: string;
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

/** ---- Hasil pemeriksaan untuk tampilan halaman Periksa ---- */

export type InspectionOutcome = 'healthy' | 'diseased' | 'uncertain';

export interface InspectionInfo {
  about?: string;
  cause?: string;
  symptoms?: string;
  actions?: string[];
}

export interface InspectionMetadata {
  imageWidth?: number;
  imageHeight?: number;
  isBlurry?: boolean;
  blurScore?: number;
  leafBbox?: [number, number, number, number];
  leafConfidence?: number;
}

export interface DetectedDisease {
  className: string;
  displayName: string;
  count: number;
  /** 0-100. */
  confidencePercent: number;
  catalogAvailable: boolean;
  info?: InspectionInfo;
}

export interface DetectionBox {
  className: string;
  displayName: string;
  /** 0-100. */
  confidencePercent: number;
  bbox: [number, number, number, number];
}

export interface InspectionResult {
  id: string;
  outcome: InspectionOutcome;
  plantName: string;
  imageUrl?: string;
  detectedDiseases: DetectedDisease[];
  detections: DetectionBox[];
  /** 0-100. */
  confidencePercent: number;
  metadata?: InspectionMetadata;
}

export type InspectionErrorKind =
  | 'blurry'
  | 'not_leaf'
  | 'network'
  | 'service'
  | 'unauthorized'
  | 'size'
  | 'format'
  | 'invalid_location'
  | 'location_not_found'
  | 'location_plant_mismatch';

export class InspectionError extends Error {
  readonly kind: InspectionErrorKind;

  constructor(kind: InspectionErrorKind) {
    super(kind);
    this.name = 'InspectionError';
    this.kind = kind;
  }
}

/** ---- Riwayat pemeriksaan (halaman /riwayat) ---- */

export type HistoryStatus = 'healthy' | 'diseased' | 'uncertain';

export interface HistoryItem {
  id: string;
  plantName: string;
  /** Nama hasil yang dibaca petani: nama penyakit, "Daun sehat", atau "Belum pasti". */
  resultName: string;
  status: HistoryStatus;
  /** 0-100. */
  confidencePercent: number;
  /** ISO-8601. */
  createdAt: string;
  thumbnailUrl?: string;
}

export interface HistoryCounts {
  all: number;
  sakit: number;
  sehat: number;
  belumPasti: number;
}

export interface HistoryPage {
  items: HistoryItem[];
  total: number;
  counts: HistoryCounts;
}
