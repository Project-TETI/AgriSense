import { upload } from '@/config/upload';

export type PhotoCheck = 'ok' | 'format' | 'size';

function extensionOf(name: string): string {
  const dot = name.lastIndexOf('.');
  return dot === -1 ? '' : name.slice(dot + 1).toLowerCase();
}

/** Cek MIME, ekstensi, lalu ukuran berkas. */
export function validatePhoto(file: File): PhotoCheck {
  const mimeOk = (upload.allowedMimeTypes as readonly string[]).includes(file.type);
  const extensionOk = (upload.allowedExtensions as readonly string[]).includes(extensionOf(file.name));
  if (!mimeOk || !extensionOk) return 'format';
  if (file.size > upload.maxSizeBytes) return 'size';
  return 'ok';
}
