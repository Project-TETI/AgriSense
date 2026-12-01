import { getAccessToken } from '@/lib/auth-token';
import { toDashboardInspection, toDashboardSummary } from '@/services/mappers/dashboard';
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
  const token = getAccessToken();
  if (!token) throw new Error('UNAUTHORIZED');

  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: { Accept: 'application/json', Authorization: `Bearer ${token}` },
    cache: 'no-store',
    signal,
  });
  if (response.status === 401) throw new Error('UNAUTHORIZED');

  const payload: unknown = await response.json();
  if (!response.ok) {
    throw new Error(apiErrorMessage(payload) ?? `Permintaan gagal: ${response.status}`);
  }
  return payload as T;
}

export async function getDashboardSummary(signal: AbortSignal): Promise<DashboardSummary> {
  const payload = await getDashboardJson<DashboardSummaryResponseDto>(
    '/api/v1/inspections/summary?tz=Asia%2FJakarta',
    signal,
  );
  return toDashboardSummary(payload.summary);
}

export async function getRecentInspections(
  limit: number,
  signal: AbortSignal,
): Promise<DashboardInspection[]> {
  const payload = await getDashboardJson<DashboardInspectionListResponseDto>(
    `/api/v1/inspections?limit=${limit}`,
    signal,
  );
  return payload.inspections.map((inspection) => toDashboardInspection(inspection, API_BASE_URL));
}
