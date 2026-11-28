import Link from 'next/link';
import { copy } from '@/lib/copy/id';
import { mainNav } from '@/config/nav';

interface BottomNavProps {
  activeId: string;
}

/** Hanya di <768px; pengganti sidebar. Ikon + label selalu tampil. */
export function BottomNav({ activeId }: BottomNavProps) {
  return (
    <nav
      aria-label={copy.nav.mobile}
      className="glass-1 fixed inset-x-0 bottom-0 z-30 rounded-none border-x-0 border-b-0 pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <ul className="mx-auto flex max-w-xl items-stretch justify-between gap-1 px-2 py-2">
        {mainNav.map((item) => {
          const Icon = item.icon;
          const isActive = item.id === activeId;
          const tone = item.isPrimary
            ? 'surface-accent shadow-1'
            : isActive
              ? 'text-brand-800'
              : 'text-ink-muted';
          return (
            <li key={item.id} className="flex-1">
              <Link
                href={item.href}
                aria-current={isActive ? 'page' : undefined}
                className={`flex min-h-touch min-w-touch flex-col items-center justify-center gap-1 rounded-card px-1 py-1.5 text-xs font-semibold transition-colors ${tone}`}
              >
                <Icon className="h-6 w-6 shrink-0" aria-hidden="true" />
                <span className="text-center leading-tight">{item.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
