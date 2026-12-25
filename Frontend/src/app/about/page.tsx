import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, Award, Building2, Compass, ShieldCheck } from 'lucide-react';
import { DynamicCmsIntro } from '@/shared/components/DynamicCmsIntro';

export const metadata: Metadata = {
  title: 'About Us',
  description:
    'Learn about MyTownMap Private Realty — our RERA-first verification process, hyperlocal advisory philosophy, and leadership.',
};

const FAQS = [
  {
    q: 'How does MyTownMap verify every property listing?',
    a: 'Every property undergoes physical inspection, carpet-area reconciliation, MahaRERA registration checks, and ownership/title verification before going live.',
  },
  {
    q: 'Can I schedule a private site visit directly online?',
    a: 'Yes. Every property page includes a Schedule a Private Site Visit form along with instant WhatsApp and phone access to the assigned advisor.',
  },
  {
    q: 'Do you assist NRI buyers and corporate commercial leases?',
    a: 'Yes. Our dedicated NRI and Commercial Advisory desks support virtual tours, power-of-attorney documentation, and Grade-A commercial leasing across Mumbai.',
  },
] as const;

export default function AboutPage() {
  return (
    <main className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <DynamicCmsIntro
        slug="about"
        eyebrow="Our Story & Ethos"
        defaultTitle="Redefining Real Estate Advisory Through Verification & Craft."
        defaultBody="MyTownMap was founded to bring institutional rigor, transparent pricing, and editorial clarity to buying, selling, and leasing premier real estate. Whether acquiring a waterfront villa or a corporate headquarters, our advisors deliver certainty at every step."
      />

      <section className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { icon: ShieldCheck, title: 'Verified Inventory', desc: 'Zero duplicate or unverified listings — every title and RERA record checked.' },
          { icon: Compass, title: 'Local Mastery', desc: 'Deep street-level valuation data across Bandra, Worli, Powai, BKC, Thane & Navi Mumbai.' },
          { icon: Building2, title: 'Residential & Commercial', desc: 'Curated luxury residences alongside LEED-certified corporate floor plates.' },
          { icon: Award, title: 'Client-First Discretion', desc: 'Private viewings, transparent negotiations, and end-to-end legal coordination.' },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.title} className="rounded-xl border border-hairline bg-surface p-6">
              <Icon className="h-5 w-5 text-gold" />
              <h2 className="mt-4 font-serif text-lg font-semibold text-navy">{item.title}</h2>
              <p className="mt-2 text-xs leading-relaxed text-muted">{item.desc}</p>
            </div>
          );
        })}
      </section>

      {/* FAQs */}
      <section className="mt-16 border-t border-hairline pt-12">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-gold">
          Frequently Asked Questions
        </p>
        <h2 className="mt-2 font-serif text-2xl font-semibold text-navy sm:text-3xl">
          How We Work With Clients
        </h2>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {FAQS.map((faq) => (
            <div key={faq.q} className="rounded-xl border border-hairline bg-surface p-6">
              <h3 className="font-serif text-base font-semibold text-navy">{faq.q}</h3>
              <p className="mt-2 text-xs leading-relaxed text-muted">{faq.a}</p>
            </div>
          ))}
        </div>

        <div className="mt-10">
          <Link
            href="/contact"
            className="inline-flex items-center gap-2 rounded-lg bg-navy px-6 py-3 text-xs font-semibold uppercase tracking-[0.12em] text-white hover:bg-navy-dark"
          >
            <span>Connect With Our Advisory Team</span>
            <ArrowRight className="h-4 w-4 text-gold" />
          </Link>
        </div>
      </section>
    </main>
  );
}
