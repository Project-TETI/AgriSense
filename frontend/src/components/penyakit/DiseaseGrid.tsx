import { DiseaseCard, type DiseaseCardVariant } from '@/components/penyakit/DiseaseCard';
import type { Disease } from '@/types/disease';

interface DiseaseGridProps {
  diseases: Disease[];
  variant: DiseaseCardVariant;
}

/** Baris ringkas di layar sempit, grid kartu bergambar mulai md. */
export function DiseaseGrid({ diseases, variant }: DiseaseGridProps) {
  const isRow = variant === 'row';

  return (
    <ul className={isRow ? 'flex flex-col gap-3' : 'grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3'}>
      {diseases.map((disease, index) => (
        <li key={disease.id} className={isRow ? 'flex flex-col' : 'flex'}>
          <DiseaseCard disease={disease} variant={variant} priority={!isRow && index === 0} />
        </li>
      ))}
    </ul>
  );
}
