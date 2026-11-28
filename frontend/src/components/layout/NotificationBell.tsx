import Link from 'next/link';
import { Bell } from 'lucide-react';
import { copy } from '@/lib/copy/id';

export function NotificationBell() {
  return (
    <Link
      href="/pemberitahuan"
      aria-label={copy.actions.notifications}
      className="glass-2 flex min-h-touch min-w-touch items-center justify-center rounded-pill text-ink transition-colors"
    >
      <Bell className="h-5 w-5" aria-hidden="true" />
    </Link>
  );
}
