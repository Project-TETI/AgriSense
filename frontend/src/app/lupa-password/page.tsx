'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { ArrowLeft, Leaf } from 'lucide-react';
import { routes } from '@/config/routes';
import { copy } from '@/lib/copy/id';
import { AuthApiError, forgotPassword, resetPassword } from '@/services/auth';
import { PasswordField } from '@/components/auth/PasswordField';
import { AuthBackLink } from '@/components/auth/AuthBackLink';

type Step = 'request' | 'reset' | 'done';

export default function ForgotPasswordPage() {
  const [step, setStep] = useState<Step>('request');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleRequest(e: FormEvent) {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed) {
      setError('Masukkan alamat email Anda.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await forgotPassword(trimmed);
      setStep('reset');
    } catch (err) {
      setError(err instanceof AuthApiError ? err.message : copy.auth.submitError);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleReset(e: FormEvent) {
    e.preventDefault();
    if (code.trim().length !== 6) {
      setError('Kode OTP harus 6 digit.');
      return;
    }
    if (Array.from(newPassword).length < 8) {
      setError(copy.auth.passwordTooShort);
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await resetPassword(email.trim(), code.trim(), newPassword);
      setStep('done');
    } catch (err) {
      setError(err instanceof AuthApiError ? err.message : copy.auth.submitError);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main
      id="konten-utama"
      className="flex min-h-screen items-center justify-center bg-brand-50 px-4 py-8"
    >
      <div className="flex w-full max-w-md flex-col">
      <AuthBackLink />
      <div className="w-full max-w-md rounded-card border border-line bg-white p-6 shadow-2 sm:p-8">
        <Link href={routes.login} className="inline-flex items-center gap-2 text-sm font-semibold text-brand-700 hover:underline">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Kembali ke halaman masuk
        </Link>

        <div className="mt-5 flex items-center gap-3">
          <span className="surface-accent flex h-10 w-10 items-center justify-center rounded-item">
            <Leaf className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h1 className="text-xl font-bold text-ink">Lupa Kata Sandi</h1>
            <p className="text-xs text-ink-muted">{copy.app.name}</p>
          </div>
        </div>

        {step === 'request' ? (
          <form onSubmit={handleRequest} className="mt-6 space-y-4">
            <p className="text-sm text-ink-muted">
              Masukkan email terdaftar untuk menerima kode OTP 6 digit pengaturan ulang kata sandi.
            </p>
            <div className="space-y-1.5">
              <label htmlFor="fp-email" className="block text-sm font-semibold text-ink">
                {copy.auth.email}
              </label>
              <input
                id="fp-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="glass-2 min-h-touch w-full rounded-item px-4 py-2.5 text-base text-ink"
              />
            </div>
            {error ? (
              <p role="alert" className="rounded-item border border-status-danger-line bg-status-danger-soft px-3 py-2 text-sm text-status-danger-ink">
                {error}
              </p>
            ) : null}
            <button type="submit" disabled={submitting} className="btn-primary min-h-touch w-full px-5 text-sm font-bold">
              {submitting ? 'Mengirim kode...' : 'Kirim Kode OTP'}
            </button>
          </form>
        ) : step === 'reset' ? (
          <form onSubmit={handleReset} className="mt-6 space-y-4">
            <p className="text-sm text-ink-muted">
              Jika email <strong>{email}</strong> terdaftar, kode OTP 6 digit telah dikirim.
            </p>
            <div className="space-y-1.5">
              <label htmlFor="fp-code" className="block text-sm font-semibold text-ink">
                Kode OTP (6 digit)
              </label>
              <input
                id="fp-code"
                type="text"
                inputMode="numeric"
                maxLength={6}
                required
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="123456"
                className="glass-2 min-h-touch w-full rounded-item px-4 py-2.5 text-center text-lg font-bold tracking-[0.35em] text-ink"
              />
            </div>
            <PasswordField
              id="fp-new-password"
              label="Kata sandi baru"
              autoComplete="new-password"
              value={newPassword}
              onChange={setNewPassword}
            />
            {error ? (
              <p role="alert" className="rounded-item border border-status-danger-line bg-status-danger-soft px-3 py-2 text-sm text-status-danger-ink">
                {error}
              </p>
            ) : null}
            <button type="submit" disabled={submitting} className="btn-primary min-h-touch w-full px-5 text-sm font-bold">
              {submitting ? 'Menyimpan...' : 'Simpan Kata Sandi Baru'}
            </button>
          </form>
        ) : (
          <div className="mt-6 space-y-4">
            <p className="rounded-item border border-status-healthy-line bg-status-healthy-soft px-4 py-3 text-sm font-medium text-status-healthy-ink">
              Kata sandi berhasil diperbarui. Silakan masuk dengan kata sandi baru Anda.
            </p>
            <Link href={routes.login} className="btn-primary min-h-touch w-full px-5 text-sm font-bold">
              Masuk Sekarang
            </Link>
          </div>
        )}
      </div>
      </div>
    </main>
  );
}
