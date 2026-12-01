import { DEFAULT_PLANT_CODE } from '@/config/upload';
import { getAccessToken } from '@/lib/auth-token';
import { isMockMode } from '@/lib/mock-mode';
import { isDemoKey, resolveMockInspection, MOCK_DELAY_MS, type DemoKey } from '@/mocks/inspection';
import {
  toInspectionError,
  toInspectionResult,
  type ApiErrorDto,
  type InspectionResponseDto,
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
export async function submitInspection(file: File, signal: AbortSignal): Promise<InspectionResult> {
  if (USE_MOCK) return submitMock(signal);

  const token = getAccessToken();
  if (!token) throw new InspectionError('unauthorized');

  const body = new FormData();
  body.append('plant', DEFAULT_PLANT_CODE);
  body.append('file', file);

  const timeout = new AbortController();
  const timer = setTimeout(() => timeout.abort(), CLIENT_TIMEOUT_MS);
  const onAbort = () => timeout.abort(signal.reason);
  signal.addEventListener('abort', onAbort, { once: true });

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}/api/v1/inspections`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
      body,
      signal: timeout.signal,
    });
  } catch (cause) {
    if (signal.aborted) throw cause;
    throw new InspectionError('network');
  } finally {
    clearTimeout(timer);
    signal.removeEventListener('abort', onAbort);
  }

  if (!response.ok) {
    const payload = (await response.json().catch(() => null)) as ApiErrorDto | null;
    throw toInspectionError(response.status, payload?.error?.code);
  }

  return toInspectionResult((await response.json()) as InspectionResponseDto);
}
