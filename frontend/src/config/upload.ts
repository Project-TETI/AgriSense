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

/** Kode tanaman katalog backend (backend/data/catalog/tomato.json). */
export const DEFAULT_PLANT_CODE = 'tomato';

/** Kode tanaman -> nama yang dibaca petani. */
export const PLANT_DISPLAY_NAMES: Record<string, string> = {
  tomato: 'Tomat',
  rice: 'Padi',
  maize: 'Jagung',
  chili: 'Cabai',
};

export interface PlantOption {
  code: string;
  label: string;
  available: boolean;
}

export const PLANT_OPTIONS: readonly PlantOption[] = [
  { code: 'tomato', label: 'Tomat', available: true },
  { code: 'rice', label: 'Padi', available: false },
  { code: 'maize', label: 'Jagung', available: false },
];
