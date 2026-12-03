import { confidencePercent, formatPredictionClass } from '@/lib/format';
import {
  InspectionError,
  type DetectedDisease,
  type DetectedDiseaseDto,
  type DetectionBox,
  type DetectionBoxDto,
  type InspectionInfo,
  type InspectionMetadata,
  type InspectionResult,
} from '@/types/inspection';

/** Cermin JSON respons 201 dari backend/internal/inspection/dto.go. */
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
  status: InspectionResponseStatus;
  condition: 'healthy' | 'sick' | 'uncertain';
  detected_diseases: DetectedDiseaseDto[];
  detections: DetectionBoxDto[];
  is_blurry?: boolean | null;
  blur_score?: number | null;
  image_url: string;
  latitude: number | null;
  longitude: number | null;
  created_at: string;
  message?: string;
  metadata?: {
    image_width?: number;
    image_height?: number;
    inference_time_ms?: number;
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

function isDetectedDiseaseDto(value: unknown): value is DetectedDiseaseDto {
  return (
    isRecord(value) &&
    typeof value.class_name === 'string' &&
    typeof value.display_name === 'string' &&
    typeof value.count === 'number' &&
    typeof value.max_confidence === 'number' &&
    Number.isFinite(value.max_confidence) &&
    typeof value.catalog_available === 'boolean' &&
    (value.disease_info === null || isDiseaseInfoDto(value.disease_info))
  );
}

function isDetectionBoxDto(value: unknown): value is DetectionBoxDto {
  return (
    isRecord(value) &&
    typeof value.class_name === 'string' &&
    typeof value.display_name === 'string' &&
    typeof value.confidence === 'number' &&
    Number.isFinite(value.confidence) &&
    Array.isArray(value.bbox) &&
    value.bbox.length === 4 &&
    value.bbox.every((n) => typeof n === 'number' && Number.isFinite(n))
  );
}

export function isInspectionResponseDto(value: unknown): value is InspectionResponseDto {
  if (!isRecord(value)) return false;
  return (
    typeof value.inspection_id === 'string' &&
    value.inspection_id.length > 0 &&
    typeof value.plant === 'string' &&
    typeof value.plant_display_name === 'string' &&
    (value.status === 'SUCCESS' || value.status === 'UNCERTAIN') &&
    (value.condition === 'healthy' || value.condition === 'sick' || value.condition === 'uncertain') &&
    Array.isArray(value.detected_diseases) &&
    value.detected_diseases.every(isDetectedDiseaseDto) &&
    Array.isArray(value.detections) &&
    value.detections.every(isDetectionBoxDto) &&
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

function toMetadata(dto: InspectionResponseDto): InspectionMetadata | undefined {
  const meta = dto.metadata;
  const bbox =
    meta &&
    Array.isArray(meta.leaf_bbox) &&
    meta.leaf_bbox.length === 4 &&
    meta.leaf_bbox.every((n) => typeof n === 'number' && Number.isFinite(n))
      ? (meta.leaf_bbox as [number, number, number, number])
      : undefined;
  const isBlurry = meta?.is_blurry === true || dto.is_blurry === true;
  const blurScore =
    typeof meta?.blur_score === 'number'
      ? meta.blur_score
      : typeof dto.blur_score === 'number'
        ? dto.blur_score
        : undefined;
  if (!meta && !isBlurry && blurScore === undefined) return undefined;
  return {
    imageWidth: typeof meta?.image_width === 'number' ? meta.image_width : undefined,
    imageHeight: typeof meta?.image_height === 'number' ? meta.image_height : undefined,
    isBlurry,
    blurScore,
    leafBbox: bbox,
    leafConfidence: typeof meta?.leaf_confidence === 'number' ? meta.leaf_confidence : undefined,
  };
}

export function toInspectionResult(dto: InspectionResponseDto): InspectionResult {
  const plantName = dto.plant_display_name;
  const metadata = toMetadata(dto);

  const detectedDiseases: DetectedDisease[] = dto.detected_diseases.map((d) => {
    const catalogAvailable = d.catalog_available && d.disease_info !== null;
    return {
      className: d.class_name,
      displayName: d.display_name || formatPredictionClass(d.class_name),
      count: d.count,
      confidencePercent: confidencePercent(d.max_confidence),
      catalogAvailable,
      info: catalogAvailable && d.disease_info ? toInfo(d.disease_info) : undefined,
    };
  });

  const detections: DetectionBox[] = dto.detections.map((b) => ({
    className: b.class_name,
    displayName: b.display_name || formatPredictionClass(b.class_name),
    confidencePercent: confidencePercent(b.confidence),
    bbox: b.bbox,
  }));

  const maxScore =
    dto.detected_diseases.length > 0
      ? Math.max(...dto.detected_diseases.map((d) => d.max_confidence))
      : dto.detections.length > 0
        ? Math.max(...dto.detections.map((d) => d.confidence))
        : 0;
  const confidence = confidencePercent(maxScore);

  const outcome =
    dto.condition === 'uncertain' || dto.status === 'UNCERTAIN'
      ? 'uncertain'
      : dto.condition === 'healthy' || detectedDiseases.length === 0
        ? 'healthy'
        : 'diseased';

  return {
    id: dto.inspection_id,
    outcome,
    plantName,
    imageUrl: dto.image_url,
    detectedDiseases,
    detections,
    confidencePercent: confidence,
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
