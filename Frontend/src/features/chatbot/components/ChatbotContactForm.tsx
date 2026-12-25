'use client';

import { useState, type FormEvent } from 'react';
import { MessageCircle, Phone, ShieldCheck } from 'lucide-react';
import { cn } from '@/shared/lib/cn';
import { validateIndianMobile } from '../lib/flowEngine';

interface ChatbotContactFormProps {
  privacyNotice: string;
  isSubmitting: boolean;
  error: string | null;
  onSubmit: (data: {
    fullName: string;
    phone: string;
    email: string | null;
    preferredContactMethod: 'whatsapp' | 'phone';
    consentAccepted: boolean;
  }) => Promise<void>;
}

export function ChatbotContactForm({
  privacyNotice,
  isSubmitting,
  error,
  onSubmit,
}: ChatbotContactFormProps) {
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [contactMethod, setContactMethod] = useState<'whatsapp' | 'phone'>('whatsapp');
  const [consent, setConsent] = useState(true);
  const [localError, setLocalError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLocalError(null);

    if (fullName.trim().length < 2) {
      setLocalError('Please enter your full name.');
      return;
    }

    const phoneCheck = validateIndianMobile(phone);
    if (!phoneCheck.valid) {
      setLocalError('Please enter a valid 10-digit Indian mobile number.');
      return;
    }

    if (!consent) {
      setLocalError('Please confirm consent so our advisor can contact you.');
      return;
    }

    await onSubmit({
      fullName: fullName.trim(),
      phone: phoneCheck.normalized,
      email: email.trim() || null,
      preferredContactMethod: contactMethod,
      consentAccepted: consent,
    });
  };

  const displayError = localError || error;

  return (
    <form
      onSubmit={(e) => void handleSubmit(e)}
      className="space-y-3 rounded-xl border border-hairline bg-surface p-4 shadow-xs"
    >
      <div>
        <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-gold">
          Connect With Our Property Expert
        </p>
        <p className="mt-0.5 text-xs text-muted">
          Share your contact details to receive curated matches and priority assistance.
        </p>
      </div>

      {displayError && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-[11px] font-medium text-rose-700">
          {displayError}
        </div>
      )}

      <div>
        <label className="mb-1 block text-[11px] font-semibold text-navy">Full Name *</label>
        <input
          type="text"
          required
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          placeholder="Enter your full name"
          className="h-9 w-full rounded-lg border border-hairline bg-canvas/50 px-3 text-xs outline-none focus:border-navy focus:bg-surface"
        />
      </div>

      <div>
        <label className="mb-1 block text-[11px] font-semibold text-navy">Mobile Number *</label>
        <div className="flex overflow-hidden rounded-lg border border-hairline bg-canvas/50 focus-within:border-navy focus-within:bg-surface">
          <span className="flex items-center border-r border-hairline bg-canvas px-2.5 text-xs font-semibold text-navy">
            +91
          </span>
          <input
            type="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="9876543210"
            className="h-9 w-full bg-transparent px-3 text-xs outline-none"
          />
        </div>
      </div>

      <div>
        <label className="mb-1 block text-[11px] font-semibold text-navy">
          Email Address <span className="font-normal text-muted">(optional)</span>
        </label>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Enter email"
          className="h-9 w-full rounded-lg border border-hairline bg-canvas/50 px-3 text-xs outline-none focus:border-navy focus:bg-surface"
        />
      </div>

      <div>
        <p className="mb-1 text-[11px] font-semibold text-navy">Preferred Contact Method</p>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setContactMethod('whatsapp')}
            className={cn(
              'inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-semibold transition',
              contactMethod === 'whatsapp'
                ? 'border-navy bg-navy text-white'
                : 'border-hairline bg-canvas/50 text-navy',
            )}
          >
            <MessageCircle className="h-3.5 w-3.5 text-gold" />
            <span>WhatsApp</span>
          </button>
          <button
            type="button"
            onClick={() => setContactMethod('phone')}
            className={cn(
              'inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-semibold transition',
              contactMethod === 'phone'
                ? 'border-navy bg-navy text-white'
                : 'border-hairline bg-canvas/50 text-navy',
            )}
          >
            <Phone className="h-3.5 w-3.5 text-gold" />
            <span>Phone Call</span>
          </button>
        </div>
      </div>

      <label className="flex items-start gap-2 rounded-lg bg-canvas/70 p-2.5 text-[11px] leading-relaxed text-muted">
        <input
          type="checkbox"
          checked={consent}
          onChange={(e) => setConsent(e.target.checked)}
          className="mt-0.5 shrink-0 accent-navy"
        />
        <span>{privacyNotice}</span>
      </label>

      <button
        type="submit"
        disabled={isSubmitting}
        className="inline-flex h-10 w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-navy px-4 text-xs font-semibold text-white transition hover:bg-navy-dark disabled:opacity-50"
      >
        <ShieldCheck className="h-4 w-4 text-gold" />
        <span>{isSubmitting ? 'Submitting...' : 'Submit My Requirements'}</span>
      </button>
    </form>
  );
}
