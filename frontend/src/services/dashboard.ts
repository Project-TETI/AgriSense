import {
  mockDiseaseGuides,
  mockFieldCondition,
  mockUser,
} from '@/mocks/dashboard';
import { isMockMode } from '@/lib/mock-mode';
import type {
  DashboardUser,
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

export async function getDiseaseGuides(limit: number): Promise<DiseaseGuide[]> {
  if (isMockEnabled()) return mockDiseaseGuides.slice(0, limit);
  const payload = await getJson<{ data: DiseaseGuide[] }>(`/api/v1/diseases?limit=${limit}`);
  return payload.data;
}

export async function getCurrentUser(): Promise<DashboardUser> {
  return mockUser;
}

export async function getFieldCondition(): Promise<FieldCondition> {
  return mockFieldCondition;
}
