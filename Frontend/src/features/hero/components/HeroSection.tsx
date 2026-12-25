'use client';

import { Award, Building2, MapPin, ShieldCheck } from 'lucide-react';
import { cn } from '@/shared/lib/cn';
import { useHeroConfig } from '../hooks/useHeroConfig';
import type { HeroBackgroundStyle } from '../types/hero.types';
import { HeroSearchBox } from './HeroSearchBox';

const BACKGROUND_CLASSES: Record<Exclude<HeroBackgroundStyle, 'image'>, string> = {
  midnight: 'bg-navy-dark',
  emerald: 'bg-[#0F2A26]',
  slate: 'bg-[#18202C]',
};

const DEFAULT_BG_IMAGE = '/images/hero-real-estate.jpg';

const TRUST_HIGHLIGHTS = [
  { icon: Building2, value: '2,500+', label: 'Verified Residences' },
  { icon: ShieldCheck, value: '100%', label: 'RERA & Title Checked' },
  { icon: MapPin, value: '25+', label: 'Prime Localities' },
  { icon: Award, value: 'Dedicated', label: 'Private Advisors' },
] as const;

export function HeroSection() {
  const { config } = useHeroConfig();

  const resolvedImageUrl =
    config.backgroundStyle === 'image'
      ? config.backgroundImageUrl || DEFAULT_BG_IMAGE
      : null;

  return (
    <section
      aria-label="Property search hero"
      className={cn(
        'relative isolate z-20 flex min-h-[600px] w-full flex-col justify-center text-white sm:min-h-[640px] lg:min-h-[680px]',
        resolvedImageUrl
          ? 'bg-navy-dark'
          : BACKGROUND_CLASSES[
              config.backgroundStyle === 'image' ? 'midnight' : config.backgroundStyle
            ],
      )}
    >
      {/* Background clipped inside its own wrapper so downward dropdowns are never clipped */}
      {resolvedImageUrl && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
          <div
            className="absolute inset-0 bg-cover bg-center bg-no-repeat"
            style={{ backgroundImage: `url("${resolvedImageUrl}")` }}
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#001F48]/80 via-[#2E4A6F]/50 to-[#001F48]/88" />
        </div>
      )}

      {/* Editorial Hero Content — higher z-index than bottom metrics bar so dropdowns float cleanly over it */}
      <div className="relative z-30 mx-auto flex w-full max-w-6xl flex-1 flex-col items-center justify-center px-4 pb-14 pt-16 text-center sm:px-6 sm:pb-16 sm:pt-20 lg:px-8">
        {config.eyebrowBadge && (
          <p className="mb-4 inline-flex items-center gap-2 border-y border-gold/40 px-4 py-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-gold">
            <span>{config.eyebrowBadge}</span>
          </p>
        )}

        <h1 className="max-w-4xl font-serif text-3xl font-semibold tracking-tight text-white [text-shadow:0_2px_20px_rgba(13,29,48,0.55)] sm:text-5xl lg:text-[54px] lg:leading-[1.12]">
          {config.headline}
        </h1>

        <p className="mt-4 max-w-2xl text-sm leading-relaxed text-white/85 sm:text-base">
          {config.subtitle}
        </p>

        <div className="mt-9 w-full sm:mt-11">
          <HeroSearchBox config={config} />
        </div>
      </div>

      {/* Subtle Bottom Architectural Metrics Bar */}
      <div className="relative z-10 border-t border-white/15 bg-navy-dark/70 backdrop-blur-md">
        <div className="mx-auto grid max-w-6xl grid-cols-2 gap-4 px-4 py-4 sm:px-6 lg:grid-cols-4 lg:px-8">
          {TRUST_HIGHLIGHTS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.label}
                className="flex items-center justify-center gap-3 sm:justify-start lg:justify-center"
              >
                <Icon className="h-4 w-4 shrink-0 text-gold" strokeWidth={1.75} />
                <div className="text-left leading-tight">
                  <p className="text-sm font-semibold text-white">{item.value}</p>
                  <p className="text-[11px] text-white/65">{item.label}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
