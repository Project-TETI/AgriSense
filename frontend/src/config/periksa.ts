import { Sun, Focus, Leaf, Check, X, type LucideIcon } from 'lucide-react';
import { copy } from '@/lib/copy/id';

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
