'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Building2, LogOut, Mail, MessageSquare, Phone, User } from 'lucide-react';
import { apiRequest } from '@/shared/lib/apiClient';
import { useAuth } from '../context/AuthProvider';

interface MyLead {
  id: number;
  propertyTitle: string | null;
  propertySlug: string | null;
  status: string;
  source: string;
  message: string | null;
  createdAt: string;
}

export function AccountView() {
  const router = useRouter();
  const { user, isLoading, logout } = useAuth();
  const [inquiries, setInquiries] = useState<MyLead[]>([]);

  useEffect(() => {
    if (!user) return;
    apiRequest<{ items: MyLead[] }>('/leads/my', { method: 'GET', cache: 'no-store' })
      .then((res) => setInquiries(res.items))
      .catch(() => undefined);
  }, [user]);

  if (isLoading) {
    return (
      <div className="mx-auto max-w-4xl py-16">
        <div className="h-40 animate-pulse rounded-xl border border-hairline bg-surface" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-lg rounded-xl border border-hairline bg-surface p-8 text-center">
        <h1 className="font-serif text-2xl font-semibold text-navy">Sign In Required</h1>
        <p className="mt-2 text-sm text-muted">
          Please sign in to view your MyTownMap profile and submitted property inquiries.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link
            href="/login"
            className="rounded-lg bg-navy px-5 py-2.5 text-sm font-medium text-white hover:bg-navy-dark"
          >
            Sign In
          </Link>
          <Link
            href="/register"
            className="rounded-lg border border-hairline px-5 py-2.5 text-sm font-medium text-navy hover:bg-canvas"
          >
            Create Account
          </Link>
        </div>
      </div>
    );
  }

  const handleLogout = async () => {
    await logout();
    router.push('/');
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-hairline bg-surface p-6 sm:flex-row sm:items-center sm:p-8">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-navy text-gold">
            <User className="h-6 w-6" />
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-gold">
              {user.role.replace('_', ' ')}
            </p>
            <h1 className="font-serif text-2xl font-semibold text-navy">{user.name}</h1>
            <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
              <span className="inline-flex items-center gap-1.5">
                <Mail className="h-3.5 w-3.5" />
                {user.email}
              </span>
              {user.phone && (
                <span className="inline-flex items-center gap-1.5">
                  <Phone className="h-3.5 w-3.5" />
                  {user.phone}
                </span>
              )}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void handleLogout()}
          className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-hairline px-4 py-2 text-xs font-semibold text-charcoal transition hover:border-navy/30 hover:bg-canvas"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>Sign Out</span>
        </button>
      </div>

      <section className="rounded-xl border border-hairline bg-surface p-6 sm:p-8">
        <div className="flex items-center justify-between border-b border-hairline pb-4">
          <div className="flex items-center gap-2">
            <MessageSquare className="h-4 w-4 text-gold" />
            <h2 className="font-serif text-xl font-semibold text-navy">
              My Property Inquiries ({inquiries.length})
            </h2>
          </div>
          <Link href="/properties" className="inline-flex items-center gap-1 text-xs font-semibold text-navy hover:text-gold">
            <Building2 className="h-3.5 w-3.5" />
            Browse Properties
          </Link>
        </div>

        {inquiries.length === 0 ? (
          <p className="mt-5 text-sm text-muted">
            You haven&apos;t submitted any property inquiries yet. Explore listings to request a
            private site visit.
          </p>
        ) : (
          <div className="mt-4 divide-y divide-hairline">
            {inquiries.map((lead) => (
              <div key={lead.id} className="flex flex-col justify-between gap-2 py-3.5 sm:flex-row sm:items-center">
                <div>
                  <p className="text-sm font-semibold text-navy">
                    {lead.propertySlug ? (
                      <Link href={`/properties/${lead.propertySlug}`} className="hover:underline">
                        {lead.propertyTitle}
                      </Link>
                    ) : (
                      lead.propertyTitle || 'General Advisory Inquiry'
                    )}
                  </p>
                  {lead.message && <p className="mt-0.5 text-xs text-muted">{lead.message}</p>}
                </div>
                <div className="flex items-center gap-3 text-xs">
                  <span className="rounded-full bg-canvas px-2.5 py-1 font-semibold capitalize text-navy">
                    {lead.status.replace(/_/g, ' ')}
                  </span>
                  <span className="text-muted">{new Date(lead.createdAt).toLocaleDateString()}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
