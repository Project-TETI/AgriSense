import Image from 'next/image';
import { copy } from '@/lib/copy/id';
import { samplePhotos } from '@/config/periksa';

export function SamplePhotos() {
  return (
    <ul className="grid grid-cols-2 gap-3">
      {samplePhotos.map((sample) => {
        const Icon = sample.icon;
        const text = copy.periksa.samples.items[sample.key];
        return (
          <li
            key={sample.key}
            className={`group cursor-zoom-in overflow-hidden rounded-card border p-2 ${sample.cardClass}`}
          >
            <span className="block overflow-hidden rounded-card">
              <Image
                src={sample.src}
                alt={text.alt}
                width={320}
                height={240}
                sizes="(min-width: 1280px) 200px, 45vw"
                loading="lazy"
                className="aspect-[4/3] w-full object-cover transition-transform duration-300 ease-out group-hover:scale-110 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
              />
            </span>
            <div className="mt-2 flex items-start gap-2">
              <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-pill ${sample.markerClass}`}>
                <Icon className="h-4 w-4 text-white" aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className={`block text-base font-bold ${sample.titleClass}`}>{text.title}</span>
                <span className="block text-sm text-ink-muted">{text.body}</span>
              </span>
            </div>
          </li>
        );
      })}
    </ul>
  );
}