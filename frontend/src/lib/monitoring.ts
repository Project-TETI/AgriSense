import type { MonitoringCondition } from '@/types/monitoring';

const CLASS_CODE_PATTERN = /^[a-z0-9]+(_[a-z0-9]+)*$/;

export function conditionFromInspection(
  status: string,
  predictedClass: string | null,
): MonitoringCondition | null {
  if (predictedClass === null || !CLASS_CODE_PATTERN.test(predictedClass)) return null;
  if (status === 'SUCCESS' && predictedClass === 'healthy') return 'healthy';
  if (status === 'SUCCESS' && predictedClass !== 'unknown') return 'sick';
  if (status === 'UNCERTAIN' && predictedClass === 'unknown') return 'uncertain';
  return null;
}
