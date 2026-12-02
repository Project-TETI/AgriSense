import { confidencePercent, formatPredictionClass } from '@/lib/format';
import {
  InspectionError,
  type InspectionInfo,
  type InspectionMetadata,
  type InspectionResult,
} from '@/types/inspection';

/** Kelas yang menandakan daun sehat (ml/weights/<plant>/class_names.json). */
const HEALTHY_CLASS = 'healthy';

/** Cermin JSON respons 201 dari backend/internal/inspection/handler.go. */
export interface DiseaseInfoDto {
  class_name: string;
  display_name: string;
  cause: string;
  description: string;
  symptoms: string | null;
  recommendation: string;
}

type InspectionResponseStatus = 'SUCCESS' | 'UNCERTAIN';

export interface InspectionResponseDto {
  inspection_id: string;
  plant: string;
  plant_display_name: string;
  predicted_class: string;
  confidence_score: number;
  status: InspectionResponseStatus;
  disease_info: DiseaseInfoDto | null;
  catalog_available: boolean | null;
  image_url: string;
  latitude: number | null;
  longitude: number | null;
  created_at: string;
  message?: string;
  metadata?: {
    is_blurry?: boolean;
    blur_score?: number;
    leaf_bbox?: number[];
    leaf_confidence?: number;
  };
}

export interface ApiErrorDto {
  error?: { code?: string; message?: string };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isDiseaseInfoDto(value: unknown): value is DiseaseInfoDto {
  if (!isRecord(value)) return false;
  return (
    typeof value.class_name === 'string' &&
    typeof value.display_name === 'string' &&
    typeof value.cause === 'string' &&
    typeof value.description === 'string' &&
    (value.symptoms === null || typeof value.symptoms === 'string') &&
    typeof value.recommendation === 'string'
  );
}

function isNullableFiniteNumber(value: unknown): value is number | null {
  return value === null || (typeof value === 'number' && Number.isFinite(value));
}

export function isInspectionResponseDto(value: unknown): value is InspectionResponseDto {
  if (!isRecord(value)) return false;
  return (
    typeof value.inspection_id === 'string' &&
    value.inspection_id.length > 0 &&
    typeof value.plant === 'string' &&
    typeof value.plant_display_name === 'string' &&
    typeof value.predicted_class === 'string' &&
    value.predicted_class.length > 0 &&
    typeof value.confidence_score === 'number' &&
    Number.isFinite(value.confidence_score) &&
    value.confidence_score >= 0 &&
    value.confidence_score <= 1 &&
    ((value.status === 'SUCCESS' && value.predicted_class !== 'unknown') ||
      (value.status === 'UNCERTAIN' && value.predicted_class === 'unknown')) &&
    (value.disease_info === null || isDiseaseInfoDto(value.disease_info)) &&
    (value.catalog_available === null || typeof value.catalog_available === 'boolean') &&
    typeof value.image_url === 'string' &&
    value.image_url.length > 0 &&
    isNullableFiniteNumber(value.latitude) &&
    isNullableFiniteNumber(value.longitude) &&
    typeof value.created_at === 'string' &&
    !Number.isNaN(Date.parse(value.created_at)) &&
    (!('message' in value) || typeof value.message === 'string')
  );
}

function splitLines(value: string): string[] | undefined {
  if (!value) return undefined;
  const lines = value
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
  return lines.length > 0 ? lines : undefined;
}

function toInfo(dto: DiseaseInfoDto): InspectionInfo | undefined {
  const info: InspectionInfo = {
    about: dto.description || undefined,
    cause: dto.cause || undefined,
    symptoms: dto.symptoms ?? undefined,
    actions: splitLines(dto.recommendation),
  };
  const hasContent = Object.values(info).some((value) => value !== undefined);
  return hasContent ? info : undefined;
}

function toMetadata(dto: InspectionResponseDto['metadata']): InspectionMetadata | undefined {
  if (!dto) return undefined;
  const bbox =
    Array.isArray(dto.leaf_bbox) &&
    dto.leaf_bbox.length === 4 &&
    dto.leaf_bbox.every((n) => typeof n === 'number' && Number.isFinite(n))
      ? (dto.leaf_bbox as [number, number, number, number])
      : undefined;
  return {
    isBlurry: dto.is_blurry === true,
    blurScore: typeof dto.blur_score === 'number' ? dto.blur_score : undefined,
    leafBbox: bbox,
    leafConfidence: typeof dto.leaf_confidence === 'number' ? dto.leaf_confidence : undefined,
  };
}

export function toInspectionResult(dto: InspectionResponseDto): InspectionResult {
  const plantName = dto.plant_display_name;
  const confidence = confidencePercent(dto.confidence_score);
  const metadata = toMetadata(dto.metadata);

  if (dto.status === 'UNCERTAIN') {
    return { id: dto.inspection_id, outcome: 'uncertain', plantName, confidencePercent: confidence, catalogAvailable: false, metadata };
  }

  if (dto.predicted_class === HEALTHY_CLASS) {
    return { id: dto.inspection_id, outcome: 'healthy', plantName, confidencePercent: confidence, catalogAvailable: true, metadata };
  }

  const catalogAvailable = dto.catalog_available === true && dto.disease_info !== null;
  return {
    id: dto.inspection_id,
    outcome: 'diseased',
    plantName,
    confidencePercent: confidence,
    catalogAvailable,
    diseaseName: catalogAvailable
      ? (dto.disease_info?.display_name ?? formatPredictionClass(dto.predicted_class))
      : formatPredictionClass(dto.predicted_class),
    info: catalogAvailable && dto.disease_info ? toInfo(dto.disease_info) : undefined,
    metadata,
  };
}

/** Peta status HTTP + kode backend ke jenis galat yang dikenali tampilan. */
export function toInspectionError(status: number, code?: string): InspectionError {
  if (code === 'INVALID_LOCATION') return new InspectionError('invalid_location');
  if (code === 'LOCATION_NOT_FOUND') return new InspectionError('location_not_found');
  if (code === 'LOCATION_PLANT_MISMATCH') return new InspectionError('location_plant_mismatch');
  if (code === 'INVALID_PLANT') return new InspectionError('invalid_plant');
  if (code === 'INVALID_COORDINATES') return new InspectionError('invalid_coordinates');
  if (code === 'ML_UNAVAILABLE') return new InspectionError('ml_unavailable');
  if (code === 'ML_INVALID_RESPONSE') return new InspectionError('ml_invalid_response');
  if (code === 'BLURRY_IMAGE') return new InspectionError('blurry');
  if (code === 'NOT_LEAF') return new InspectionError('not_leaf');
  if (status === 401) return new InspectionError('unauthorized');
  if (status === 413 || code === 'FILE_TOO_LARGE') return new InspectionError('size');
  if (status === 400) {
    const isFormat = code === 'INVALID_IMAGE' || code === 'ML_INPUT_REJECTED';
    return new InspectionError(isFormat ? 'format' : 'service');
  }
  if (status === 503) return new InspectionError('ml_unavailable');
  if (status === 502) return new InspectionError('ml_invalid_response');
  return new InspectionError('service');
}
