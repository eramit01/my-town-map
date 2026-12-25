'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  Archive,
  ArrowRight,
  Building2,
  CalendarCheck2,
  CheckCircle2,
  Clock,
  Download,
  Eye,
  FileEdit,
  LayoutDashboard,
  MessageSquareQuote,
  Percent,
  Plus,
  RefreshCw,
  Star,
  UserSquare2,
} from 'lucide-react';
import { apiRequest } from '@/shared/lib/apiClient';
import { cn } from '@/shared/lib/cn';

type DateRange = '7d' | '30d' | '90d' | 'all';

interface DashboardStats {
  range: DateRange;
  kpis: {
    totalProperties: number;
    activeListings: number;
    draftProperties: number;
    archivedProperties: number;
    featuredProperties: number;
    soldProperties: number;
    rentedProperties: number;
    totalPropertyViews: number;
    totalLeads: number;
    newInquiries: number;
    scheduledSiteVisits: number;
    pendingFollowUps: number;
    conversionRate: number;
    totalAgents: number;
  };
  leadPipeline: { status: string; count: number }[];
  leadSources: { source: string; count: number }[];
  popularLocations: { location: string; count: number }[];
  portfolioByType: { propertyType: string; listings: number; totalValue: number }[];
  recentLeads: {
    id: number;
    name: string;
    phone: string;
    source: string;
    status: string;
    priority: string;
    propertyTitle: string | null;
    createdAt: string;
  }[];
  recentProperties: {
    id: number;
    slug: string;
    title: string;
    location: string;
    price: number;
    listingType: string;
    status: string;
    viewsCount: number;
    createdAt: string;
  }[];
  recentActivities: {
    id: number;
    leadId: number;
    leadName: string | null;
    actorName: string | null;
    action: string;
    createdAt: string;
  }[];
}

function formatCompactPrice(price: number): string {
  if (price >= 10_000_000) return `₹${(price / 10_000_000).toFixed(2).replace(/\.?0+$/, '')} Cr`;
  if (price >= 100_000) return `₹${(price / 100_000).toFixed(1).replace(/\.0$/, '')} L`;
  return `₹${price.toLocaleString('en-IN')}`;
}

export function DashboardHome() {
  const [range, setRange] = useState<DateRange>('30d');
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadStats = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await apiRequest<DashboardStats>(`/dashboard/stats?range=${range}`, {
        method: 'GET',
        cache: 'no-store',
      });
      setStats(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to fetch dashboard analytics');
    } finally {
      setIsLoading(false);
    }
  }, [range]);

  useEffect(() => {
    void loadStats();
  }, [loadStats]);

  const handleExportSummary = () => {
    if (!stats) return;
    const rows = [
      ['Metric', 'Value'],
      ['Date Range', range],
      ['Total Properties', String(stats.kpis.totalProperties)],
      ['Published Properties', String(stats.kpis.activeListings)],
      ['Draft Properties', String(stats.kpis.draftProperties)],
      ['Archived Properties', String(stats.kpis.archivedProperties)],
      ['Featured Properties', String(stats.kpis.featuredProperties)],
      ['Total Property Views', String(stats.kpis.totalPropertyViews)],
      ['Total Leads', String(stats.kpis.totalLeads)],
      ['New Enquiries', String(stats.kpis.newInquiries)],
      ['Pending Follow-ups (7d)', String(stats.kpis.pendingFollowUps)],
      ['Scheduled Site Visits', String(stats.kpis.scheduledSiteVisits)],
      ['Enquiry Conversion Rate (%)', `${stats.kpis.conversionRate}%`],
      ['Active Agents', String(stats.kpis.totalAgents)],
    ];
    const csv = rows.map((r) => r.map((c) => `"${c}"`).join(',')).join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mytownmap-analytics-${range}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const kpis = stats?.kpis;
  const maxTypeCount = Math.max(1, ...(stats?.portfolioByType.map((p) => p.listings) ?? [1]));
  const maxLeadCount = Math.max(1, ...(stats?.leadPipeline.map((l) => l.count) ?? [1]));
  const maxSourceCount = Math.max(1, ...(stats?.leadSources.map((s) => s.count) ?? [1]));
  const maxLocationCount = Math.max(1, ...(stats?.popularLocations.map((l) => l.count) ?? [1]));

  return (
    <div className="space-y-6">
      {/* Header & Date Filters */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#142B45] text-[#C5A46D]">
            <LayoutDashboard className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
              Executive Dashboard &amp; Analytics
            </h1>
            <p className="text-xs text-slate-500 sm:text-sm">
              Live metrics computed directly from MySQL inventory, views, and CRM lead records.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1">
            {(
              [
                { id: '7d', label: '7D' },
                { id: '30d', label: '30D' },
                { id: '90d', label: '90D' },
                { id: 'all', label: 'All Time' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setRange(opt.id)}
                className={cn(
                  'rounded-lg px-2.5 py-1 text-xs font-semibold transition',
                  range === opt.id
                    ? 'bg-[#142B45] text-white'
                    : 'text-slate-600 hover:bg-slate-100',
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleExportSummary}
            disabled={!stats}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" />
            Export Report
          </button>

          <button
            type="button"
            onClick={() => void loadStats()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className={cn('h-3.5 w-3.5', isLoading && 'animate-spin')} />
          </button>

          <Link
            href="/properties"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#142B45] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0D1D30]"
          >
            <Plus className="h-4 w-4 text-[#C5A46D]" />
            Properties
          </Link>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">
          {error}
        </div>
      )}

      {/* 12 Live KPI Cards */}
      <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-4">
        {[
          { label: 'Total Properties', value: kpis?.totalProperties ?? 0, icon: Building2, accent: 'text-[#142B45]' },
          { label: 'Published Listings', value: kpis?.activeListings ?? 0, icon: CheckCircle2, accent: 'text-emerald-600' },
          { label: 'Draft Properties', value: kpis?.draftProperties ?? 0, icon: FileEdit, accent: 'text-slate-500' },
          { label: 'Archived Listings', value: kpis?.archivedProperties ?? 0, icon: Archive, accent: 'text-zinc-500' },
          { label: 'Featured Properties', value: kpis?.featuredProperties ?? 0, icon: Star, accent: 'text-amber-500' },
          { label: 'Total Property Views', value: kpis?.totalPropertyViews ?? 0, icon: Eye, accent: 'text-sky-600' },
          { label: 'Total Enquiries', value: kpis?.totalLeads ?? 0, icon: MessageSquareQuote, accent: 'text-[#142B45]' },
          { label: 'New Enquiries', value: kpis?.newInquiries ?? 0, icon: Activity, accent: 'text-indigo-600' },
          { label: 'Pending Follow-ups', value: kpis?.pendingFollowUps ?? 0, icon: Clock, accent: 'text-rose-600' },
          { label: 'Scheduled Site Visits', value: kpis?.scheduledSiteVisits ?? 0, icon: CalendarCheck2, accent: 'text-amber-600' },
          {
            label: 'Conversion Rate',
            value: `${kpis?.conversionRate ?? 0}%`,
            icon: Percent,
            accent: 'text-emerald-600',
          },
          { label: 'Active Agents', value: kpis?.totalAgents ?? 0, icon: UserSquare2, accent: 'text-emerald-600' },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
            >
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-slate-500">{card.label}</p>
                <Icon className={cn('h-4 w-4', card.accent)} />
              </div>
              <p className="mt-2 text-2xl font-bold tabular-nums text-slate-900">
                {isLoading ? '—' : card.value}
              </p>
            </div>
          );
        })}
      </div>

      {/* Analytics Charts Grid (4 Real-Data Panels) */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <h2 className="text-sm font-bold text-slate-900">Portfolio Performance by Asset Type</h2>
          <p className="text-xs text-slate-500">Live inventory distribution &amp; aggregate value</p>
          <div className="mt-4 space-y-3">
            {(stats?.portfolioByType ?? []).length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-400">No property records yet.</p>
            ) : (
              stats?.portfolioByType.map((row) => (
                <div key={row.propertyType} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-800">{row.propertyType}</span>
                    <span className="text-slate-500">
                      {row.listings} listings • {formatCompactPrice(row.totalValue)}
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-[#142B45]"
                      style={{ width: `${Math.max(8, (row.listings / maxTypeCount) * 100)}%` }}
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <h2 className="text-sm font-bold text-slate-900">Lead Conversion Funnel</h2>
          <p className="text-xs text-slate-500">CRM stage distribution for selected period</p>
          <div className="mt-4 space-y-3">
            {(stats?.leadPipeline ?? []).length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-400">No enquiries in this period.</p>
            ) : (
              stats?.leadPipeline.map((row) => (
                <div key={row.status} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold capitalize text-slate-800">
                      {row.status.replace(/_/g, ' ')}
                    </span>
                    <span className="font-semibold tabular-nums text-slate-600">{row.count}</span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-[#C5A46D]"
                      style={{ width: `${Math.max(8, (row.count / maxLeadCount) * 100)}%` }}
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <h2 className="text-sm font-bold text-slate-900">Lead Source Analytics</h2>
          <p className="text-xs text-slate-500">Where buyer &amp; investor enquiries originate</p>
          <div className="mt-4 space-y-3">
            {(stats?.leadSources ?? []).length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-400">No lead source data yet.</p>
            ) : (
              stats?.leadSources.map((row) => (
                <div key={row.source} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold capitalize text-slate-800">
                      {row.source.replace(/_/g, ' ')}
                    </span>
                    <span className="font-semibold tabular-nums text-slate-600">{row.count}</span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-emerald-600"
                      style={{ width: `${Math.max(8, (row.count / maxSourceCount) * 100)}%` }}
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <h2 className="text-sm font-bold text-slate-900">Top Localities by Inventory</h2>
          <p className="text-xs text-slate-500">Most active real estate micro-markets</p>
          <div className="mt-4 space-y-3">
            {(stats?.popularLocations ?? []).length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-400">No location stats yet.</p>
            ) : (
              stats?.popularLocations.map((row) => (
                <div key={row.location} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-800">{row.location}</span>
                    <span className="font-semibold tabular-nums text-slate-600">
                      {row.count} listings
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-sky-600"
                      style={{ width: `${Math.max(8, (row.count / maxLocationCount) * 100)}%` }}
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </div>

      {/* Operational Feeds */}
      <div className="grid gap-6 lg:grid-cols-3">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="text-sm font-bold text-slate-900">Recent Inquiries</h2>
            <Link href="/leads" className="inline-flex items-center gap-1 text-xs font-semibold text-[#142B45]">
              All <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="mt-3 divide-y divide-slate-100">
            {(stats?.recentLeads ?? []).length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-400">No inquiries yet.</p>
            ) : (
              stats?.recentLeads.map((l) => (
                <div key={l.id} className="py-2.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-900">{l.name}</span>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold capitalize text-slate-700">
                      {l.status.replace(/_/g, ' ')}
                    </span>
                  </div>
                  <p className="mt-0.5 truncate text-[11px] text-slate-500">
                    {l.propertyTitle || 'General Consultation'} • {l.phone}
                  </p>
                </div>
              ))
            )}
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="text-sm font-bold text-slate-900">Recent Listings</h2>
            <Link href="/properties" className="inline-flex items-center gap-1 text-xs font-semibold text-[#142B45]">
              All <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="mt-3 divide-y divide-slate-100">
            {(stats?.recentProperties ?? []).length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-400">No listings yet.</p>
            ) : (
              stats?.recentProperties.map((p) => (
                <div key={p.id} className="py-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate font-semibold text-slate-900">{p.title}</span>
                    <span className="shrink-0 font-semibold text-[#142B45]">
                      {formatCompactPrice(p.price)}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] capitalize text-slate-500">
                    {p.location} • {p.status} • {p.viewsCount} views
                  </p>
                </div>
              ))
            )}
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="text-sm font-bold text-slate-900">CRM Activity</h2>
            <Link href="/activity" className="text-xs font-semibold text-[#142B45]">
              Audit Logs
            </Link>
          </div>
          <div className="mt-3 space-y-3">
            {(stats?.recentActivities ?? []).length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-400">No lead activity yet.</p>
            ) : (
              stats?.recentActivities.map((act) => (
                <div key={act.id} className="border-l-2 border-[#C5A46D] pl-3 text-xs">
                  <p className="font-semibold text-slate-800">{act.action}</p>
                  <p className="text-[11px] text-slate-500">
                    {act.leadName || `Lead #${act.leadId}`} • {act.actorName || 'System'}
                  </p>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
