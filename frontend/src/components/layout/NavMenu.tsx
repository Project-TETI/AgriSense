'use client';

import Link from 'next/link';
import { LogOut } from 'lucide-react';
import { copy } from '@/lib/copy/id';
import { mainNav, accountNav, type NavItem } from '@/config/nav';
import { useLogout } from '@/hooks/useLogout';

interface ListProps {
  activeId?: string;
  /** Kelas label: sidebar memakai .app-sidebar-label agar bisa disembunyikan saat rail. */
  labelClass?: string;
  className?: string;
  onNavigate?: () => void;
}

const LINK_BASE =
  'flex h-12 items-center gap-3 rounded-item px-3 text-nav font-semibold transition-colors';

function NavLink({
  item,
  isActive,
  labelClass,
  onNavigate,
}: {
  item: NavItem;
  isActive: boolean;
  labelClass: string;
  onNavigate?: () => void;
}) {
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      title={item.label}
      aria-label={item.label}
      aria-current={isActive ? 'page' : undefined}
      onClick={onNavigate}
      className={`${LINK_BASE} ${isActive ? 'surface-accent shadow-1' : 'text-ink hover:bg-white/70'}`}
    >
      <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
      <span className={`${labelClass} whitespace-nowrap`}>{item.label}</span>
    </Link>
  );
}

function LogoutItem({ labelClass }: { labelClass: string }) {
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
        <span className={`${labelClass} whitespace-nowrap`}>
          {pending ? copy.actions.loggingOut : copy.actions.logout}
        </span>
      </button>
      {error ? (
        <p role="alert" className={`${labelClass} px-3 pt-1 text-xs text-status-danger-ink`}>
          {copy.states.logoutError}
        </p>
      ) : null}
    </>
  );
}

export function NavList({ activeId, labelClass = '', className = '', onNavigate }: ListProps) {
  return (
    <nav aria-label={copy.nav.primary} className={className}>
      <ul className="flex flex-col gap-2">
        {mainNav.map((item) => (
          <li key={item.id}>
            <NavLink
              item={item}
              isActive={item.id === activeId}
              labelClass={labelClass}
              onNavigate={onNavigate}
            />
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function AccountList({ labelClass = '', className = '', onNavigate }: ListProps) {
  return (
    <nav aria-label={copy.nav.settings} className={className}>
      <ul className="flex flex-col gap-2">
        {accountNav.map((item) => (
          <li key={item.id}>
            <NavLink item={item} isActive={false} labelClass={labelClass} onNavigate={onNavigate} />
          </li>
        ))}
        <li>
          <LogoutItem labelClass={labelClass} />
        </li>
      </ul>
    </nav>
  );
}
