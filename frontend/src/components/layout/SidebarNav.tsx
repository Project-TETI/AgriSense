'use client';

import Link from 'next/link';
import { ChevronLeft, Leaf } from 'lucide-react';
import { copy } from '@/lib/copy/id';
import { NavList, AccountList } from '@/components/layout/NavMenu';

interface SidebarNavProps {
  activeId: string;
  isOpen: boolean;
  onToggle: () => void;
}

const LABEL = 'app-sidebar-label';

/** Lebar 272px saat terbuka, 80px saat tertutup; tidak dirender di <1024px. */
export function SidebarNav({ activeId, isOpen, onToggle }: SidebarNavProps) {
  return (
    <aside className="app-sidebar hidden shrink-0 py-4 lg:block">
      <div className="app-sidebar-panel glass-1 sticky top-4 flex h-[calc(100vh-2rem)] flex-col gap-6 rounded-card p-4">
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={isOpen}
          aria-label={isOpen ? copy.nav.close : copy.nav.open}
          className="glass-2 absolute -right-3 top-1/2 z-10 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-pill text-brand-700"
        >
          <ChevronLeft className="app-sidebar-toggle h-4 w-4" aria-hidden="true" />
        </button>

        <Link href="/" aria-label={copy.app.name} className="flex items-center gap-3 rounded-item py-1">
          <span className="surface-accent flex h-11 w-11 shrink-0 items-center justify-center rounded-item">
            <Leaf className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className={LABEL}>
            <span className="block whitespace-nowrap text-base font-bold text-ink">{copy.app.name}</span>
            <span className="block whitespace-nowrap text-xs text-ink-muted">{copy.app.tagline}</span>
          </span>
        </Link>

        <NavList activeId={activeId} labelClass={LABEL} className="min-h-0 flex-1 overflow-y-auto" />
        <AccountList labelClass={LABEL} className="shrink-0 border-t border-line pt-3" />
      </div>
    </aside>
  );
}
