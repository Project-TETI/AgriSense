import { PLANT_DISPLAY_NAMES } from '@/config/upload';
import {
  InspectionError,
  type InspectionInfo,
  type InspectionResult,
  type InspectionStatus,
} from '@/types/inspection';

/** Kelas yang menandakan daun sehat (ml/weights/<plant>/class_names.json). */
const HEALTHY_CLASS = 'healthy';

/** Cermin JSON respons 201 dari backend/internal/inspection/handler.go. */
export interface DiseaseInfoDto {
  class_name: string;
  display_name: string;
  cause: string | null;
  description: string | null;
  symptoms: string | null;
  recommendation: string | null;
}

export interface InspectionResponseDto {
  inspection_id: string;
  plant: string;
  predicted_class: string;
  confidence_score: number;
  status: InspectionStatus;
  disease_info: DiseaseInfoDto | null;
  catalog_available: boolean | null;
  image_url: string;
  created_at: string;
  message?: string;
}

export interface ApiErrorDto {
  error?: { code?: string; message?: string };
}

function prettifyClassName(className: string): string {
  return className
    .split(/[_\s]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

function splitLines(value: string | null): string[] | undefined {
  if (!value) return undefined;
  const lines = value
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
  return lines.length > 0 ? lines : undefined;
}

function toInfo(dto: DiseaseInfoDto): InspectionInfo | undefined {
  const info: InspectionInfo = {
    about: dto.description ?? undefined,
    cause: dto.cause ?? undefined,
    symptoms: dto.symptoms ?? undefined,
    actions: splitLines(dto.recommendation),
  };
  const hasContent = Object.values(info).some((value) => value !== undefined);
  return hasContent ? info : undefined;
}

export function toInspectionResult(dto: InspectionResponseDto): InspectionResult {
  const plantName = PLANT_DISPLAY_NAMES[dto.plant] ?? prettifyClassName(dto.plant);
  const confidencePercent = Math.round(Math.min(Math.max(dto.confidence_score, 0), 1) * 100);

  if (dto.status === 'UNCERTAIN') {
    return { id: dto.inspection_id, outcome: 'uncertain', plantName, confidencePercent, catalogAvailable: false };
  }

  if (dto.predicted_class === HEALTHY_CLASS) {
    return { id: dto.inspection_id, outcome: 'healthy', plantName, confidencePercent, catalogAvailable: true };
  }

  const catalogAvailable = dto.catalog_available === true && dto.disease_info !== null;
  return {
    id: dto.inspection_id,
    outcome: 'diseased',
    plantName,
    confidencePercent,
    catalogAvailable,
    diseaseName: catalogAvailable
      ? (dto.disease_info?.display_name ?? prettifyClassName(dto.predicted_class))
      : prettifyClassName(dto.predicted_class),
    info: catalogAvailable && dto.disease_info ? toInfo(dto.disease_info) : undefined,
  };
}

/** Peta status HTTP + kode backend ke jenis galat yang dikenali tampilan. */
export function toInspectionError(status: number, code?: string): InspectionError {
  if (code === 'BLURRY_IMAGE') return new InspectionError('blurry');
  if (code === 'NOT_LEAF') return new InspectionError('not_leaf');
  if (status === 401) return new InspectionError('unauthorized');
  if (status === 413 || code === 'FILE_TOO_LARGE') return new InspectionError('size');
  if (status === 400) {
    const isFormat = code === 'INVALID_IMAGE' || code === 'ML_INPUT_REJECTED';
    return new InspectionError(isFormat ? 'format' : 'service');
  }
  return new InspectionError('service');
}
