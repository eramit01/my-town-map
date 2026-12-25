'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { partnersApi } from '../api/partners.api';
import { DEFAULT_PARTNERS } from '../data/defaultPartners';
import type { PartnerItem } from '../types/partner.types';

function PartnerLogoCard({ partner }: { partner: PartnerItem }) {
  const href = `/properties?developer=${encodeURIComponent(partner.developerQuery)}&partner=${encodeURIComponent(
    partner.name,
  )}`;

  return (
    <Link
      href={href}
      title={`View properties by ${partner.name}`}
      aria-label={`View properties by ${partner.name}`}
      className="group flex h-[96px] w-[220px] shrink-0 items-center justify-center rounded-2xl border border-hairline bg-white px-6 py-4 shadow-[0_6px_20px_-14px_rgba(0,31,72,0.16)] transition-all duration-300 hover:-translate-y-1 hover:border-gold hover:shadow-[0_14px_30px_-12px_rgba(46,74,111,0.24)] sm:h-[110px] sm:w-[255px]"
    >
      <Image
        src={partner.logoUrl}
        alt={partner.name}
        width={190}
        height={72}
        unoptimized
        className="max-h-[64px] w-auto max-w-[185px] object-contain transition-transform duration-300 group-hover:scale-105 sm:max-h-[72px] sm:max-w-[205px]"
      />
    </Link>
  );
}

export function OurPartnersSection() {
  const [partners, setPartners] = useState<PartnerItem[]>(DEFAULT_PARTNERS);

  useEffect(() => {
    const controller = new AbortController();
    partnersApi
      .listPublic(controller.signal)
      .then((live) => {
        if (live.length > 0) setPartners(live);
      })
      .catch(() => {
        // Keep default local partner logos when API/DB is offline
      });
    return () => controller.abort();
  }, []);

  const { rowOne, rowTwo } = useMemo(() => {
    const active = partners.filter((p) => p.isActive);
    const r1 = active.filter((p) => p.rowGroup === 1);
    const r2 = active.filter((p) => p.rowGroup === 2);

    if (r1.length > 0 && r2.length > 0) {
      return { rowOne: r1, rowTwo: r2 };
    }
    const mid = Math.ceil(active.length / 2);
    return {
      rowOne: active.slice(0, mid),
      rowTwo: active.slice(mid),
    };
  }, [partners]);

  if (rowOne.length === 0 && rowTwo.length === 0) return null;

  const rowOneTrack = [...rowOne, ...rowOne, ...rowOne, ...rowOne];
  const rowTwoTrack = [...rowTwo, ...rowTwo, ...rowTwo, ...rowTwo];

  return (
    <section
      aria-labelledby="our-partners-heading"
      className="relative overflow-hidden border-b border-hairline bg-surface py-14 sm:py-18"
    >
      <div className="mx-auto max-w-7xl px-4 text-center sm:px-6 lg:px-8">
        <h2
          id="our-partners-heading"
          className="font-serif text-3xl font-semibold tracking-tight text-navy sm:text-4xl"
        >
          Our Partners
        </h2>
        <div aria-hidden="true" className="mx-auto mt-3 h-[3px] w-14 rounded-full bg-gold" />
      </div>

      {/* Dual-Row Slow Marquee Tracks */}
      <div className="relative mt-10 space-y-5">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 z-10 w-10 bg-gradient-to-r from-surface to-transparent sm:w-24"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 z-10 w-10 bg-gradient-to-l from-surface to-transparent sm:w-24"
        />

        {rowOne.length > 0 && (
          <div className="partners-marquee-row overflow-hidden py-1">
            <div className="partners-marquee-left flex w-max gap-5">
              {rowOneTrack.map((partner, idx) => (
                <PartnerLogoCard key={`r1-${partner.id}-${idx}`} partner={partner} />
              ))}
            </div>
          </div>
        )}

        {rowTwo.length > 0 && (
          <div className="partners-marquee-row overflow-hidden py-1">
            <div className="partners-marquee-right flex w-max gap-5">
              {rowTwoTrack.map((partner, idx) => (
                <PartnerLogoCard key={`r2-${partner.id}-${idx}`} partner={partner} />
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
