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

/** ---- Hasil pemeriksaan untuk tampilan halaman Periksa ---- */

export type InspectionOutcome = 'healthy' | 'diseased' | 'uncertain';

export interface InspectionInfo {
  about?: string;
  cause?: string;
  symptoms?: string;
  actions?: string[];
}

export interface InspectionResult {
  id: string;
  outcome: InspectionOutcome;
  plantName: string;
  diseaseName?: string;
  /** 0-100. */
  confidencePercent: number;
  catalogAvailable: boolean;
  info?: InspectionInfo;
}

export type InspectionErrorKind =
  | 'blurry'
  | 'not_leaf'
  | 'network'
  | 'service'
  | 'unauthorized'
  | 'size'
  | 'format';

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
