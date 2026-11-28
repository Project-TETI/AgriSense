import Image from 'next/image';
import { Lightbulb } from 'lucide-react';
import { copy } from '@/lib/copy/id';
import { photoTips, samplePhotos } from '@/config/periksa';

export function PhotoTips() {
  return (
    <section aria-labelledby="photo-tips-title" className="glass-1 flex h-full flex-col gap-5 rounded-card p-5 md:p-6">
      <h2 id="photo-tips-title" className="flex items-center gap-2 text-title font-semibold text-ink">
        <Lightbulb className="h-5 w-5 shrink-0 text-brand-700" aria-hidden="true" />
        {copy.periksa.tips.heading}
      </h2>

      <ul className="flex flex-col gap-4">
        {photoTips.map((tip) => {
          const Icon = tip.icon;
          const text = copy.periksa.tips.items[tip.key];
          return (
            <li key={tip.key} className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-card bg-brand-50">
                <Icon className="h-5 w-5 text-brand-700" aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="block text-base font-semibold text-ink">{text.title}</span>
                <span className="block text-sm text-ink-muted">{text.body}</span>
              </span>
            </li>
          );
        })}
      </ul>

      <div className="border-t border-line pt-4">
        <h3 className="text-base font-semibold text-ink">{copy.periksa.samples.heading}</h3>
        <ul className="mt-3 grid grid-cols-2 gap-3">
          {samplePhotos.map((sample) => {
            const Icon = sample.icon;
            const text = copy.periksa.samples.items[sample.key];
            return (
              <li key={sample.key} className={`overflow-hidden rounded-card border p-2 ${sample.cardClass}`}>
                <Image
                  src={sample.src}
                  alt={text.alt}
                  width={320}
                  height={240}
                  sizes="(min-width: 1280px) 200px, 45vw"
                  loading="lazy"
                  className="aspect-[4/3] w-full rounded-card object-cover"
                />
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
      </div>
    </section>
  );
}
