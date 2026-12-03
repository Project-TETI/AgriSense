import { resultSample } from '@/config/landing';
import { mockDiseases } from '@/mocks/diseases';
import { toInspectionResult, type InspectionResponseDto } from '@/services/mappers/inspection';
import type { InspectionResult } from '@/types/inspection';

/**
 * Hasil contoh untuk landing, dibentuk seperti respons backend lalu dipetakan
 * dengan mapper yang sama dengan Periksa, sehingga kartunya identik. Isi gejala
 * dan penanganan berasal dari katalog penyakit (mocks/diseases.ts).
 */
export function landingResultSample(): InspectionResult {
  const entry = mockDiseases.find(
    (disease) =>
      disease.class_name === resultSample.diseaseClass && disease.plant.name === resultSample.plant,
  );
  const displayName = entry?.display_name ?? resultSample.diseaseClass;

  const dto: InspectionResponseDto = {
    inspection_id: 'contoh-landing',
    plant: resultSample.plant,
    plant_display_name: resultSample.plantDisplayName,
    status: 'SUCCESS',
    condition: 'sick',
    detected_diseases: [
      {
        class_name: resultSample.diseaseClass,
        display_name: displayName,
        count: resultSample.spotCount,
        max_confidence: resultSample.confidence,
        catalog_available: Boolean(entry),
        disease_info: entry
          ? {
              class_name: entry.class_name,
              display_name: entry.display_name,
              cause: entry.cause,
              description: entry.description,
              symptoms: entry.symptoms,
              recommendation: entry.recommendation,
            }
          : null,
      },
    ],
    detections: [],
    image_url: resultSample.photo.src,
    latitude: null,
    longitude: null,
    created_at: new Date(0).toISOString(),
  };

  const result = toInspectionResult(dto);
  // Kartu contoh hanya memuat Gejala dan Yang perlu dilakukan; penyebab dan
  // deskripsi katalog tidak ditampilkan di landing.
  return {
    ...result,
    detectedDiseases: result.detectedDiseases.map((disease) => ({
      ...disease,
      info: disease.info
        ? { symptoms: disease.info.symptoms, actions: disease.info.actions }
        : undefined,
    })),
  };
}
