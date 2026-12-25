'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ArrowRight, Award, BadgeCheck, Mail, MessageCircle, Phone, User } from 'lucide-react';
import { apiRequest } from '@/shared/lib/apiClient';
import { FALLBACK_AGENTS } from '../data/fallbackAgents';
import type { Agent } from '../types/agent.types';

export function AgentsGrid() {
  const [agents, setAgents] = useState<Agent[]>(FALLBACK_AGENTS);

  useEffect(() => {
    const controller = new AbortController();
    apiRequest<Agent[]>('/agents', { method: 'GET', cache: 'no-store', signal: controller.signal })
      .then((list) => {
        if (list.length > 0) setAgents(list);
      })
      .catch(() => undefined);
    return () => controller.abort();
  }, []);

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <div className="max-w-2xl border-b border-hairline pb-8">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-gold">
          Private Advisory Team
        </p>
        <h1 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-navy sm:text-4xl">
          Meet Our Real Estate Advisors
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          RERA-registered specialists with deep neighborhood mastery across Mumbai&apos;s prime
          residential and commercial markets.
        </p>
      </div>

      <div className="mt-10 grid grid-cols-1 gap-7 md:grid-cols-2 lg:grid-cols-3">
        {agents.map((agent) => (
          <article
            key={agent.id}
            className="flex flex-col justify-between rounded-xl border border-hairline bg-surface p-6 transition hover:-translate-y-0.5 hover:border-navy/25 hover:shadow-md"
          >
            <div>
              <div className="flex items-center gap-4">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-navy text-gold">
                  <User className="h-7 w-7" />
                </div>
                <div>
                  <h2 className="font-serif text-xl font-semibold text-navy">{agent.name}</h2>
                  <p className="text-xs font-medium text-gold">{agent.title}</p>
                  <p className="mt-1 inline-flex items-center gap-1 text-[11px] text-muted">
                    <Award className="h-3.5 w-3.5 text-gold" />
                    {agent.experienceYears}+ Years Experience
                  </p>
                </div>
              </div>

              {agent.bio && (
                <p className="mt-4 line-clamp-3 text-xs leading-relaxed text-charcoal/85">
                  {agent.bio}
                </p>
              )}

              {agent.specialties.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {agent.specialties.map((spec) => (
                    <span
                      key={spec}
                      className="rounded-md border border-hairline bg-canvas px-2.5 py-1 text-[11px] font-medium text-navy"
                    >
                      {spec}
                    </span>
                  ))}
                </div>
              )}

              {agent.licenseNumber && (
                <p className="mt-4 inline-flex items-center gap-1.5 text-[11px] text-muted">
                  <BadgeCheck className="h-3.5 w-3.5 text-gold" />
                  RERA Reg: {agent.licenseNumber}
                </p>
              )}
            </div>

            <div className="mt-6 space-y-3 border-t border-hairline pt-4">
              <div className="grid grid-cols-2 gap-2">
                <a
                  href={`tel:${agent.phone.replace(/\s+/g, '')}`}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-navy px-3 py-2 text-xs font-semibold text-white hover:bg-navy-dark"
                >
                  <Phone className="h-3.5 w-3.5 text-gold" />
                  Call
                </a>
                <a
                  href={`https://wa.me/${agent.whatsapp.replace(/[^0-9]/g, '')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-hairline bg-canvas px-3 py-2 text-xs font-semibold text-navy hover:border-gold"
                >
                  <MessageCircle className="h-3.5 w-3.5 text-emerald-700" />
                  WhatsApp
                </a>
              </div>

              <div className="flex items-center justify-between text-xs">
                <a
                  href={`mailto:${agent.email}`}
                  className="inline-flex items-center gap-1 text-muted hover:text-navy"
                >
                  <Mail className="h-3.5 w-3.5" />
                  Email
                </a>
                <Link
                  href={`/agents/${agent.slug}`}
                  className="inline-flex items-center gap-1 font-semibold text-navy hover:text-gold"
                >
                  <span>View Portfolio</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
