'use client';

import { useState, type FormEvent } from 'react';
import { CalendarCheck2, CheckCircle2, Clock, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { useSiteSettings } from '@/shared/hooks/useSiteSettings';
import { apiRequest } from '@/shared/lib/apiClient';

export function ContactView() {
  const settings = useSiteSettings();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [budget, setBudget] = useState('');
  const [preferredLocation, setPreferredLocation] = useState('');
  const [source, setSource] = useState<'contact_form' | 'site_visit'>('site_visit');
  const [preferredDate, setPreferredDate] = useState('');
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const cleanPhoneHref = settings.phone.replace(/[^+\d]/g, '');
  const cleanWa = settings.whatsappNumber.replace(/[^\d]/g, '');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      await apiRequest('/leads', {
        method: 'POST',
        body: {
          name: name.trim(),
          phone: phone.trim(),
          email: email.trim() || null,
          budget: budget.trim() || null,
          preferredLocation: preferredLocation.trim() || null,
          source,
          preferredVisitDate: preferredDate ? new Date(preferredDate).toISOString() : null,
          message: message.trim() || null,
        },
      });
      setSubmitted(true);
      setName('');
      setPhone('');
      setEmail('');
      setBudget('');
      setPreferredLocation('');
      setPreferredDate('');
      setMessage('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send inquiry');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <div className="max-w-2xl border-b border-hairline pb-8">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-gold">
          Private Advisory Desk
        </p>
        <h1 className="mt-2 font-serif text-3xl font-semibold text-navy sm:text-4xl">
          Contact Us &amp; Schedule a Site Visit
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          Speak directly with a senior {settings.companyName} advisor regarding residential
          acquisitions, commercial leases, or off-market portfolios.
        </p>
      </div>

      <div className="mt-10 grid gap-10 lg:grid-cols-12">
        {/* Form */}
        <section
          id="schedule-visit"
          className="rounded-xl border border-hairline bg-surface p-7 sm:p-9 lg:col-span-7"
        >
          <h2 className="font-serif text-2xl font-semibold text-navy">Send an Inquiry</h2>
          <p className="mt-1 text-xs text-muted">
            Our advisory desk responds within 2 business hours.
          </p>

          {submitted ? (
            <div className="mt-6 flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-5 text-sm text-emerald-900">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
              <div>
                <p className="font-semibold">Thank you — your inquiry has been logged.</p>
                <p className="mt-1 text-xs text-emerald-800">
                  A senior advisor will contact you shortly to discuss your requirements or confirm
                  your site visit.
                </p>
                <button
                  type="button"
                  onClick={() => setSubmitted(false)}
                  className="mt-3 text-xs font-semibold text-navy underline"
                >
                  Submit another inquiry
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={(e) => void handleSubmit(e)} className="mt-6 space-y-4">
              {error && (
                <p className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
                  {error}
                </p>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-navy">
                    Full Name *
                  </label>
                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your full name"
                    className="h-11 w-full rounded-lg border border-hairline bg-canvas/50 px-3.5 text-sm outline-none focus:border-navy focus:bg-surface"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-navy">
                    Phone / WhatsApp *
                  </label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder={settings.phone}
                    className="h-11 w-full rounded-lg border border-hairline bg-canvas/50 px-3.5 text-sm outline-none focus:border-navy focus:bg-surface"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-navy">
                    Email Address
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="h-11 w-full rounded-lg border border-hairline bg-canvas/50 px-3.5 text-sm outline-none focus:border-navy focus:bg-surface"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-navy">
                    Inquiry Type
                  </label>
                  <select
                    value={source}
                    onChange={(e) => setSource(e.target.value as 'contact_form' | 'site_visit')}
                    className="h-11 w-full rounded-lg border border-hairline bg-surface px-3.5 text-sm outline-none focus:border-navy"
                  >
                    <option value="site_visit">Schedule Private Site Visit</option>
                    <option value="contact_form">General Property Advisory</option>
                  </select>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-navy">
                    Preferred Locality
                  </label>
                  <input
                    value={preferredLocation}
                    onChange={(e) => setPreferredLocation(e.target.value)}
                    placeholder="e.g. Bandra, Worli, Powai, Thane"
                    className="h-11 w-full rounded-lg border border-hairline bg-canvas/50 px-3.5 text-sm outline-none focus:border-navy focus:bg-surface"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-navy">
                    Estimated Budget
                  </label>
                  <input
                    value={budget}
                    onChange={(e) => setBudget(e.target.value)}
                    placeholder="e.g. ₹2 Cr - ₹5 Cr"
                    className="h-11 w-full rounded-lg border border-hairline bg-canvas/50 px-3.5 text-sm outline-none focus:border-navy focus:bg-surface"
                  />
                </div>
              </div>

              {source === 'site_visit' && (
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-navy">
                    Preferred Visit Date &amp; Time (optional)
                  </label>
                  <input
                    type="datetime-local"
                    value={preferredDate}
                    onChange={(e) => setPreferredDate(e.target.value)}
                    className="h-11 w-full rounded-lg border border-hairline bg-canvas/50 px-3.5 text-sm outline-none focus:border-navy focus:bg-surface"
                  />
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-navy">
                  Requirements / Message
                </label>
                <textarea
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Share preferred locality, property type, budget, or specific listing..."
                  className="w-full rounded-lg border border-hairline bg-canvas/50 p-3.5 text-sm outline-none focus:border-navy focus:bg-surface"
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-lg bg-navy px-6 text-sm font-medium text-white transition hover:bg-navy-dark disabled:opacity-50"
              >
                <CalendarCheck2 className="h-4 w-4 text-gold" />
                <span>{isSubmitting ? 'Submitting...' : 'Submit Inquiry'}</span>
              </button>
            </form>
          )}
        </section>

        {/* Office Info + Map (Admin-Controlled) */}
        <aside className="space-y-6 lg:col-span-5">
          <div className="rounded-xl border border-hairline bg-navy p-7 text-white">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-gold">
              Flagship Office
            </p>
            <h2 className="mt-2 font-serif text-2xl font-semibold">{settings.companyName}</h2>
            <ul className="mt-6 space-y-4 text-sm text-white/80">
              <li className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                <span>{settings.address}</span>
              </li>
              <li>
                <a href={`tel:${cleanPhoneHref}`} className="inline-flex items-center gap-3 hover:text-white">
                  <Phone className="h-4 w-4 shrink-0 text-gold" />
                  <span>{settings.phone}</span>
                </a>
              </li>
              <li>
                <a
                  href={`mailto:${settings.email}`}
                  className="inline-flex items-center gap-3 hover:text-white"
                >
                  <Mail className="h-4 w-4 shrink-0 text-gold" />
                  <span>{settings.email}</span>
                </a>
              </li>
              <li className="flex items-center gap-3">
                <Clock className="h-4 w-4 shrink-0 text-gold" />
                <span>{settings.officeHours}</span>
              </li>
            </ul>

            <a
              href={`https://wa.me/${cleanWa}?text=${encodeURIComponent(
                `Hello ${settings.companyName}, I would like to schedule a consultation.`,
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-gold px-4 py-2.5 text-xs font-semibold text-navy transition hover:bg-gold-hover"
            >
              <MessageCircle className="h-4 w-4" />
              <span>Chat Instantly on WhatsApp</span>
            </a>
          </div>

          <div className="overflow-hidden rounded-xl border border-hairline bg-surface">
            <iframe
              title={`${settings.companyName} Office Location`}
              src={`https://www.google.com/maps?q=${encodeURIComponent(settings.address)}&output=embed`}
              loading="lazy"
              className="h-56 w-full border-0"
            />
          </div>
        </aside>
      </div>
    </div>
  );
}
