'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { ArrowRight, Eye, EyeOff, Lock, Mail } from 'lucide-react';
import { useAuth } from '../context/AuthProvider';

export function LoginForm() {
  const router = useRouter();
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      await login({ email: email.trim(), password });
      router.push('/account');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid email or password');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-md rounded-xl border border-hairline bg-surface p-7 shadow-[0_12px_40px_-18px_rgba(20,43,69,0.18)] sm:p-9">
      <div className="text-center">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-gold">
          Client Portal
        </p>
        <h1 className="mt-2 font-serif text-3xl font-semibold text-navy">Welcome Back</h1>
        <p className="mt-2 text-sm text-muted">
          Sign in to track your saved inquiries and scheduled property visits.
        </p>
      </div>

      <form onSubmit={(e) => void handleSubmit(e)} className="mt-7 space-y-4">
        {error && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
            {error}
          </div>
        )}

        <div>
          <label htmlFor="login-email" className="mb-1.5 block text-xs font-semibold text-navy">
            Email Address
          </label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              id="login-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              className="h-11 w-full rounded-lg border border-hairline bg-canvas/50 pl-10 pr-3.5 text-sm text-charcoal outline-none transition focus:border-navy focus:bg-surface"
            />
          </div>
        </div>

        <div>
          <label htmlFor="login-password" className="mb-1.5 block text-xs font-semibold text-navy">
            Password
          </label>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="h-11 w-full rounded-lg border border-hairline bg-canvas/50 pl-10 pr-10 text-sm text-charcoal outline-none transition focus:border-navy focus:bg-surface"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-navy"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="mt-2 flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-navy text-sm font-medium text-white transition hover:bg-navy-dark disabled:opacity-50"
        >
          <span>{isSubmitting ? 'Signing in...' : 'Sign In'}</span>
          <ArrowRight className="h-4 w-4 text-gold" />
        </button>
      </form>

      <p className="mt-6 text-center text-xs text-muted">
        New to MyTownMap?{' '}
        <Link href="/register" className="font-semibold text-navy underline-offset-4 hover:underline">
          Create an account
        </Link>
      </p>
    </div>
  );
}
