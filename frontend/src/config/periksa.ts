import {
  Sun,
  Focus,
  Leaf,
  Check,
  X,
  CircleCheck,
  CircleAlert,
  CircleHelp,
  type LucideIcon,
} from 'lucide-react';
import { copy } from '@/lib/copy/id';
import type { InspectionOutcome } from '@/types/inspection';

export type TipKey = keyof typeof copy.periksa.tips.items;
export type SampleKey = keyof typeof copy.periksa.samples.items;

export interface PhotoTipConfig {
  key: TipKey;
  icon: LucideIcon;
}

export interface SamplePhotoConfig {
  key: SampleKey;
  src: string;
  icon: LucideIcon;
  /** Kelas token status untuk kartu contoh. */
  cardClass: string;
  markerClass: string;
  titleClass: string;
}

export const photoTips: PhotoTipConfig[] = [
  { key: 'light', icon: Sun },
  { key: 'focus', icon: Focus },
  { key: 'single', icon: Leaf },
];

export const samplePhotos: SamplePhotoConfig[] = [
  {
    key: 'good',
    src: '/images/contoh-daun-baik.png',
    icon: Check,
    cardClass: 'border-status-healthy-line bg-status-healthy-soft',
    markerClass: 'bg-status-healthy',
    titleClass: 'text-status-healthy-ink',
  },
  {
    key: 'poor',
    src: '/images/contoh-daun-kurang-baik.png',
    icon: X,
    cardClass: 'border-status-danger-line bg-status-danger-soft',
    markerClass: 'bg-status-danger',
    titleClass: 'text-status-danger-ink',
  },
];


/**
 * Ambang kata tingkat yakin (persen 0-100, batas bawah inklusif). Di bawah
 * medium dibaca "Kurang yakin".
 */
export const confidenceLevelThresholds = {
  high: 80,
  medium: 60,
} as const;

export type ConfidenceLevel = keyof typeof copy.periksa.resultCard.confidenceLevel;

/** Nada warna di bar tingkat yakin. 'brand' = bawaan netral untuk daftar. */
export type MeterTone = 'brand' | 'healthy' | 'sick' | 'neutral';

export const meterToneClasses: Record<MeterTone, { track: string; fill: string }> = {
  brand: { track: 'bg-brand-200', fill: 'bg-brand-600' },
  healthy: { track: 'bg-status-healthy-soft', fill: 'bg-status-healthy' },
  sick: { track: 'bg-status-danger-soft', fill: 'bg-status-danger' },
  neutral: { track: 'bg-line', fill: 'bg-ink-muted' },
};

export interface ResultToneConfig {
  /** Label status kecil di atas judul. */
  label: string;
  labelClass: string;
  icon: LucideIcon;
  iconClass: string;
  meterTone: MeterTone;
}

/**
 * Warna status hanya di label, ikon, dan meter; latar kartu tetap netral.
 * "Belum pasti" sengaja memakai token netral (bukan kuning/krem).
 */
export const resultTones: Record<InspectionOutcome, ResultToneConfig> = {
  healthy: {
    label: copy.status.healthy,
    labelClass: 'border-status-healthy-line bg-status-healthy-soft text-status-healthy-ink',
    icon: CircleCheck,
    iconClass: 'text-status-healthy',
    meterTone: 'healthy',
  },
  diseased: {
    label: copy.status.sick,
    labelClass: 'border-status-danger-line bg-status-danger-soft text-status-danger-ink',
    icon: CircleAlert,
    iconClass: 'text-status-danger',
    meterTone: 'sick',
  },
  uncertain: {
    label: copy.status.uncertain,
    labelClass: 'border-line bg-white text-ink',
    icon: CircleHelp,
    iconClass: 'text-ink-muted',
    meterTone: 'neutral',
  },
};

export type UncertainTipKey = keyof typeof copy.periksa.uncertainTips;

/** Saran saat hasil belum pasti; isi teks di copy.periksa.uncertainTips. */
export const uncertainTips: { key: UncertainTipKey; icon: LucideIcon }[] = [
  { key: 'light', icon: Sun },
  { key: 'focus', icon: Focus },
  { key: 'angle', icon: Leaf },
];
