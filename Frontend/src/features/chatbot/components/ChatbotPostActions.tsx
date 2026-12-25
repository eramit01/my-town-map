'use client';

import Link from 'next/link';
import { useState } from 'react';
import { CalendarCheck2, CheckCircle2, Compass, MessageCircle, PhoneCall } from 'lucide-react';
import { cn } from '@/shared/lib/cn';
import { formatLocationSummary, formatRequirementLabel } from '../lib/flowEngine';
import type { ChatbotAnswers, ChatbotLeadResult, MatchedProperty } from '../types/chatbot.types';

interface ChatbotPostActionsProps {
  leadResult: ChatbotLeadResult;
  answers: ChatbotAnswers;
  matches: MatchedProperty[];
  timeSlots: string[];
  whatsappNumber: string;
  whatsappEnabled: boolean;
  onBookVisit: (payload: {
    propertyId: number | null;
    propertyTitle: string | null;
    visitDate: string;
    timeSlot: string;
  }) => Promise<void>;
  onRequestCallback: (timing: string) => Promise<void>;
  onLogWhatsApp: () => Promise<void>;
}

const CALLBACK_OPTIONS = [
  'Immediately',
  'Within 2 Hours',
  'Tomorrow',
  'Choose a Preferred Time',
] as const;

export function ChatbotPostActions({
  leadResult,
  answers,
  matches,
  timeSlots,
  whatsappNumber,
  whatsappEnabled,
  onBookVisit,
  onRequestCallback,
  onLogWhatsApp,
}: ChatbotPostActionsProps) {
  const [mode, setMode] = useState<'menu' | 'visit' | 'callback' | 'done'>('menu');
  const [selectedPropertyId, setSelectedPropertyId] = useState<string>(
    matches[0] ? String(matches[0].id) : '',
  );
  const [visitDate, setVisitDate] = useState<string>(() => {
    const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000);
    return tomorrow.toISOString().slice(0, 10);
  });
  const [timeSlot, setTimeSlot] = useState<string>(timeSlots[0] ?? '10 AM – 12 PM');
  const [customCallback, setCustomCallback] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [doneMessage, setDoneMessage] = useState('');

  const handleVisitSubmit = async () => {
    if (!visitDate) return;
    setIsSaving(true);
    try {
      const prop = matches.find((m) => String(m.id) === selectedPropertyId);
      await onBookVisit({
        propertyId: prop?.id ?? null,
        propertyTitle: prop?.title ?? 'Curated Shortlist Visit',
        visitDate,
        timeSlot,
      });
      setDoneMessage(`Site visit requested for ${visitDate} (${timeSlot}). Our advisor will confirm shortly.`);
      setMode('done');
    } finally {
      setIsSaving(false);
    }
  };

  const handleCallbackClick = async (timing: string) => {
    setIsSaving(true);
    try {
      await onRequestCallback(timing);
      setDoneMessage(`Callback scheduled (${timing}). Our advisor will reach out as requested.`);
      setMode('done');
    } finally {
      setIsSaving(false);
    }
  };

  const cleanWa = whatsappNumber.replace(/[^\d]/g, '') || '919820012345';
  const waText = encodeURIComponent(
    `Hi, I just submitted Enquiry #${leadResult.leadId} via Property Assistant.\nRequirement: ${formatRequirementLabel(
      answers,
    )}\nLocation: ${formatLocationSummary(answers)}\nBudget: ${answers.budgetLabel || 'Flexible'}\nConfiguration: ${
      answers.configuration || answers.propertyType || 'Flexible'
    }\nPlease share matching property details.`,
  );

  const exploreParams = new URLSearchParams();
  if (answers.requirement === 'rent' || answers.commercialIntent === 'rent_commercial') {
    exploreParams.set('listing', 'rent');
  } else {
    exploreParams.set('listing', 'buy');
  }
  const firstLocation = answers.locations?.[0] || answers.customLocation;
  if (firstLocation) exploreParams.set('location', firstLocation);

  return (
    <div className="space-y-3 rounded-xl border border-emerald-200 bg-surface p-4 shadow-xs">
      <div className="flex items-start gap-2.5 rounded-lg bg-emerald-50 p-3 text-xs text-emerald-900">
        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
        <div>
          <p className="font-semibold">
            Thank you! Your property enquiry (#{leadResult.leadId}) has been submitted.
          </p>
          {leadResult.assignedAgentName && (
            <p className="mt-0.5 text-[11px] text-emerald-800">
              Assigned Advisor: <strong>{leadResult.assignedAgentName}</strong>
            </p>
          )}
        </div>
      </div>

      {mode === 'menu' && (
        <div className="space-y-2">
          <p className="text-xs font-semibold text-navy">How would you like to proceed?</p>
          <button
            type="button"
            onClick={() => setMode('visit')}
            className="flex w-full cursor-pointer items-center gap-2 rounded-lg bg-navy px-3.5 py-2.5 text-left text-xs font-semibold text-white transition hover:bg-navy-dark"
          >
            <CalendarCheck2 className="h-4 w-4 text-gold" />
            <span>Schedule a Site Visit</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('callback')}
            className="flex w-full cursor-pointer items-center gap-2 rounded-lg border border-hairline bg-canvas/60 px-3.5 py-2.5 text-left text-xs font-semibold text-navy transition hover:border-gold"
          >
            <PhoneCall className="h-4 w-4 text-gold" />
            <span>Request a Callback</span>
          </button>
          {whatsappEnabled && (
            <a
              href={`https://wa.me/${cleanWa}?text=${waText}`}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => void onLogWhatsApp()}
              className="flex w-full items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-left text-xs font-semibold text-emerald-800 transition hover:bg-emerald-100"
            >
              <MessageCircle className="h-4 w-4" />
              <span>Receive Property Details on WhatsApp</span>
            </a>
          )}
          <Link
            href={`/properties?${exploreParams.toString()}`}
            className="flex w-full items-center gap-2 rounded-lg border border-hairline px-3.5 py-2.5 text-left text-xs font-semibold text-muted transition hover:border-navy hover:text-navy"
          >
            <Compass className="h-4 w-4 text-gold" />
            <span>Continue Exploring Properties</span>
          </Link>
        </div>
      )}

      {mode === 'visit' && (
        <div className="space-y-3 text-xs">
          <p className="font-semibold text-navy">Schedule Your Site Visit</p>
          {matches.length > 0 && (
            <div>
              <label className="mb-1 block text-[11px] font-medium text-muted">
                Which property would you like to visit?
              </label>
              <select
                value={selectedPropertyId}
                onChange={(e) => setSelectedPropertyId(e.target.value)}
                className="h-9 w-full rounded-lg border border-hairline bg-canvas/50 px-2.5 text-xs"
              >
                {matches.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.title} ({m.location})
                  </option>
                ))}
                <option value="">Multiple / Curated Shortlist Tour</option>
              </select>
            </div>
          )}
          <div>
            <label className="mb-1 block text-[11px] font-medium text-muted">Preferred Date</label>
            <input
              type="date"
              min={new Date().toISOString().slice(0, 10)}
              value={visitDate}
              onChange={(e) => setVisitDate(e.target.value)}
              className="h-9 w-full rounded-lg border border-hairline bg-canvas/50 px-2.5 text-xs"
            />
          </div>
          <div>
            <p className="mb-1 text-[11px] font-medium text-muted">Available Time Slots</p>
            <div className="grid grid-cols-2 gap-1.5">
              {timeSlots.map((slot) => (
                <button
                  key={slot}
                  type="button"
                  onClick={() => setTimeSlot(slot)}
                  className={cn(
                    'cursor-pointer rounded-lg border px-2 py-1.5 text-[11px] font-semibold transition',
                    timeSlot === slot
                      ? 'border-navy bg-navy text-white'
                      : 'border-hairline bg-canvas/50 text-navy',
                  )}
                >
                  {slot}
                </button>
              ))}
            </div>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setMode('menu')}
              className="rounded-lg border border-hairline px-3 py-2 text-xs font-medium text-muted"
            >
              Back
            </button>
            <button
              type="button"
              disabled={isSaving}
              onClick={() => void handleVisitSubmit()}
              className="flex-1 cursor-pointer rounded-lg bg-navy px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"
            >
              {isSaving ? 'Scheduling...' : 'Confirm Site Visit'}
            </button>
          </div>
        </div>
      )}

      {mode === 'callback' && (
        <div className="space-y-2.5 text-xs">
          <p className="font-semibold text-navy">When should our advisor call you?</p>
          <div className="grid grid-cols-2 gap-1.5">
            {CALLBACK_OPTIONS.slice(0, 3).map((opt) => (
              <button
                key={opt}
                type="button"
                disabled={isSaving}
                onClick={() => void handleCallbackClick(opt)}
                className="cursor-pointer rounded-lg border border-hairline bg-canvas/60 px-2.5 py-2 text-xs font-semibold text-navy hover:border-gold hover:bg-navy hover:text-white"
              >
                {opt}
              </button>
            ))}
          </div>
          <div className="flex gap-1.5">
            <input
              type="text"
              value={customCallback}
              onChange={(e) => setCustomCallback(e.target.value)}
              placeholder="Or type preferred time (e.g. Saturday 5 PM)"
              className="h-9 flex-1 rounded-lg border border-hairline bg-canvas/50 px-2.5 text-xs"
            />
            <button
              type="button"
              disabled={isSaving || !customCallback.trim()}
              onClick={() => void handleCallbackClick(customCallback.trim())}
              className="rounded-lg bg-navy px-3 text-xs font-semibold text-white disabled:opacity-40"
            >
              Save
            </button>
          </div>
          <button
            type="button"
            onClick={() => setMode('menu')}
            className="text-[11px] font-medium text-muted underline"
          >
            Back to options
          </button>
        </div>
      )}

      {mode === 'done' && (
        <div className="space-y-2.5 text-xs">
          <p className="font-medium text-navy">{doneMessage}</p>
          <Link
            href={`/properties?${exploreParams.toString()}`}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-navy px-4 py-2 text-xs font-semibold text-white"
          >
            <Compass className="h-3.5 w-3.5 text-gold" />
            <span>Explore Matching Properties</span>
          </Link>
        </div>
      )}
    </div>
  );
}
