/** Jenis galat permintaan yang punya tampilannya sendiri di layar Riwayat. */
export type RequestErrorKind = 'notFound' | 'unauthorized' | 'general';

/**
 * Baca kode galat dari pesan Error. Service melempar 'NOT_FOUND' untuk 404 dan
 * 'UNAUTHORIZED' untuk 401 (termasuk dari pembaruan sesi yang gagal), sedangkan galat
 * backend lain berbentuk '<KODE>: <pesan>'. Fungsi murni, tanpa akses jaringan.
 */
export function requestErrorKind(error: unknown): RequestErrorKind {
  const message = error instanceof Error ? error.message : '';
  const code = message.split(':')[0].trim();
  if (code === 'NOT_FOUND') return 'notFound';
  if (code === 'UNAUTHORIZED') return 'unauthorized';
  return 'general';
}
