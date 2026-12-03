import { confidenceLevelThresholds, type ConfidenceLevel } from '@/config/periksa';
import { copy, fillCopy } from '@/lib/copy/id';
import type { InspectionResult } from '@/types/inspection';

/** Kata tingkat yakin untuk persen 0-100, memakai ambang di config/periksa. */
export function confidenceLevelOf(percent: number): ConfidenceLevel {
  if (percent >= confidenceLevelThresholds.high) return 'high';
  if (percent >= confidenceLevelThresholds.medium) return 'medium';
  return 'low';
}

export function confidenceLevelLabel(percent: number): string {
  return copy.periksa.resultCard.confidenceLevel[confidenceLevelOf(percent)];
}

/** "A", "A dan B", "A, B dan C". */
function joinNames(names: string[]): string {
  if (names.length <= 1) return names[0] ?? '';
  return `${names.slice(0, -1).join(', ')}${copy.periksa.resultCard.listJoiner}${names[names.length - 1]}`;
}

/** Judul kartu hasil sebagai kalimat sehari-hari, dari nama tanaman dan penyakit di data. */
export function resultHeadline(result: InspectionResult): string {
  const texts = copy.periksa.resultCard;
  const plant = result.plantName.toLocaleLowerCase('id-ID');

  if (result.outcome === 'uncertain') return texts.headlineUncertain;
  if (result.outcome === 'diseased' && result.detectedDiseases.length > 0) {
    return fillCopy(texts.headlineDiseased, {
      plant,
      disease: joinNames(result.detectedDiseases.map((disease) => disease.displayName)),
    });
  }
  return fillCopy(texts.headlineHealthy, { plant });
}
