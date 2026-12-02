import Link from 'next/link';
import { ChevronRight } from 'lucide-react';

interface PanelLinkProps {
  href: string;
  label: string;
}

export function PanelLink({ href, label }: PanelLinkProps) {
  return (
    <Link
      href={href}
      className="inline-flex min-h-touch items-center gap-1 whitespace-nowrap text-sm font-semibold text-brand-700 transition-colors hover:text-brand-900"
    >
      {label}
      <ChevronRight className="h-4 w-4 shrink-0" aria-hidden="true" />
    </Link>
  );
}
