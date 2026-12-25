'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { ArrowRight, Eye, EyeOff, Lock, Mail, Phone, User } from 'lucide-react';
import { useAuth } from '../context/AuthProvider';

export function RegisterForm() {
  const router = useRouter();
  const { register } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }

    setIsSubmitting(true);
    try {
      await register({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim() || undefined,
        password,
      });
      router.push('/account');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create account');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-md rounded-xl border border-hairline bg-surface p-7 shadow-[0_12px_40px_-18px_rgba(20,43,69,0.18)] sm:p-9">
      <div className="text-center">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-gold">
          Private Access
        </p>
        <h1 className="mt-2 font-serif text-3xl font-semibold text-navy">Create Your Account</h1>
        <p className="mt-2 text-sm text-muted">
          Register for personalized property recommendations and direct advisor updates.
        </p>
      </div>

      <form onSubmit={(e) => void handleSubmit(e)} className="mt-7 space-y-4">
        {error && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
            {error}
          </div>
        )}

        <div>
          <label htmlFor="reg-name" className="mb-1.5 block text-xs font-semibold text-navy">
            Full Name
          </label>
          <div className="relative">
            <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              id="reg-name"
              type="text"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Aarav Sharma"
              className="h-11 w-full rounded-lg border border-hairline bg-canvas/50 pl-10 pr-3.5 text-sm text-charcoal outline-none transition focus:border-navy focus:bg-surface"
            />
          </div>
        </div>

        <div>
          <label htmlFor="reg-email" className="mb-1.5 block text-xs font-semibold text-navy">
            Email Address
          </label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              id="reg-email"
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
          <label htmlFor="reg-phone" className="mb-1.5 block text-xs font-semibold text-navy">
            Phone Number (optional)
          </label>
          <div className="relative">
            <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              id="reg-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 98200 12345"
              className="h-11 w-full rounded-lg border border-hairline bg-canvas/50 pl-10 pr-3.5 text-sm text-charcoal outline-none transition focus:border-navy focus:bg-surface"
            />
          </div>
        </div>

        <div>
          <label htmlFor="reg-password" className="mb-1.5 block text-xs font-semibold text-navy">
            Password
          </label>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              id="reg-password"
              type={showPassword ? 'text' : 'password'}
              required
              minLength={8}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 8 characters"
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
          <span>{isSubmitting ? 'Creating account...' : 'Create Account'}</span>
          <ArrowRight className="h-4 w-4 text-gold" />
        </button>
      </form>

      <p className="mt-6 text-center text-xs text-muted">
        Already have an account?{' '}
        <Link href="/login" className="font-semibold text-navy underline-offset-4 hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}
