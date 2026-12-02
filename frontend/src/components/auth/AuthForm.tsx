'use client';

import { useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Leaf } from 'lucide-react';
import { routes } from '@/config/routes';
import { copy } from '@/lib/copy/id';
import { PasswordField } from '@/components/auth/PasswordField';
import { useAuth } from '@/components/auth/AuthProvider';
import { AuthApiError, login, register } from '@/services/auth';

type AuthMode = 'login' | 'register';
type FieldName = 'fullName' | 'email' | 'password' | 'confirmPassword';

interface FormValues {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
}

interface AuthFormProps {
  mode: AuthMode;
}

interface TextFieldProps {
  id: string;
  label: string;
  type: 'text' | 'email';
  autoComplete: string;
  value: string;
  error?: string;
  onChange: (value: string) => void;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function TextField({
  id,
  label,
  type,
  autoComplete,
  value,
  error,
  onChange,
}: TextFieldProps) {
  const errorId = `${id}-error`;

  return (
    <div className="space-y-2">
      <label htmlFor={id} className="block text-sm font-semibold text-ink">
        {label}
      </label>
      <input
        id={id}
        name={id}
        type={type}
        autoComplete={autoComplete}
        required
        value={value}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        onChange={(event) => onChange(event.target.value)}
        className="glass-2 min-h-touch w-full rounded-item px-4 py-2.5 text-base text-ink placeholder:text-ink-muted"
      />
      {error ? (
        <p id={errorId} className="text-sm text-status-danger-ink">
          {error}
        </p>
      ) : null}
    </div>
  );
}

function validate(values: FormValues, mode: AuthMode): Partial<Record<FieldName, string>> {
  const errors: Partial<Record<FieldName, string>> = {};
  if (mode === 'register') {
    if (!values.fullName.trim()) {
      errors.fullName = copy.auth.requiredName;
    } else if (Array.from(values.fullName.trim()).length < 2) {
      errors.fullName = copy.auth.nameTooShort;
    }
  }
  if (!EMAIL_PATTERN.test(values.email.trim())) {
    errors.email = copy.auth.invalidEmail;
  }
  if (!values.password) {
    errors.password = copy.auth.requiredPassword;
  } else if (mode === 'register' && Array.from(values.password).length < 8) {
    errors.password = copy.auth.passwordTooShort;
  }
  if (mode === 'register') {
    if (!values.confirmPassword) {
      errors.confirmPassword = copy.auth.requiredConfirmation;
    } else if (values.password !== values.confirmPassword) {
      errors.confirmPassword = copy.auth.passwordMismatch;
    }
  }
  return errors;
}

export function AuthForm({ mode }: AuthFormProps) {
  const isRegistration = mode === 'register';
  const router = useRouter();
  const { setUser } = useAuth();
  const formRef = useRef<HTMLFormElement>(null);
  const [values, setValues] = useState<FormValues>({
    fullName: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<FieldName, string>>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submittingRef = useRef(false);

  const title = isRegistration ? copy.auth.registerTitle : copy.auth.loginTitle;
  const subtitle = isRegistration ? copy.auth.registerSubtitle : copy.auth.loginSubtitle;

  function updateField(field: FieldName, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
    setFieldErrors((current) => ({ ...current, [field]: undefined }));
    setFormError(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submittingRef.current) return;

    const errors = validate(values, mode);
    setFieldErrors(errors);
    setFormError(null);
    const firstInvalidField = (
      ['fullName', 'email', 'password', 'confirmPassword'] satisfies FieldName[]
    ).find((field) => errors[field] !== undefined);
    if (firstInvalidField) {
      formRef.current
        ?.querySelector<HTMLInputElement>(`[name="${firstInvalidField}"]`)
        ?.focus();
      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);
    try {
      const email = values.email.trim();
      const session = isRegistration
        ? await register({
            name: values.fullName.trim(),
            email,
            password: values.password,
          })
        : await login({ email, password: values.password });
      setUser(session.user);
      router.replace(routes.home);
    } catch (error) {
      setFormError(error instanceof AuthApiError ? error.message : copy.auth.submitError);
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  }

  return (
    <main
      id="konten-utama"
      tabIndex={-1}
      className="flex min-h-screen items-center justify-center px-4 py-8 sm:px-6"
    >
      <div className="w-full max-w-md space-y-6">
        <Link href={routes.home} className="mx-auto flex w-fit items-center gap-3 rounded-item">
          <span className="flex h-12 w-12 items-center justify-center rounded-card bg-brand-700 text-white">
            <Leaf className="h-6 w-6" aria-hidden="true" />
          </span>
          <span>
            <span className="block text-lg font-bold text-ink">{copy.app.name}</span>
            <span className="block text-sm text-ink-muted">{copy.app.tagline}</span>
          </span>
        </Link>

        <section aria-labelledby="auth-title" className="glass-1 rounded-card p-5 md:p-8">
          <header className="mb-6 space-y-2">
            <h1 id="auth-title" className="text-heading font-bold text-ink">
              {title}
            </h1>
            <p className="text-base text-ink-muted">{subtitle}</p>
          </header>

          <form
            ref={formRef}
            noValidate
            onSubmit={handleSubmit}
            aria-busy={isSubmitting}
            className="space-y-5"
          >
            <div className="space-y-4">
              {isRegistration ? (
                <TextField
                  id="fullName"
                  label={copy.auth.fullName}
                  type="text"
                  autoComplete="name"
                  value={values.fullName}
                  error={fieldErrors.fullName}
                  onChange={(value) => updateField('fullName', value)}
                />
              ) : null}
              <TextField
                id="email"
                label={copy.auth.email}
                type="email"
                autoComplete="email"
                value={values.email}
                error={fieldErrors.email}
                onChange={(value) => updateField('email', value)}
              />
              <PasswordField
                id="password"
                label={copy.auth.password}
                autoComplete={isRegistration ? 'new-password' : 'current-password'}
                value={values.password}
                error={fieldErrors.password}
                onChange={(value) => updateField('password', value)}
              />
              {isRegistration ? (
                <PasswordField
                  id="confirmPassword"
                  label={copy.auth.confirmPassword}
                  autoComplete="new-password"
                  value={values.confirmPassword}
                  error={fieldErrors.confirmPassword}
                  onChange={(value) => updateField('confirmPassword', value)}
                />
              ) : null}
            </div>

            {formError ? (
              <p
                role="alert"
                className="rounded-item border border-status-caution-line bg-status-caution-soft px-4 py-3 text-sm text-status-caution-ink"
              >
                {formError}
              </p>
            ) : null}

            <button
              type="submit"
              disabled={isSubmitting}
              className="btn-primary min-h-touch w-full px-6 text-base disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting
                ? copy.auth.submitting
                : isRegistration
                  ? copy.auth.registerAction
                  : copy.auth.loginAction}
            </button>
          </form>

          <p className="mt-5 text-center text-sm text-ink-muted">
            {isRegistration ? copy.auth.hasAccount : copy.auth.noAccount}{' '}
            <Link
              href={isRegistration ? routes.login : routes.register}
              className="font-bold text-brand-700 underline-offset-4 hover:underline"
            >
              {isRegistration ? copy.auth.loginLink : copy.auth.registerLink}
            </Link>
          </p>
        </section>
      </div>
    </main>
  );
}
