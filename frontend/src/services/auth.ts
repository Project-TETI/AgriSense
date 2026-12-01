import { isMockMode } from '@/lib/mock-mode';

const USE_MOCK = isMockMode(true);
const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? '';

/** Kunci sesi klien; dalam mode mock inilah yang dikosongkan saat keluar. */
export const SESSION_STORAGE_KEY = 'agrisense:session';

function clearClientSession(): void {
  try {
    localStorage.removeItem(SESSION_STORAGE_KEY);
    sessionStorage.removeItem(SESSION_STORAGE_KEY);
  } catch {
    // Storage diblokir: tidak ada yang perlu dibersihkan.
  }
}

/** Kontrak backend: POST /api/v1/auth/logout dengan cookie sesi. */
export async function logout(): Promise<void> {
  if (USE_MOCK) {
    clearClientSession();
    return;
  }

  const response = await fetch(`${API_BASE_URL}/api/v1/auth/logout`, {
    method: 'POST',
    credentials: 'include',
    headers: { Accept: 'application/json' },
  });

  if (!response.ok) {
    throw new Error(`Gagal keluar: ${response.status}`);
  }

  clearClientSession();
}
