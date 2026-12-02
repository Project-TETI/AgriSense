import {
  mockDiseaseGuides,
  mockFieldCondition,
} from '@/mocks/dashboard';
import { isMockMode } from '@/lib/mock-mode';
import type {
  DiseaseGuide,
  FieldCondition,
} from '@/types/inspection';

function isMockEnabled(): boolean {
  const value =
    typeof window === 'undefined'
      ? process.env.USE_MOCK ?? process.env.NEXT_PUBLIC_USE_MOCK
      : process.env.NEXT_PUBLIC_USE_MOCK;
  return isMockMode(true, value);
}

function getApiBaseUrl(): string {
  if (typeof window === 'undefined') {
    return process.env.INTERNAL_API_BASE_URL ?? process.env.NEXT_PUBLIC_API_BASE_URL ?? '';
  }
  return process.env.NEXT_PUBLIC_API_BASE_URL ?? '';
}

async function getJson<T>(path: string): Promise<T> {
  const response = await fetch(`${getApiBaseUrl()}${path}`, {
    headers: { Accept: 'application/json' },
    next: { revalidate: 60 },
  });
  if (!response.ok) {
    throw new Error(`Permintaan gagal: ${response.status}`);
  }
  return (await response.json()) as T;
}

interface BackendDiseaseItem {
  id: string;
  class_name?: string;
  display_name: string;
  cause?: string;
  description?: string;
  plant?: { name?: string };
}

export async function getDiseaseGuides(limit: number): Promise<DiseaseGuide[]> {
  if (isMockEnabled()) return mockDiseaseGuides.slice(0, limit);
  try {
    const payload = await getJson<{ diseases?: BackendDiseaseItem[]; data?: DiseaseGuide[] }>(
      `/api/v1/diseases?limit=${limit}`,
    );
    if (Array.isArray(payload.data)) return payload.data;
    const rows = payload.diseases ?? [];
    return rows.map((d, i) => ({
      id: d.plant?.name && d.class_name ? `${d.plant.name}/${d.class_name}` : d.id,
      display_name: d.display_name,
      latin_name: d.cause ?? '',
      summary: d.description ?? d.cause ?? '',
      thumbnail_url: mockDiseaseGuides[i % mockDiseaseGuides.length]?.thumbnail_url ?? '/images/hawar-daun.jpg',
    }));
  } catch {
    return mockDiseaseGuides.slice(0, limit);
  }
}

function mapWmoCode(code: number): FieldCondition['conditionKey'] {
  if (code <= 1) return 'clear';
  if (code <= 48) return 'cloudy';
  return 'rain';
}

export async function getFieldCondition(lat = -7.7956, lng = 110.3695): Promise<FieldCondition> {
  if (isMockEnabled()) return mockFieldCondition;
  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m,relative_humidity_2m,weather_code`;
    const response = await fetch(url, { next: { revalidate: 600 } });
    if (!response.ok) return mockFieldCondition;
    const data = (await response.json()) as {
      current?: {
        temperature_2m?: number;
        relative_humidity_2m?: number;
        weather_code?: number;
      };
    };
    const cur = data.current;
    if (
      typeof cur?.temperature_2m !== 'number' ||
      typeof cur?.relative_humidity_2m !== 'number' ||
      typeof cur?.weather_code !== 'number'
    ) {
      return mockFieldCondition;
    }
    return {
      temperatureCelsius: Math.round(cur.temperature_2m),
      humidityPercent: Math.round(cur.relative_humidity_2m),
      conditionKey: mapWmoCode(cur.weather_code),
    };
  } catch {
    return mockFieldCondition;
  }
}
