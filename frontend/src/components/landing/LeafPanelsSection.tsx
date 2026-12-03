'use client';

import { revealMotion } from '@/config/landing';
import { copy } from '@/lib/copy/id';
import { revealDelay } from '@/lib/landing-reveal';
import { Reveal } from '@/components/landing/Reveal';

/**
 * Tiga panel berbentuk daun untuk section edukasi landing. Desktop bertingkat
 * (panel tengah turun satu langkah token jarak); HP bertumpuk lebar penuh.
 * Panel muncul bergantian sekali saat masuk layar (setelah judul dan penjelasan,
 * langkah 0 dan 1); tanpa animasi bila reduced-motion.
 */
export function LeafPanelsSection() {
  const texts = copy.landing.education;
  const firstPanelMs = 2 * revealMotion.staggerMs;

  return (
    <Reveal className="mt-8">
      <ol className="grid items-start gap-4 md:grid-cols-3 md:gap-6">
        {texts.panels.map((panel, index) => {
          const middle = index === 1;
          return (
            <li
              key={panel.title}
              style={revealDelay(index, revealMotion.panelStaggerMs, firstPanelMs)}
              className={`reveal-item glass-1 min-w-0 p-6 ${middle ? 'leaf-panel--mirror md:mt-8' : 'leaf-panel'}`}
            >
              <span className="text-sm font-bold tabular-nums text-brand-700">{index + 1}</span>
              <h3 className="mt-2 break-words text-title font-bold text-ink">{panel.title}</h3>
              <p className="mt-1 break-words text-base text-ink-muted">{panel.body}</p>
            </li>
          );
        })}
      </ol>
    </Reveal>
  );
}
