import { Check } from 'lucide-react';
import { copy } from '@/lib/copy/id';

export type StepNumber = 1 | 2 | 3;

interface StepIndicatorProps {
  current: StepNumber;
}

const STEP_KEYS = ['photo', 'check', 'result'] as const;

export function StepIndicator({ current }: StepIndicatorProps) {
  return (
    <nav aria-label={copy.periksa.title} className="glass-1 rounded-card p-4 md:p-5">
      <ol className="flex items-start gap-2 sm:items-center sm:gap-3">
        {STEP_KEYS.map((key, index) => {
          const step = index + 1;
          const isDone = step < current;
          const isActive = step === current;
          const isLast = index === STEP_KEYS.length - 1;
          const circleClass = isDone
            ? 'bg-brand-600 text-white'
            : isActive
              ? 'surface-accent'
              : 'bg-brand-100 text-ink-muted';

          return (
            <li
              key={key}
              className={`flex min-w-0 items-start gap-2 sm:items-center sm:gap-3 ${
                isLast ? 'shrink-0' : 'flex-1'
              }`}
            >
              <div
                className="flex min-w-0 flex-col items-center gap-1.5 sm:flex-row sm:items-center sm:gap-3"
                aria-current={isActive ? 'step' : undefined}
              >
                <span
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-pill text-base font-bold ${circleClass}`}
                >
                  {isDone ? <Check className="h-5 w-5" aria-hidden="true" /> : step}
                </span>
                <span className="min-w-0 text-center sm:text-left">
                  <span
                    className={`block text-sm font-bold sm:text-base ${
                      isActive || isDone ? 'text-ink' : 'text-ink-muted'
                    }`}
                  >
                    {copy.periksa.steps[key].label}
                  </span>
                  <span className="hidden truncate text-sm text-ink-muted sm:block">
                    {copy.periksa.steps[key].hint}
                  </span>
                </span>
              </div>
              {isLast ? null : (
                <span
                  aria-hidden="true"
                  className="mt-5 h-px min-w-6 flex-1 bg-brand-200 sm:mt-0"
                />
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}