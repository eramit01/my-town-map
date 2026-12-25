import type { Metadata } from 'next';
import Link from 'next/link';
import {
  ArrowRight,
  Building2,
  FileCheck2,
  Globe2,
  Home,
  KeyRound,
  Landmark,
} from 'lucide-react';
import { DynamicCmsIntro } from '@/shared/components/DynamicCmsIntro';

export const metadata: Metadata = {
  title: 'Real Estate Advisory Services',
  description:
    'Comprehensive residential acquisition, luxury leasing, commercial advisory, NRI property management, and RERA legal diligence.',
};

const SERVICES = [
  {
    icon: Home,
    title: 'Residential Acquisition Advisory',
    description:
      'Bespoke property shortlisting, comparative market valuation, private viewings, and disciplined price negotiation for primary homes.',
  },
  {
    icon: Landmark,
    title: 'Private Luxury & Off-Market Desk',
    description:
      'Discreet access to sea-facing penthouses, heritage bungalows, and architectural villas not publicly listed on mass portals.',
  },
  {
    icon: Building2,
    title: 'Commercial & Corporate Leasing',
    description:
      'End-to-end Grade-A office representation, lease structuring, fit-out planning, and pre-leased yield investments across BKC and Worli.',
  },
  {
    icon: Globe2,
    title: 'NRI & Global Investor Desk',
    description:
      'Virtual walkthroughs, FEMA & repatriation guidance, power-of-attorney coordination, and turnkey tenancy management.',
  },
  {
    icon: FileCheck2,
    title: 'Legal, Title & RERA Due Diligence',
    description:
      'Independent 30-year title verification, MahaRERA compliance audit, stamp duty advisory, and seamless sub-registrar execution.',
  },
  {
    icon: KeyRound,
    title: 'Portfolio & Rental Management',
    description:
      'Corporate tenant placement, agreement registration, periodic inspections, and transparent yield reporting for asset owners.',
  },
] as const;

export default function ServicesPage() {
  return (
    <main className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <DynamicCmsIntro
        slug="services"
        eyebrow="End-to-End Advisory"
        defaultTitle="Real Estate Services Tailored to Every Stage"
        defaultBody="From initial market discovery to title registration and portfolio leasing, our team delivers institutional precision."
      />

      <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {SERVICES.map((service) => {
          const Icon = service.icon;
          return (
            <article
              key={service.title}
              className="flex flex-col justify-between rounded-xl border border-hairline bg-surface p-7 transition hover:-translate-y-0.5 hover:border-gold hover:shadow-md"
            >
              <div>
                <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-navy text-gold">
                  <Icon className="h-5 w-5" strokeWidth={1.75} />
                </div>
                <h2 className="mt-5 font-serif text-xl font-semibold text-navy">
                  {service.title}
                </h2>
                <p className="mt-2.5 text-sm leading-relaxed text-muted">{service.description}</p>
              </div>
              <Link
                href="/contact#schedule-visit"
                className="mt-6 inline-flex items-center gap-1.5 text-xs font-semibold text-navy hover:text-gold"
              >
                <span>Speak to an Advisor</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </article>
          );
        })}
      </div>
    </main>
  );
}
