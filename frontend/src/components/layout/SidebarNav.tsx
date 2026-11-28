'use client';

import Link from 'next/link';
import { ChevronLeft, Leaf, LogOut } from 'lucide-react';
import { copy } from '@/lib/copy/id';
import { mainNav, accountNav, type NavItem } from '@/config/nav';
import { useLogout } from '@/hooks/useLogout';

interface SidebarNavProps {
  activeId: string;
  isOpen: boolean;
  onToggle: () => void;
}

const LINK_BASE =
  'flex h-12 items-center gap-3 rounded-item px-3 text-nav font-semibold transition-colors';

function NavLink({ item, isActive }: { item: NavItem; isActive: boolean }) {
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      title={item.label}
      aria-label={item.label}
      aria-current={isActive ? 'page' : undefined}
      className={`${LINK_BASE} ${isActive ? 'surface-accent shadow-1' : 'text-ink hover:bg-white/70'}`}
    >
      <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
      <span className="app-sidebar-label whitespace-nowrap">{item.label}</span>
    </Link>
  );
}

function LogoutItem() {
  const { logout, pending, error } = useLogout();
  return (
    <>
      <button
        type="button"
        onClick={logout}
        disabled={pending}
        title={copy.actions.logout}
        aria-label={copy.actions.logout}
        className={`${LINK_BASE} w-full text-status-danger-ink hover:bg-status-danger-soft disabled:opacity-70`}
      >
        <LogOut className="h-5 w-5 shrink-0" aria-hidden="true" />
        <span className="app-sidebar-label whitespace-nowrap">
          {pending ? copy.actions.loggingOut : copy.actions.logout}
        </span>
      </button>
      {error ? (
        <p role="alert" className="app-sidebar-label px-3 pt-1 text-xs text-status-danger-ink">
          {copy.states.logoutError}
        </p>
      ) : null}
    </>
  );
}

/** Lebar 272px saat terbuka, 80px saat tertutup; tidak dirender di <768px. */
export function SidebarNav({ activeId, isOpen, onToggle }: SidebarNavProps) {
  return (
    <aside className="app-sidebar hidden shrink-0 py-4 md:block">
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
          <span className="app-sidebar-label">
            <span className="block whitespace-nowrap text-base font-bold text-ink">{copy.app.name}</span>
            <span className="block whitespace-nowrap text-xs text-ink-muted">{copy.app.tagline}</span>
          </span>
        </Link>

        <nav aria-label={copy.nav.primary} className="min-h-0 flex-1 overflow-y-auto">
          <ul className="flex flex-col gap-2">
            {mainNav.map((item) => (
              <li key={item.id}>
                <NavLink item={item} isActive={item.id === activeId} />
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-label={copy.nav.settings} className="shrink-0 border-t border-line pt-3">
          <ul className="flex flex-col gap-2">
            {accountNav.map((item) => (
              <li key={item.id}>
                <NavLink item={item} isActive={false} />
              </li>
            ))}
            <li>
              <LogoutItem />
            </li>
          </ul>
        </nav>
      </div>
    </aside>
  );
}
