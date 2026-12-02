import type { ReactNode } from 'react';

interface PanelProps {
  title: string;
  titleId: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}

/** Panel besar bergaya glass-1, dipakai semua section dashboard. */
export function Panel({ title, titleId, action, children, className = '' }: PanelProps) {
  return (
    <section aria-labelledby={titleId} className={`glass-1 flex h-full flex-col rounded-card p-5 md:p-6 ${className}`}>
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 id={titleId} className="min-w-0 flex-1 text-title font-semibold text-ink">
          {title}
        </h2>
        {action ? <span className="shrink-0">{action}</span> : null}
      </div>
      <div className="flex flex-1 flex-col">{children}</div>
    </section>
  );
}
