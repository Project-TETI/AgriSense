import { isInspectionResponseDto, type InspectionResponseDto } from '@/services/mappers/inspection';
import { toDashboardInspection, toDashboardSummary } from '@/services/mappers/dashboard';
import { fetchWithAuth } from '@/services/auth';
import type {
  DashboardInspection,
  DashboardInspectionListResponseDto,
  DashboardSummary,
  DashboardSummaryResponseDto,
} from '@/types/inspection';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? '';

function apiErrorMessage(payload: unknown): string | null {
  if (typeof payload !== 'object' || payload === null || !('error' in payload)) return null;
  const error = payload.error;
  if (
    typeof error !== 'object' ||
    error === null ||
    !('code' in error) ||
    !('message' in error) ||
    typeof error.code !== 'string' ||
    typeof error.message !== 'string'
  ) {
    return null;
  }
  return `${error.code}: ${error.message}`;
}

async function getDashboardJson<T>(path: string, signal: AbortSignal): Promise<T> {
  const response = await fetchWithAuth(path, {
    headers: { Accept: 'application/json' },
    signal,
  });

  const payload: unknown = await response.json();
  if (!response.ok) {
    throw new Error(apiErrorMessage(payload) ?? `Permintaan gagal: ${response.status}`);
  }
  return payload as T;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isInspectionListResponseDto(value: unknown): value is DashboardInspectionListResponseDto {
  if (
    !isRecord(value) ||
    !Array.isArray(value.inspections) ||
    typeof value.total !== 'number' ||
    !Number.isInteger(value.total) ||
    value.total < 0 ||
    typeof value.limit !== 'number' ||
    !Number.isInteger(value.limit) ||
    typeof value.offset !== 'number' ||
    !Number.isInteger(value.offset)
  ) {
    return false;
  }
  return value.inspections.every(isInspectionResponseDto);
}

export async function getDashboardSummary(signal: AbortSignal): Promise<DashboardSummary> {
  const payload = await getDashboardJson<DashboardSummaryResponseDto>(
    '/api/v1/inspections/summary?tz=Asia%2FJakarta',
    signal,
  );
  return toDashboardSummary(payload.summary);
}

export interface DashboardInspectionPage {
  inspections: DashboardInspection[];
  total: number;
}

export async function getDashboardInspectionPage(
  limit: number,
  offset: number,
  signal: AbortSignal,
): Promise<DashboardInspectionPage> {
  const query = new URLSearchParams({ limit: String(limit), offset: String(offset) });
  const payload = await getDashboardJson<unknown>(`/api/v1/inspections?${query}`, signal);
  if (!isInspectionListResponseDto(payload)) {
    throw new Error('Respons daftar pemeriksaan tidak valid');
  }
  return {
    inspections: payload.inspections.map((inspection) =>
    toDashboardInspection(inspection, API_BASE_URL),
    ),
    total: payload.total,
  };
}

export async function getRecentInspections(
  limit: number,
  signal: AbortSignal,
): Promise<DashboardInspection[]> {
  const page = await getDashboardInspectionPage(limit, 0, signal);
  return page.inspections;
}

export async function getInspectionDetail(
  id: string,
  signal: AbortSignal,
): Promise<InspectionResponseDto> {
  const payload = await getDashboardJson<unknown>(
    `/api/v1/inspections/${encodeURIComponent(id)}`,
    signal,
  );
  if (!isRecord(payload) || !isInspectionResponseDto(payload.inspection)) {
    throw new Error('Respons detail pemeriksaan tidak valid');
  }
  return payload.inspection;
}
