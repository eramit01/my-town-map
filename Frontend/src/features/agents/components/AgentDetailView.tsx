import Link from 'next/link';
import { Award, BadgeCheck, Globe2, Mail, MessageCircle, Phone, User } from 'lucide-react';
import { PropertyCard, type Property } from '@/features/properties';
import type { Agent } from '../types/agent.types';

export function AgentDetailView({ agent, properties }: { agent: Agent; properties: Property[] }) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-2 text-xs text-muted">
        <Link href="/" className="hover:text-navy">
          Home
        </Link>
        <span>/</span>
        <Link href="/agents" className="hover:text-navy">
          Our Advisors
        </Link>
        <span>/</span>
        <span className="font-medium text-navy">{agent.name}</span>
      </nav>

      <section className="rounded-xl border border-hairline bg-surface p-7 sm:p-10">
        <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
            <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-navy text-gold">
              <User className="h-9 w-9" />
            </div>
            <div className="max-w-2xl">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-gold">
                {agent.title}
              </p>
              <h1 className="mt-1 font-serif text-3xl font-semibold text-navy">{agent.name}</h1>
              {agent.bio && (
                <p className="mt-3 text-sm leading-relaxed text-charcoal/85">{agent.bio}</p>
              )}

              <div className="mt-4 flex flex-wrap gap-4 text-xs text-muted">
                <span className="inline-flex items-center gap-1.5">
                  <Award className="h-4 w-4 text-gold" />
                  {agent.experienceYears}+ Years Advisory Experience
                </span>
                {agent.licenseNumber && (
                  <span className="inline-flex items-center gap-1.5">
                    <BadgeCheck className="h-4 w-4 text-gold" />
                    RERA: {agent.licenseNumber}
                  </span>
                )}
                {agent.languages.length > 0 && (
                  <span className="inline-flex items-center gap-1.5">
                    <Globe2 className="h-4 w-4 text-gold" />
                    {agent.languages.join(', ')}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex shrink-0 flex-col gap-2.5 sm:flex-row md:flex-col">
            <a
              href={`tel:${agent.phone.replace(/\s+/g, '')}`}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-navy px-5 py-2.5 text-xs font-semibold text-white hover:bg-navy-dark"
            >
              <Phone className="h-3.5 w-3.5 text-gold" />
              <span>{agent.phone}</span>
            </a>
            <a
              href={`https://wa.me/${agent.whatsapp.replace(/[^0-9]/g, '')}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-hairline bg-canvas px-5 py-2.5 text-xs font-semibold text-navy hover:border-gold"
            >
              <MessageCircle className="h-3.5 w-3.5 text-emerald-700" />
              <span>WhatsApp Advisor</span>
            </a>
            <a
              href={`mailto:${agent.email}`}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-hairline px-5 py-2.5 text-xs font-medium text-charcoal hover:bg-canvas"
            >
              <Mail className="h-3.5 w-3.5 text-gold" />
              <span>{agent.email}</span>
            </a>
          </div>
        </div>
      </section>

      <section className="mt-12">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-gold">
          Active Portfolio
        </p>
        <h2 className="mt-1.5 font-serif text-2xl font-semibold text-navy sm:text-3xl">
          Properties Represented by {agent.name} ({properties.length})
        </h2>

        {properties.length === 0 ? (
          <div className="mt-6 rounded-xl border border-hairline bg-surface p-8 text-center text-sm text-muted">
            No public listings currently assigned. Contact {agent.name} directly for off-market
            inventory.
          </div>
        ) : (
          <div className="mt-7 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {properties.map((p) => (
              <PropertyCard key={p.id} property={p} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
