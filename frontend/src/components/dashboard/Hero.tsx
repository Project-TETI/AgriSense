import Link from 'next/link';
import { Camera } from 'lucide-react';
import { copy } from '@/lib/copy/id';
import { mainNav } from '@/config/nav';
import { Mascot } from '@/components/Mascot';
import { LeafPattern } from '@/components/dashboard/LeafPattern';

const inspectHref = mainNav.find((item) => item.isPrimary)?.href ?? '/';

/** Dua kolom: teks kiri (maks 440px) dan maskot kanan, keduanya sejajar tengah. */
export function Hero() {
  return (
    <section
      aria-labelledby="hero-title"
      className="hero glass-1 relative flex h-full min-h-hero items-center gap-6 overflow-hidden rounded-card p-6 md:p-8"
    >
      <LeafPattern />

      <div className="relative z-10 flex max-w-heroText flex-1 flex-col justify-center gap-5">
        <div>
          <h2 id="hero-title" className="text-xl font-bold tracking-tight text-ink lg:text-2xl">
            {copy.hero.title}
          </h2>
          <p className="mt-2 text-base text-ink-muted">{copy.hero.subtitle}</p>
        </div>

        <Link
          href={inspectHref}
          className="btn-primary h-14 w-full px-6 text-base sm:w-auto sm:self-start"
        >
          <Camera className="h-5 w-5 shrink-0" aria-hidden="true" />
          {copy.actions.primary}
        </Link>
      </div>

      <div className="relative z-10 hidden h-mascot w-mascot shrink-0 items-center justify-center md:flex">
        <span aria-hidden="true" className="hero-mascot-glow absolute inset-0 rounded-pill" />
        <span aria-hidden="true" className="hero-mascot-shadow absolute inset-x-6 bottom-1 h-5 rounded-pill" />
        <span className="relative h-full w-full">
          <Mascot />
        </span>
      </div>
    </section>
  );
}
