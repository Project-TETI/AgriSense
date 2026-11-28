import { Lightbulb } from 'lucide-react';
import { copy } from '@/lib/copy/id';
import { photoTips } from '@/config/periksa';
import { SamplePhotos } from '@/components/periksa/SamplePhotos';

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
        <div className="mt-3">
          <SamplePhotos />
        </div>
      </div>
    </section>
  );
}
