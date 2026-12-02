import { DiseaseCard } from '@/components/penyakit/DiseaseCard';
import type { Disease } from '@/types/disease';

interface DiseaseGridProps {
  diseases: Disease[];
}

export function DiseaseGrid({ diseases }: DiseaseGridProps) {
  return (
    <ul className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
      {diseases.map((disease, index) => (
        <li key={disease.id} className="flex">
          <DiseaseCard disease={disease} priority={index === 0} />
        </li>
      ))}
    </ul>
  );
}
