import { MAP_POINT_LIMIT } from '@/config/map';
import { isMockMode } from '@/lib/mock-mode';
import {
  MOCK_MAP_DELAY_MS,
  mockCreateLocation,
  mockListLocations,
  mockLocationInspectionPage,
  mockLocationMap,
  mockPlants,
} from '@/mocks/monitoring';
import { fetchWithAuth } from '@/services/auth';
import type {
  CreateLocationRequestDto,
  LocationInspectionDto,
  LocationInspectionPageDto,
  LocationMapPointDto,
  MonitoringLocationDto,
  MonitoringCondition,
  PlantDto,
} from '@/types/monitoring';

const USE_MOCK = isMockMode(false);

/** Jeda tiruan yang tetap menghormati pembatalan permintaan. */
function mockDelay(signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, MOCK_MAP_DELAY_MS);
    signal.addEventListener(
      'abort',
      () => {
        clearTimeout(timer);
        reject(new DOMException('Aborted', 'AbortError'));
      },
      { once: true },
    );
  });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNullableString(value: unknown): value is string | null {
  return value === null || typeof value === 'string';
}

function isNullableFiniteNumber(value: unknown): value is number | null {
  return value === null || (typeof value === 'number' && Number.isFinite(value));
}

function isCondition(value: unknown): value is MonitoringCondition | null {
  return value === null || value === 'healthy' || value === 'sick' || value === 'uncertain';
}

function isPlant(value: unknown): value is PlantDto {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.name === 'string' &&
    typeof value.display_name === 'string' &&
    (!('description' in value) || typeof value.description === 'string') &&
    typeof value.created_at === 'string' &&
    !Number.isNaN(Date.parse(value.created_at))
  );
}

function isMonitoringLocation(value: unknown): value is MonitoringLocationDto {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.name === 'string' &&
    typeof value.plant === 'string' &&
    typeof value.plant_display_name === 'string' &&
    typeof value.latitude === 'number' &&
    Number.isFinite(value.latitude) &&
    typeof value.longitude === 'number' &&
    Number.isFinite(value.longitude) &&
    typeof value.created_at === 'string' &&
    !Number.isNaN(Date.parse(value.created_at))
  );
}

function isLocationMapPoint(value: unknown): value is LocationMapPointDto {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.latest_inspection_id === 'string' &&
    typeof value.name === 'string' &&
    typeof value.plant === 'string' &&
    typeof value.latitude === 'number' &&
    Number.isFinite(value.latitude) &&
    typeof value.longitude === 'number' &&
    Number.isFinite(value.longitude) &&
    typeof value.status === 'string' &&
    isNullableString(value.predicted_class) &&
    isNullableFiniteNumber(value.confidence) &&
    typeof value.created_at === 'string' &&
    !Number.isNaN(Date.parse(value.created_at)) &&
    isCondition(value.condition)
  );
}

function isDiseaseInfo(value: unknown): value is NonNullable<LocationInspectionDto['disease_info']> {
  return (
    isRecord(value) &&
    typeof value.class_name === 'string' &&
    typeof value.display_name === 'string' &&
    typeof value.cause === 'string' &&
    typeof value.description === 'string' &&
    isNullableString(value.symptoms) &&
    typeof value.recommendation === 'string'
  );
}

function isLocationInspection(value: unknown): value is LocationInspectionDto {
  return (
    isRecord(value) &&
    typeof value.inspection_id === 'string' &&
    typeof value.plant === 'string' &&
    typeof value.plant_display_name === 'string' &&
    typeof value.predicted_class === 'string' &&
    typeof value.confidence_score === 'number' &&
    Number.isFinite(value.confidence_score) &&
    typeof value.status === 'string' &&
    (value.disease_info === null || isDiseaseInfo(value.disease_info)) &&
    (value.catalog_available === null || typeof value.catalog_available === 'boolean') &&
    typeof value.image_url === 'string' &&
    isNullableString(value.location_id) &&
    isNullableFiniteNumber(value.latitude) &&
    isNullableFiniteNumber(value.longitude) &&
    typeof value.created_at === 'string' &&
    !Number.isNaN(Date.parse(value.created_at)) &&
    (!('message' in value) || typeof value.message === 'string')
  );
}

function isLocationInspectionPage(value: unknown): value is LocationInspectionPageDto {
  return (
    isRecord(value) &&
    Array.isArray(value.inspections) &&
    value.inspections.every(isLocationInspection) &&
    typeof value.total === 'number' &&
    Number.isInteger(value.total) &&
    value.total >= 0 &&
    typeof value.limit === 'number' &&
    Number.isInteger(value.limit) &&
    typeof value.offset === 'number' &&
    Number.isInteger(value.offset)
  );
}

function apiErrorMessage(payload: unknown): string | null {
  if (!isRecord(payload) || !isRecord(payload.error)) return null;
  return typeof payload.error.message === 'string' ? payload.error.message : null;
}

async function getJson(path: string, signal: AbortSignal, init: RequestInit = {}): Promise<unknown> {
  const headers = new Headers(init.headers);
  headers.set('Accept', 'application/json');
  const response = await fetchWithAuth(path, {
    ...init,
    headers,
    cache: 'no-store',
    signal,
  });

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new Error(response.ok ? 'Respons dari server tidak dapat dibaca.' : `Permintaan gagal (${response.status}).`);
  }
  if (!response.ok) {
    throw new Error(apiErrorMessage(payload) ?? `Permintaan gagal (${response.status}).`);
  }
  return payload;
}

export async function getPlants(signal: AbortSignal): Promise<PlantDto[]> {
  if (USE_MOCK) {
    await mockDelay(signal);
    return mockPlants;
  }
  const payload = await getJson('/api/v1/plants', signal);
  if (!isRecord(payload) || !Array.isArray(payload.plants) || !payload.plants.every(isPlant)) {
    throw new Error('Data tanaman dari server tidak sesuai.');
  }
  return payload.plants;
}

export async function listLocations(signal: AbortSignal): Promise<MonitoringLocationDto[]> {
  if (USE_MOCK) {
    await mockDelay(signal);
    return mockListLocations();
  }
  const payload = await getJson('/api/v1/locations', signal);
  if (!isRecord(payload) || !Array.isArray(payload.locations) || !payload.locations.every(isMonitoringLocation)) {
    throw new Error('Data lokasi dari server tidak sesuai.');
  }
  return payload.locations;
}

export async function createLocation(
  request: CreateLocationRequestDto,
  signal: AbortSignal,
): Promise<MonitoringLocationDto> {
  if (USE_MOCK) {
    await mockDelay(signal);
    return mockCreateLocation(request);
  }
  const payload = await getJson('/api/v1/locations', signal, {
    method: 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify(request),
  });
  if (!isRecord(payload) || !isMonitoringLocation(payload.location)) {
    throw new Error('Data lokasi dari server tidak sesuai.');
  }
  return payload.location;
}

export async function getLocationMap(signal: AbortSignal): Promise<LocationMapPointDto[]> {
  if (USE_MOCK) {
    await mockDelay(signal);
    return mockLocationMap();
  }
  const payload = await getJson(`/api/v1/locations/map?limit=${MAP_POINT_LIMIT}`, signal);
  if (!isRecord(payload) || !Array.isArray(payload.points) || !payload.points.every(isLocationMapPoint)) {
    throw new Error('Data peta dari server tidak sesuai.');
  }
  return payload.points;
}

export async function getLocationInspectionPage(
  locationId: string,
  limit: number,
  offset: number,
  signal: AbortSignal,
): Promise<LocationInspectionPageDto> {
  if (USE_MOCK) {
    await mockDelay(signal);
    return mockLocationInspectionPage(locationId, limit, offset);
  }
  const query = new URLSearchParams({ limit: String(limit), offset: String(offset) });
  const path = `/api/v1/locations/${encodeURIComponent(locationId)}/inspections?${query}`;
  const payload = await getJson(path, signal);
  if (!isLocationInspectionPage(payload)) {
    throw new Error('Data riwayat dari server tidak sesuai.');
  }
  return payload;
}
