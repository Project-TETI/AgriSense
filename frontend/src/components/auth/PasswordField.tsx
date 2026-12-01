'use client';

import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { copy } from '@/lib/copy/id';

interface PasswordFieldProps {
  id: string;
  label: string;
  autoComplete: string;
  value: string;
  error?: string;
  onChange: (value: string) => void;
}

export function PasswordField({
  id,
  label,
  autoComplete,
  value,
  error,
  onChange,
}: PasswordFieldProps) {
  const [isVisible, setIsVisible] = useState(false);
  const errorId = `${id}-error`;

  return (
    <div className="space-y-2">
      <label htmlFor={id} className="block text-sm font-semibold text-ink">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          name={id}
          type={isVisible ? 'text' : 'password'}
          autoComplete={autoComplete}
          required
          value={value}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
          onChange={(event) => onChange(event.target.value)}
          className="glass-2 min-h-touch w-full rounded-item py-2.5 pl-4 pr-14 text-base text-ink"
        />
        <button
          type="button"
          aria-label={isVisible ? copy.auth.hidePassword : copy.auth.showPassword}
          aria-pressed={isVisible}
          onClick={() => setIsVisible((visible) => !visible)}
          className="absolute right-1 top-1/2 flex min-h-touch min-w-touch -translate-y-1/2 items-center justify-center rounded-item text-brand-700 hover:bg-brand-50"
        >
          {isVisible ? (
            <EyeOff className="h-5 w-5" aria-hidden="true" />
          ) : (
            <Eye className="h-5 w-5" aria-hidden="true" />
          )}
        </button>
      </div>
      {error ? (
        <p id={errorId} className="text-sm text-status-danger-ink">
          {error}
        </p>
      ) : null}
    </div>
  );
}
