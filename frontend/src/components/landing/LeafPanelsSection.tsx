'use client';

import type { CSSProperties } from 'react';
import { revealMotion } from '@/config/landing';
import { copy } from '@/lib/copy/id';
import { useInView } from '@/hooks/useInView';

/**
 * Tiga panel berbentuk daun untuk section edukasi landing. Desktop bertingkat
 * (panel tengah turun satu langkah token jarak); HP bertumpuk lebar penuh.
 * Muncul bertahap sekali saat masuk layar; tanpa animasi bila reduced-motion.
 */
export function LeafPanelsSection() {
  const texts = copy.landing.education;
  const [rootRef, inView] = useInView<HTMLOListElement>(revealMotion.inViewThreshold);

  const rootStyle = {
    '--reveal-duration': `${revealMotion.durationMs}ms`,
    '--reveal-stagger': `${revealMotion.staggerMs}ms`,
  } as CSSProperties;

  return (
    <ol
      ref={rootRef}
      style={rootStyle}
      className={`reveal-on-view mt-8 grid items-start gap-4 md:grid-cols-3 md:gap-6 ${inView ? 'is-revealed' : ''}`}
    >
      {texts.panels.map((panel, index) => {
        const middle = index === 1;
        return (
          <li
            key={panel.title}
            style={{ '--reveal-index': index } as CSSProperties}
            className={`reveal-item glass-1 min-w-0 p-6 ${middle ? 'leaf-panel--mirror md:mt-8' : 'leaf-panel'}`}
          >
            <span className="text-sm font-bold tabular-nums text-brand-700">{index + 1}</span>
            <h3 className="mt-2 break-words text-title font-bold text-ink">{panel.title}</h3>
            <p className="mt-1 break-words text-base text-ink-muted">{panel.body}</p>
          </li>
        );
      })}
    </ol>
  );
}
