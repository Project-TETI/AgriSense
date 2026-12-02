import { DEFAULT_PLANT_CODE } from '@/config/upload';
import { isMockMode } from '@/lib/mock-mode';
import { isDemoKey, resolveMockInspection, MOCK_DELAY_MS, type DemoKey } from '@/mocks/inspection';
import { resolveImageUrl } from '@/services/mappers/dashboard';
import { fetchWithAuth } from '@/services/auth';
import {
  isInspectionResponseDto,
  toInspectionError,
  toInspectionResult,
  type ApiErrorDto,
} from '@/services/mappers/inspection';
import { InspectionError, type InspectionResult } from '@/types/inspection';

const USE_MOCK = isMockMode(false);
const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? '';
const CLIENT_TIMEOUT_MS = 30_000;

export { isMockMode } from '@/lib/mock-mode';

/** Kunci demo hanya dibaca di mode mock. */
export function readDemoKey(): DemoKey | null {
  if (!USE_MOCK || typeof window === 'undefined') return null;
  const value = new URLSearchParams(window.location.search).get('demo');
  return isDemoKey(value) ? value : null;
}

function wait(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    signal.addEventListener(
      'abort',
      () => {
        clearTimeout(timer);
        reject(signal.reason instanceof Error ? signal.reason : new DOMException('Aborted', 'AbortError'));
      },
      { once: true },
    );
  });
}

async function submitMock(signal: AbortSignal): Promise<InspectionResult> {
  const demo = readDemoKey();
  await wait(MOCK_DELAY_MS, signal);
  return resolveMockInspection(demo);
}

/** Satu kali kirim; tidak ada percobaan ulang otomatis karena request belum idempoten. */
export async function submitInspection(
  file: File,
  signal: AbortSignal,
  plantCode: string = DEFAULT_PLANT_CODE,
  locationId?: string | null,
): Promise<InspectionResult> {
  if (USE_MOCK) return submitMock(signal);

  const body = new FormData();
  body.append('plant', plantCode);
  body.append('file', file);
  if (locationId) body.append('location_id', locationId);

  const request = new AbortController();
  const timer = setTimeout(() => request.abort(), CLIENT_TIMEOUT_MS);
  const onAbort = () => request.abort(signal.reason);
  if (signal.aborted) onAbort();
  else signal.addEventListener('abort', onAbort, { once: true });

  try {
    const response = await fetchWithAuth('/api/v1/inspections', {
      method: 'POST',
      headers: { Accept: 'application/json' },
      body,
      signal: request.signal,
    });

    if (!response.ok) {
      let payload: ApiErrorDto | null = null;
      try {
        payload = (await response.json()) as ApiErrorDto;
      } catch (cause) {
        if (request.signal.aborted) throw cause;
      }
      throw toInspectionError(response.status, payload?.error?.code);
    }

    let payload: unknown;
    try {
      payload = await response.json();
    } catch (cause) {
      if (request.signal.aborted) throw cause;
      throw new InspectionError('service');
    }
    if (!isInspectionResponseDto(payload)) throw new InspectionError('service');
    return {
      ...toInspectionResult(payload),
      imageUrl: resolveImageUrl(payload.image_url, API_BASE_URL),
    };
  } catch (cause) {
    if (signal.aborted) throw cause;
    if (request.signal.aborted) throw new InspectionError('network');
    if (cause instanceof InspectionError) throw cause;
    if (cause instanceof Error && cause.message === 'UNAUTHORIZED') {
      throw new InspectionError('unauthorized');
    }
    throw new InspectionError('network');
  } finally {
    clearTimeout(timer);
    signal.removeEventListener('abort', onAbort);
  }
}
