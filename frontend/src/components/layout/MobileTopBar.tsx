'use client';

import { forwardRef } from 'react';
import Link from 'next/link';
import { Leaf, Menu } from 'lucide-react';
import { copy } from '@/lib/copy/id';

interface MobileTopBarProps {
  isDrawerOpen: boolean;
  drawerId: string;
  onOpen: () => void;
}

/** Bar atas lengket; menggantikan sidebar di bawah breakpoint lg. */
export const MobileTopBar = forwardRef<HTMLButtonElement, MobileTopBarProps>(function MobileTopBar(
  { isDrawerOpen, drawerId, onOpen },
  ref,
) {
  return (
    <div className="glass-1 sticky top-0 z-30 flex items-center justify-between gap-3 rounded-none border-x-0 border-t-0 px-4 py-2 lg:hidden">
      <Link href="/" aria-label={copy.app.name} className="flex min-h-touch items-center gap-2">
        <span className="surface-accent flex h-9 w-9 shrink-0 items-center justify-center rounded-item">
          <Leaf className="h-5 w-5" aria-hidden="true" />
        </span>
        <span className="text-base font-bold text-ink">{copy.app.name}</span>
      </Link>

      <button
        ref={ref}
        type="button"
        onClick={onOpen}
        aria-expanded={isDrawerOpen}
        aria-controls={drawerId}
        className="glass-2 flex min-h-touch items-center gap-2 rounded-pill px-4 text-nav font-semibold text-ink"
      >
        <Menu className="h-5 w-5 shrink-0" aria-hidden="true" />
        {copy.nav.menu}
      </button>
    </div>
  );
});
