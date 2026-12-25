'use client';

import Image from 'next/image';
import Link from 'next/link';
import { ArrowUpRight, Building2, CalendarCheck2, MapPin, PhoneCall, RefreshCw, SlidersHorizontal } from 'lucide-react';
import { formatLocationSummary, formatRequirementLabel } from '../lib/flowEngine';
import type { ChatbotAnswers, MatchedProperty } from '../types/chatbot.types';

interface ChatbotPropertyCardsProps {
  answers: ChatbotAnswers;
  matches: MatchedProperty[];
  isLoading: boolean;
  onProceedToContact: (intent?: 'site_visit' | 'callback') => void;
  onChangeLocations: () => void;
  onChangeBudget: () => void;
}

function formatPrice(p: MatchedProperty): string {
  if (p.priceOnRequest) return 'Price on Request';
  if (p.listingType === 'rent' || p.listingType === 'lease') {
    return `₹${p.price.toLocaleString('en-IN')}/mo`;
  }
  if (p.price >= 10_000_000) {
    return `₹${(p.price / 10_000_000).toFixed(2).replace(/\.?0+$/, '')} Cr`;
  }
  if (p.price >= 100_000) {
    return `₹${(p.price / 100_000).toFixed(1).replace(/\.0$/, '')} L`;
  }
  return `₹${p.price.toLocaleString('en-IN')}`;
}

export function ChatbotPropertyCards({
  answers,
  matches,
  isLoading,
  onProceedToContact,
  onChangeLocations,
  onChangeBudget,
}: ChatbotPropertyCardsProps) {
  return (
    <div className="space-y-3">
      {/* Preference Summary Card */}
      <div className="rounded-xl border border-hairline bg-surface p-3.5 shadow-xs">
        <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-gold">
          Your Property Preferences
        </p>
        <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
          <div>
            <p className="text-[10px] text-muted">Requirement</p>
            <p className="font-semibold text-navy">{formatRequirementLabel(answers)}</p>
          </div>
          <div>
            <p className="text-[10px] text-muted">Configuration</p>
            <p className="font-semibold text-navy">{answers.configuration || answers.propertyType || 'Flexible'}</p>
          </div>
          <div>
            <p className="text-[10px] text-muted">Location</p>
            <p className="truncate font-semibold text-navy">{formatLocationSummary(answers)}</p>
          </div>
          <div>
            <p className="text-[10px] text-muted">Budget</p>
            <p className="font-semibold text-navy">{answers.budgetLabel || 'Not Decided'}</p>
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="flex items-center gap-2 rounded-xl border border-hairline bg-surface px-4 py-4 text-xs text-muted">
          <RefreshCw className="h-4 w-4 animate-spin text-gold" />
          <span>Checking live active inventory against your preferences...</span>
        </div>
      ) : matches.length > 0 ? (
        <div className="space-y-2.5">
          <p className="text-[11px] font-semibold text-navy">
            Suggested matching properties ({matches.length} verified active listings)
          </p>
          {matches.slice(0, 3).map((prop) => (
            <div
              key={prop.id}
              className="flex gap-3 overflow-hidden rounded-xl border border-hairline bg-surface p-2.5 shadow-xs transition hover:border-gold"
            >
              <div className="relative h-20 w-24 shrink-0 overflow-hidden rounded-lg bg-navy-dark">
                <Image
                  src={prop.featuredImage || '/images/properties/penthouse.jpg'}
                  alt={prop.title}
                  fill
                  sizes="96px"
                  className="object-cover"
                />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-navy">{prop.title}</p>
                <p className="mt-0.5 flex items-center gap-1 text-[11px] text-muted">
                  <MapPin className="h-3 w-3 shrink-0 text-gold" />
                  <span className="truncate">
                    {prop.bedrooms > 0 ? `${prop.bedrooms} BHK · ` : `${prop.carpetArea} ${prop.areaUnit} · `}
                    {prop.location}
                  </span>
                </p>
                <div className="mt-2 flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-navy">{formatPrice(prop)}</span>
                  <Link
                    href={`/properties/${prop.slug}`}
                    target="_blank"
                    className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-gold hover:text-navy"
                  >
                    <span>View</span>
                    <ArrowUpRight className="h-3 w-3" />
                  </Link>
                </div>
              </div>
            </div>
          ))}

          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              onClick={() => onProceedToContact('site_visit')}
              className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-navy px-3 py-2 text-xs font-semibold text-white transition hover:bg-navy-dark"
            >
              <CalendarCheck2 className="h-3.5 w-3.5 text-gold" />
              <span>Book Site Visit</span>
            </button>
            <button
              type="button"
              onClick={() => onProceedToContact('callback')}
              className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-navy/25 bg-surface px-3 py-2 text-xs font-semibold text-navy transition hover:border-navy"
            >
              <PhoneCall className="h-3.5 w-3.5 text-gold" />
              <span>Get Callback</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-3 rounded-xl border border-gold/30 bg-surface p-4 text-xs">
          <div className="flex items-start gap-2.5">
            <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
            <div>
              <p className="font-semibold text-navy">
                No exact match in live inventory right now.
              </p>
              <p className="mt-1 leading-relaxed text-muted">
                No worries! We can still help you find a suitable property. Would you like our
                property expert to contact you when a matching property becomes available?
              </p>
            </div>
          </div>
          <div className="flex flex-col gap-1.5">
            <button
              type="button"
              onClick={() => onProceedToContact('callback')}
              className="w-full cursor-pointer rounded-lg bg-navy px-3 py-2 text-xs font-semibold text-white transition hover:bg-navy-dark"
            >
              Yes, Contact Me
            </button>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={onChangeLocations}
                className="inline-flex cursor-pointer items-center justify-center gap-1 rounded-lg border border-hairline bg-canvas px-2.5 py-2 text-[11px] font-semibold text-navy hover:border-gold"
              >
                <MapPin className="h-3 w-3 text-gold" />
                <span>Alternative Locations</span>
              </button>
              <button
                type="button"
                onClick={onChangeBudget}
                className="inline-flex cursor-pointer items-center justify-center gap-1 rounded-lg border border-hairline bg-canvas px-2.5 py-2 text-[11px] font-semibold text-navy hover:border-gold"
              >
                <SlidersHorizontal className="h-3 w-3 text-gold" />
                <span>Change Budget</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
