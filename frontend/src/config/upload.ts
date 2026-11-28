/** Batas unggah foto daun; dipakai validasi dan teks bantuan. */
const MAX_SIZE_MB = 5;

export const upload = {
  maxSizeMb: MAX_SIZE_MB,
  maxSizeBytes: MAX_SIZE_MB * 1024 * 1024,
  allowedMimeTypes: ['image/jpeg', 'image/png'] as const,
  allowedExtensions: ['jpg', 'jpeg', 'png'] as const,
  /** Nilai atribut accept pada <input type="file">. */
  accept: 'image/jpeg,image/png',
} as const;
