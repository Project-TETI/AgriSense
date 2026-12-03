
'use client';

import { useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Leaf } from 'lucide-react';
import { routes } from '@/config/routes';
import { copy } from '@/lib/copy/id';
import { PasswordField } from '@/components/auth/PasswordField';
import { useAuth } from '@/components/auth/AuthProvider';
import { AuthApiError, login, register, resendVerification, verifyEmail } from '@/services/auth';
import { Mascot } from '@/components/Mascot';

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
      <label
        htmlFor={id}
        className="block text-sm font-semibold text-ink"
      >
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

function validate(
  values: FormValues,
  mode: AuthMode
): Partial<Record<FieldName, string>> {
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
  } else if (
    mode === 'register' &&
    Array.from(values.password).length < 8
  ) {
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

  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<FieldName, string>>
  >({});

  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [pendingVerifyEmail, setPendingVerifyEmail] = useState<string | null>(null);
  const [otpCode, setOtpCode] = useState('');
  const [resendMessage, setResendMessage] = useState<string | null>(null);
  const [resending, setResending] = useState(false);

  const submittingRef = useRef(false);

  const title = isRegistration
    ? copy.auth.registerTitle
    : copy.auth.loginTitle;

  const subtitle = isRegistration
    ? copy.auth.registerSubtitle
    : copy.auth.loginSubtitle;

  function updateField(field: FieldName, value: string) {
    setValues((current) => ({
      ...current,
      [field]: value,
    }));

    setFieldErrors((current) => ({
      ...current,
      [field]: undefined,
    }));

    setFormError(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (submittingRef.current) return;

    const errors = validate(values, mode);

    setFieldErrors(errors);
    setFormError(null);

    const firstInvalidField = (
      [
        'fullName',
        'email',
        'password',
        'confirmPassword',
      ] satisfies FieldName[]
    ).find((field) => errors[field] !== undefined);

    if (firstInvalidField) {
      formRef.current
        ?.querySelector<HTMLInputElement>(
          `[name="${firstInvalidField}"]`
        )
        ?.focus();

      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);

    try {
      const email = values.email.trim();

      if (isRegistration) {
        const res = await register({
          name: values.fullName.trim(),
          email,
          password: values.password,
        });
        if ('verification_required' in res) {
          setPendingVerifyEmail(res.email);
          setOtpCode('');
          return;
        }
        setUser(res.user);
        router.replace(routes.home);
        return;
      }

      const session = await login({
        email,
        password: values.password,
      });

      setUser(session.user);
      router.replace(routes.home);
    } catch (error) {
      if (error instanceof AuthApiError && error.code === 'EMAIL_NOT_VERIFIED') {
        setPendingVerifyEmail(values.email.trim());
        setOtpCode('');
        setFormError(error.message);
        return;
      }
      setFormError(
        error instanceof AuthApiError
          ? error.message
          : copy.auth.submitError
      );
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  }

  async function handleVerifyOtp(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!pendingVerifyEmail || submittingRef.current) return;
    const code = otpCode.trim();
    if (code.length !== 6) {
      setFormError('Masukkan 6 digit kode OTP dari email Anda.');
      return;
    }
    submittingRef.current = true;
    setIsSubmitting(true);
    setFormError(null);
    try {
      const session = await verifyEmail(pendingVerifyEmail, code);
      setUser(session.user);
      router.replace(routes.home);
    } catch (error) {
      setFormError(error instanceof AuthApiError ? error.message : copy.auth.submitError);
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  }

  async function handleResendOtp() {
    if (!pendingVerifyEmail || resending) return;
    setResending(true);
    setFormError(null);
    setResendMessage(null);
    try {
      await resendVerification(pendingVerifyEmail);
      setResendMessage('Kode verifikasi baru telah dikirim ke email Anda.');
    } catch (error) {
      setFormError(error instanceof AuthApiError ? error.message : copy.auth.submitError);
    } finally {
      setResending(false);
    }
  }

  return (
    <main
      id="konten-utama"
      tabIndex={-1}
      className="relative flex min-h-screen items-center justify-center overflow-hidden bg-gradient-to-br from-[#E8F5F2] via-[#DCEDE8] to-[#E5F5F0] px-4 py-6 sm:px-6 lg:py-8"
    >
      {/* Background decoration */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-32 -top-32 h-96 w-96 rounded-full bg-[#A9DCC8]/30 blur-3xl"
      />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-32 -right-32 h-96 w-96 rounded-full bg-[#8BCDB8]/30 blur-3xl"
      />

      {/* Main authentication container */}
      <div className="relative grid w-full max-w-[480px] overflow-hidden rounded-[24px] border border-white/80 bg-white/65 p-1.5 shadow-[0_20px_60px_rgba(15,51,46,0.10)] backdrop-blur-xl lg:min-h-[500px] lg:max-w-[800px] lg:grid-cols-2">

        {/* LEFT PANEL */}
        <aside className="relative flex flex-col overflow-hidden rounded-[19px] bg-gradient-to-br from-[#E2F5EE] via-[#D8EFE7] to-[#CDE8DD] p-5 lg:p-6">

          {/* AgriSense branding */}
          <Link
            href={routes.home}
            className="relative z-10 flex w-fit items-center gap-2.5 rounded-item"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#20635B] to-[#38A783] text-white shadow-md">

              <Leaf
                className="h-5 w-5"
                aria-hidden="true"
              />

            </span>

            <span>
              <span className="block text-lg font-bold leading-tight text-[#0F332E]">
                {copy.app.name}
              </span>

              <span className="block text-[10px] text-[#527A6D]">
                {copy.app.tagline}
              </span>
            </span>
          </Link>

          {/* Mascot and branding */}
          <div className="relative hidden flex-1 flex-col items-center justify-center py-5 lg:flex">

            {/* Mascot wrapper */}
            <div className="relative flex h-[205px] w-full max-w-[220px] items-center justify-center">

              {/* Decorative circles */}
              <div
                aria-hidden="true"
                className="absolute h-[200px] w-[200px] rounded-full border border-white/70 bg-white/20"
              />

              <div
                aria-hidden="true"
                className="absolute h-[165px] w-[165px] rounded-full border border-dashed border-[#83BDA9]/50"
              />

              <div
                aria-hidden="true"
                className="absolute h-36 w-36 rounded-full bg-white/60 blur-3xl"
              />

              {/* Original AgriSense mascot */}
              <div className="relative z-10 flex h-[190px] w-full items-center justify-center [&_svg]:h-auto [&_svg]:max-h-full [&_svg]:w-full">
                <Mascot />
              </div>

            </div>

            {/* Branding copy */}
            <div className="relative z-10 mt-3 max-w-[290px] text-center">

              <span className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-white/80 bg-white/50 px-3 py-1.5 text-[10px] font-semibold text-[#20635B]">

                <Leaf
                  className="h-3 w-3"
                  aria-hidden="true"
                />

                Teman tumbuh tanamanmu
              </span>

              <h2 className="text-[24px] font-extrabold leading-[1.2] tracking-tight text-[#0F332E]">
                Kenali tanamanmu.
                <br />

                <span className="text-[#388F76]">
                  Rawat lebih baik.
                </span>
              </h2>

              <p className="mt-3 text-xs leading-relaxed text-[#527A6D]">
                Kenali kondisi daun tanaman dan ambil langkah
                perawatan yang tepat bersama AgriSense.
              </p>

            </div>
          </div>

          {/* Left panel footer */}
          <p className="relative z-10 mt-3 hidden text-center text-[10px] font-medium text-[#527A6D] lg:block">
            AgriSense — Tumbuh lebih baik, bersama.
          </p>

        </aside>

        {/* RIGHT PANEL */}
        <section
          aria-labelledby="auth-title"
          className="flex items-center justify-center px-5 py-6 sm:px-8 lg:px-8 lg:py-7"
        >
          <div className="w-full max-w-[300px]">

            {/* Form heading */}
            <header className="mb-5">

              {/* Welcome text without decorative dot */}
              <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.15em] text-[#28745F]">
                {isRegistration
                  ? 'Mulai perjalananmu'
                  : 'Selamat datang kembali'}
              </p>

              <h1
                id="auth-title"
                className="text-[25px] font-extrabold leading-tight tracking-tight text-[#0F332E]"
              >
                {title}
              </h1>

              {/* Larger subtitle */}
              <p className="mt-2 text-base leading-relaxed text-[#527A6D]">
                {subtitle}
              </p>

            </header>

            {/* Authentication form */}
            <form
              ref={formRef}
              noValidate
              onSubmit={handleSubmit}
              aria-busy={isSubmitting}
              className="space-y-4"
            >
              <div className="space-y-3">

                {/* Full name — Registration only */}
                {isRegistration ? (
                  <TextField
                    id="fullName"
                    label={copy.auth.fullName}
                    type="text"
                    autoComplete="name"
                    value={values.fullName}
                    error={fieldErrors.fullName}
                    onChange={(value) =>
                      updateField('fullName', value)
                    }
                  />
                ) : null}

                {/* Email */}
                <TextField
                  id="email"
                  label={copy.auth.email}
                  type="email"
                  autoComplete="email"
                  value={values.email}
                  error={fieldErrors.email}
                  onChange={(value) =>
                    updateField('email', value)
                  }
                />

                {/* Password */}
                <PasswordField
                  id="password"
                  label={copy.auth.password}
                  autoComplete={
                    isRegistration
                      ? 'new-password'
                      : 'current-password'
                  }
                  value={values.password}
                  error={fieldErrors.password}
                  onChange={(value) =>
                    updateField('password', value)
                  }
                />

                {/* Password confirmation */}
                {isRegistration ? (
                  <PasswordField
                    id="confirmPassword"
                    label={copy.auth.confirmPassword}
                    autoComplete="new-password"
                    value={values.confirmPassword}
                    error={fieldErrors.confirmPassword}
                    onChange={(value) =>
                      updateField('confirmPassword', value)
                    }
                  />
                ) : (
                  <div className="flex justify-end">
                    <Link
                      href={routes.forgotPassword}
                      className="text-xs font-semibold text-[#20635B] hover:underline"
                    >
                      Lupa kata sandi?
                    </Link>
                  </div>
                )}

              </div>

              {/* Error message */}
              {formError ? (
                <p
                  role="alert"
                  className="rounded-xl border border-status-caution-line bg-status-caution-soft px-3 py-2.5 text-sm text-status-caution-ink"
                >
                  {formError}
                </p>
              ) : null}

              {/* Submit button */}
              <button
                type="submit"
                disabled={isSubmitting}
                className="flex min-h-[46px] w-full items-center justify-center rounded-xl bg-gradient-to-r from-[#20635B] to-[#38A783] px-5 text-sm font-bold text-white shadow-[0_6px_20px_rgba(32,99,91,0.18)] transition-all duration-200 hover:brightness-105 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#20635B] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSubmitting
                  ? copy.auth.submitting
                  : isRegistration
                    ? copy.auth.registerAction
                    : copy.auth.loginAction}
              </button>

            </form>

            {pendingVerifyEmail ? (
              <form onSubmit={handleVerifyOtp} className="mt-4 space-y-3 rounded-xl border border-[#CBE2D8] bg-[#F2F9F6] p-4">
                <p className="text-sm font-semibold text-ink">
                  Verifikasi Email: <span className="font-bold">{pendingVerifyEmail}</span>
                </p>
                <p className="text-xs text-ink-muted">
                  Masukkan 6 digit kode OTP yang dikirim ke email Anda.
                </p>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="123456"
                  aria-label="Kode OTP verifikasi email"
                  className="glass-2 min-h-touch w-full rounded-item px-4 py-2 text-center text-lg font-bold tracking-[0.35em] text-ink"
                />
                {resendMessage ? (
                  <p className="text-xs font-medium text-status-healthy-ink">{resendMessage}</p>
                ) : null}
                <div className="flex flex-col gap-2 sm:flex-row">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="btn-primary min-h-touch flex-1 px-4 text-sm font-bold"
                  >
                    {isSubmitting ? 'Memverifikasi...' : 'Verifikasi & Masuk'}
                  </button>
                  <button
                    type="button"
                    disabled={resending}
                    onClick={() => void handleResendOtp()}
                    className="btn-secondary min-h-touch px-4 text-xs font-semibold"
                  >
                    {resending ? 'Mengirim...' : 'Kirim Ulang Kode'}
                  </button>
                </div>
              </form>
            ) : null}

            {/* Login / Register navigation — no divider */}
            <div className="mt-5">

              <p className="text-center text-sm text-[#527A6D]">
                {isRegistration
                  ? copy.auth.hasAccount
                  : copy.auth.noAccount}{' '}

                <Link
                  href={
                    isRegistration
                      ? routes.login
                      : routes.register
                  }
                  className="font-bold text-[#20635B] underline-offset-4 hover:underline"
                >
                  {isRegistration
                    ? copy.auth.loginLink
                    : copy.auth.registerLink}
                </Link>
              </p>

            </div>

          </div>
        </section>

      </div>
    </main>
  );
}
