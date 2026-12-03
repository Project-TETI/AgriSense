import { mockFieldCondition } from '@/mocks/dashboard';
import { isMockMode } from '@/lib/mock-mode';
import type { FieldCondition } from '@/types/inspection';

function isMockEnabled(): boolean {
  const value =
    typeof window === 'undefined'
      ? process.env.USE_MOCK ?? process.env.NEXT_PUBLIC_USE_MOCK
      : process.env.NEXT_PUBLIC_USE_MOCK;
  return isMockMode(false, value);
}

function getApiBaseUrl(): string {
  if (typeof window === 'undefined') {
    return process.env.INTERNAL_API_BASE_URL ?? process.env.NEXT_PUBLIC_API_BASE_URL ?? '';
  }
  return process.env.NEXT_PUBLIC_API_BASE_URL ?? '';
}

function mapWmoCode(code: number): FieldCondition['conditionKey'] {
  if (code <= 1) return 'clear';
  if (code <= 48) return 'cloudy';
  return 'rain';
}

export async function getFieldCondition(lat = -7.7956, lng = 110.3695): Promise<FieldCondition> {
  if (isMockEnabled()) return mockFieldCondition;
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m,relative_humidity_2m,weather_code`;
  const response = await fetch(url, { next: { revalidate: 600 } });
  if (!response.ok) {
    throw new Error(`Permintaan cuaca gagal: ${response.status}`);
  }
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
    throw new Error('Respons cuaca tidak valid');
  }
  return {
    temperatureCelsius: Math.round(cur.temperature_2m),
    humidityPercent: Math.round(cur.relative_humidity_2m),
    conditionKey: mapWmoCode(cur.weather_code),
  };
}
