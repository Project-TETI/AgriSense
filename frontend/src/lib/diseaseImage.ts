import { diseaseImageConfig } from '@/config/disease-image';

export function diseaseImageSrc(plant: string, className: string): string {
  return `${diseaseImageConfig.basePath}/${encodeURIComponent(plant)}/${encodeURIComponent(className)}${diseaseImageConfig.extension}`;
}
