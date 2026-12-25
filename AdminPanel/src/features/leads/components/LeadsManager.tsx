'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Download,
  Mail,
  MessageCircle,
  MessageSquareQuote,
  Phone,
  Plus,
  RefreshCw,
  Search,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import { useAdminAuth } from '@/features/auth';
import { env } from '@/shared/config/env';
import { apiRequest } from '@/shared/lib/apiClient';
import { cn } from '@/shared/lib/cn';

const LEAD_STATUSES = [
  'new',
  'contacted',
  'qualified',
  'interested',
  'site_visit_scheduled',
  'site_visit_completed',
  'negotiation',
  'converted',
  'lost',
] as const;

const LEAD_SOURCES = [
  'website',
  'website_chatbot',
  'property_enquiry',
  'contact_form',
  'whatsapp',
  'phone',
  'social_media',
  'manual',
  'site_visit',
] as const;

const LEAD_PRIORITIES = ['low', 'medium', 'high', 'urgent'] as const;

type LeadStatus = (typeof LEAD_STATUSES)[number];
type LeadSource = (typeof LEAD_SOURCES)[number];
type LeadPriority = (typeof LEAD_PRIORITIES)[number];

interface LeadActivity {
  id: number;
  actorName: string | null;
  action: string;
  note: string | null;
  createdAt: string;
}

interface AdminLead {
  id: number;
  propertyId: number | null;
  propertyTitle: string | null;
  assignedAgentId: number | null;
  assignedAgentName: string | null;
  name: string;
  phone: string;
  email: string | null;
  budget: string | null;
  preferredLocation: string | null;
  requirement?: string | null;
  propertyCategory?: string | null;
  propertyType?: string | null;
  configuration?: string | null;
  propertyStatus?: string | null;
  purpose?: string | null;
  timeline?: string | null;
  financing?: string | null;
  siteVisitRequested?: boolean;
  leadScore?: number | null;
  leadPriorityTier?: 'Hot' | 'Warm' | 'Cold' | null;
  chatbotSessionId?: string | null;
  consentRecorded?: boolean;
  preferredContactMethod?: string | null;
  message: string | null;
  source: LeadSource;
  status: LeadStatus;
  priority: LeadPriority;
  preferredVisitDate: string | null;
  followUpDate: string | null;
  notes: string | null;
  duplicateCount: number;
  createdAt: string;
  activities?: LeadActivity[];
}

const STATUS_BADGES: Record<LeadStatus, string> = {
  new: 'bg-blue-100 text-blue-800',
  contacted: 'bg-indigo-100 text-indigo-800',
  qualified: 'bg-cyan-100 text-cyan-800',
  interested: 'bg-teal-100 text-teal-800',
  site_visit_scheduled: 'bg-amber-100 text-amber-800',
  site_visit_completed: 'bg-orange-100 text-orange-800',
  negotiation: 'bg-purple-100 text-purple-800',
  converted: 'bg-emerald-100 text-emerald-800',
  lost: 'bg-rose-100 text-rose-700',
};

const PRIORITY_BADGES: Record<LeadPriority, string> = {
  low: 'bg-slate-100 text-slate-600',
  medium: 'bg-sky-100 text-sky-700',
  high: 'bg-amber-100 text-amber-800',
  urgent: 'bg-rose-100 text-rose-700',
};

export function LeadsManager() {
  const { can } = useAdminAuth();
  const [leads, setLeads] = useState<AdminLead[]>([]);
  const [total, setTotal] = useState(0);
  const [agents, setAgents] = useState<{ id: number; name: string }[]>([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [sourceFilter, setSourceFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [selectedLead, setSelectedLead] = useState<AdminLead | null>(null);
  const [followUpInput, setFollowUpInput] = useState('');
  const [notesInput, setNotesInput] = useState('');
  const [activityNote, setActivityNote] = useState('');

  // Manual Lead Modal
  const [manualOpen, setManualOpen] = useState(false);
  const [mName, setMName] = useState('');
  const [mPhone, setMPhone] = useState('');
  const [mEmail, setMEmail] = useState('');
  const [mBudget, setMBudget] = useState('');
  const [mLocation, setMLocation] = useState('');
  const [mSource, setMSource] = useState<LeadSource>('manual');
  const [mPriority, setMPriority] = useState<LeadPriority>('high');
  const [mAgentId, setMAgentId] = useState('');
  const [mNotes, setMNotes] = useState('');
  const [isAddingManual, setIsAddingManual] = useState(false);

  const loadLeads = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams({ limit: '50' });
      if (statusFilter !== 'all') qs.set('status', statusFilter);
      if (sourceFilter !== 'all') qs.set('source', sourceFilter);
      if (priorityFilter !== 'all') qs.set('priority', priorityFilter);
      if (search.trim()) qs.set('search', search.trim());
      const res = await apiRequest<{ items: AdminLead[]; total: number }>(`/leads?${qs.toString()}`, {
        method: 'GET',
        cache: 'no-store',
      });
      setLeads(res.items);
      setTotal(res.total);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load leads');
    } finally {
      setIsLoading(false);
    }
  }, [statusFilter, sourceFilter, priorityFilter, search]);

  useEffect(() => {
    const timer = window.setTimeout(() => void loadLeads(), 200);
    return () => window.clearTimeout(timer);
  }, [loadLeads]);

  useEffect(() => {
    apiRequest<{ id: number; name: string }[]>('/agents')
      .then(setAgents)
      .catch(() => undefined);
  }, []);

  const notify = (msg: string) => {
    setFeedback(msg);
    window.setTimeout(() => setFeedback((prev) => (prev === msg ? null : prev)), 3500);
  };

  const handleExportCsv = async () => {
    try {
      const qs = new URLSearchParams();
      if (statusFilter !== 'all') qs.set('status', statusFilter);
      if (sourceFilter !== 'all') qs.set('source', sourceFilter);
      if (priorityFilter !== 'all') qs.set('priority', priorityFilter);
      if (search.trim()) qs.set('search', search.trim());
      const token =
        typeof window !== 'undefined' ? window.localStorage.getItem('mtm_admin_token') : null;
      const res = await fetch(`${env.apiUrl.replace(/\/$/, '')}/leads/export?${qs.toString()}`, {
        credentials: 'include',
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });
      if (!res.ok) throw new Error('Unable to export CSV');
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `mytownmap-leads-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      window.URL.revokeObjectURL(url);
      notify('Leads exported to CSV.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'CSV export failed');
    }
  };

  const handleAddManual = async (e: FormEvent) => {
    e.preventDefault();
    setIsAddingManual(true);
    setError(null);
    try {
      await apiRequest('/leads/manual', {
        method: 'POST',
        body: {
          name: mName.trim(),
          phone: mPhone.trim(),
          email: mEmail.trim() || null,
          budget: mBudget.trim() || null,
          preferredLocation: mLocation.trim() || null,
          source: mSource,
          priority: mPriority,
          assignedAgentId: mAgentId ? Number(mAgentId) : null,
          notes: mNotes.trim() || null,
        },
      });
      setManualOpen(false);
      setMName('');
      setMPhone('');
      setMEmail('');
      setMBudget('');
      setMLocation('');
      setMNotes('');
      notify('Manual lead added to CRM.');
      await loadLeads();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to add lead');
    } finally {
      setIsAddingManual(false);
    }
  };

  const openLeadDrawer = async (id: number) => {
    try {
      const full = await apiRequest<AdminLead>(`/leads/${id}`, { method: 'GET', cache: 'no-store' });
      setSelectedLead(full);
      setFollowUpInput(full.followUpDate ? full.followUpDate.slice(0, 16) : '');
      setNotesInput(full.notes ?? '');
      setActivityNote('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to open lead details');
    }
  };

  const handleUpdateLead = async (
    id: number,
    patch: {
      status?: LeadStatus;
      priority?: LeadPriority;
      assignedAgentId?: number | null;
      followUpDate?: string | null;
      notes?: string | null;
    },
  ) => {
    try {
      const updated = await apiRequest<AdminLead>(`/leads/${id}`, {
        method: 'PATCH',
        body: patch,
      });
      setLeads((prev) => prev.map((l) => (l.id === id ? updated : l)));
      if (selectedLead?.id === id) setSelectedLead(updated);
      notify('Lead updated.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update lead');
    }
  };

  const handleAddActivity = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedLead || !activityNote.trim()) return;
    try {
      const updated = await apiRequest<AdminLead>(`/leads/${selectedLead.id}/activities`, {
        method: 'POST',
        body: { action: 'Follow-up Note', note: activityNote.trim() },
      });
      setSelectedLead(updated);
      setActivityNote('');
      notify('Activity logged.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to log activity');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#142B45]/10 text-[#142B45]">
            <MessageSquareQuote className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
              Leads &amp; Sales CRM ({total})
            </h1>
            <p className="text-xs text-slate-500 sm:text-sm">
              Track enquiries, spot duplicate phone numbers, assign advisors, log calls, and export CSV.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void loadLeads()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className={cn('h-3.5 w-3.5', isLoading && 'animate-spin')} />
            Refresh
          </button>
          {can('leads:export') && (
            <button
              type="button"
              onClick={() => void handleExportCsv()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </button>
          )}
          {can('leads:create') && (
            <button
              type="button"
              onClick={() => setManualOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#142B45] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0D1D30]"
            >
              <Plus className="h-4 w-4 text-[#C5A46D]" />
              Add Manual Lead
            </button>
          )}
        </div>
      </div>

      {feedback && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800">
          <CheckCircle2 className="h-4 w-4" />
          <span>{feedback}</span>
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">
          {error}
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setStatusFilter('all')}
            className={cn(
              'rounded-lg px-2.5 py-1.5 text-xs font-medium',
              statusFilter === 'all' ? 'bg-[#142B45] text-white' : 'bg-slate-100 text-slate-600',
            )}
          >
            All Stages
          </button>
          {LEAD_STATUSES.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={cn(
                'rounded-lg px-2.5 py-1.5 text-xs font-medium capitalize',
                statusFilter === st ? 'bg-[#142B45] text-white' : 'bg-slate-100 text-slate-600',
              )}
            >
              {st.replace(/_/g, ' ')}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value)}
            className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium capitalize"
          >
            <option value="all">All Sources</option>
            {LEAD_SOURCES.map((s) => (
              <option key={s} value={s}>
                {s.replace(/_/g, ' ')}
              </option>
            ))}
          </select>
          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium capitalize"
          >
            <option value="all">All Priorities</option>
            {LEAD_PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
          <div className="relative flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search lead, phone, area, property..."
              className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-xs outline-none focus:border-[#142B45] focus:bg-white"
            />
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
        <table className="w-full min-w-[980px] text-left text-xs">
          <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-4 py-3">Client</th>
              <th className="px-4 py-3">Property / Requirements</th>
              <th className="px-4 py-3">Source &amp; Priority</th>
              <th className="px-4 py-3">Advisor</th>
              <th className="px-4 py-3">Stage</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {isLoading ? (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-slate-400">
                  Loading leads...
                </td>
              </tr>
            ) : leads.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-slate-500">
                  No inquiries match your filters.
                </td>
              </tr>
            ) : (
              leads.map((lead) => (
                <tr key={lead.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => void openLeadDrawer(lead.id)}
                        className="text-left font-semibold text-[#142B45] hover:underline"
                      >
                        {lead.name}
                      </button>
                      {lead.duplicateCount > 0 && (
                        <span
                          title={`${lead.duplicateCount} other lead(s) share this phone number`}
                          className="inline-flex items-center gap-0.5 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800"
                        >
                          <AlertTriangle className="h-2.5 w-2.5" />
                          Dup
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500">{lead.phone}</p>
                  </td>
                  <td className="px-4 py-3 text-slate-700">
                    <p className="font-medium">{lead.propertyTitle || 'General Consultation'}</p>
                    {(lead.budget || lead.preferredLocation) && (
                      <p className="text-[11px] text-slate-500">
                        {[lead.budget, lead.preferredLocation].filter(Boolean).join(' • ')}
                      </p>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase text-slate-600">
                        {lead.source.replace(/_/g, ' ')}
                      </span>
                      {lead.leadPriorityTier && (
                        <span
                          className={cn(
                            'rounded-full px-2 py-0.5 text-[10px] font-bold',
                            lead.leadPriorityTier === 'Hot'
                              ? 'bg-rose-100 text-rose-700'
                              : lead.leadPriorityTier === 'Warm'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-sky-100 text-sky-700',
                          )}
                        >
                          {lead.leadPriorityTier} · {lead.leadScore ?? 0}
                        </span>
                      )}
                      <select
                        value={lead.priority}
                        onChange={(e) =>
                          void handleUpdateLead(lead.id, {
                            priority: e.target.value as LeadPriority,
                          })
                        }
                        className={cn(
                          'rounded-full px-2 py-0.5 text-[10px] font-semibold capitalize outline-none',
                          PRIORITY_BADGES[lead.priority],
                        )}
                      >
                        {LEAD_PRIORITIES.map((p) => (
                          <option key={p} value={p}>
                            {p}
                          </option>
                        ))}
                      </select>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <select
                      value={lead.assignedAgentId ?? ''}
                      onChange={(e) =>
                        void handleUpdateLead(lead.id, {
                          assignedAgentId: e.target.value ? Number(e.target.value) : null,
                        })
                      }
                      className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs"
                    >
                      <option value="">Unassigned</option>
                      {agents.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.name}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-4 py-3">
                    <select
                      value={lead.status}
                      onChange={(e) =>
                        void handleUpdateLead(lead.id, { status: e.target.value as LeadStatus })
                      }
                      className={cn(
                        'rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize outline-none',
                        STATUS_BADGES[lead.status],
                      )}
                    >
                      {LEAD_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st.replace(/_/g, ' ')}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => void openLeadDrawer(lead.id)}
                        className="rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        Details
                      </button>
                      {can('leads:delete') && (
                        <button
                          type="button"
                          onClick={async () => {
                            if (!window.confirm(`Delete lead "${lead.name}"?`)) return;
                            await apiRequest(`/leads/${lead.id}`, { method: 'DELETE' });
                            setLeads((prev) => prev.filter((l) => l.id !== lead.id));
                            if (selectedLead?.id === lead.id) setSelectedLead(null);
                            notify('Lead deleted.');
                          }}
                          className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Manual Lead Modal */}
      {manualOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <button
            type="button"
            aria-label="Close backdrop"
            onClick={() => setManualOpen(false)}
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
          />
          <div className="relative z-10 w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-base font-bold text-slate-900">Add Manual Lead</h2>
              <button
                type="button"
                onClick={() => setManualOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={(e) => void handleAddManual(e)} className="mt-4 grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Full Name *</label>
                <input
                  required
                  value={mName}
                  onChange={(e) => setMName(e.target.value)}
                  className="h-9 w-full rounded-xl border border-slate-300 px-3 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Phone *</label>
                <input
                  required
                  value={mPhone}
                  onChange={(e) => setMPhone(e.target.value)}
                  className="h-9 w-full rounded-xl border border-slate-300 px-3 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Email</label>
                <input
                  type="email"
                  value={mEmail}
                  onChange={(e) => setMEmail(e.target.value)}
                  className="h-9 w-full rounded-xl border border-slate-300 px-3 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Budget</label>
                <input
                  value={mBudget}
                  onChange={(e) => setMBudget(e.target.value)}
                  placeholder="e.g. ₹3 Cr - ₹5 Cr"
                  className="h-9 w-full rounded-xl border border-slate-300 px-3 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Preferred Location
                </label>
                <input
                  value={mLocation}
                  onChange={(e) => setMLocation(e.target.value)}
                  placeholder="e.g. Bandra West, Powai"
                  className="h-9 w-full rounded-xl border border-slate-300 px-3 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Lead Source</label>
                <select
                  value={mSource}
                  onChange={(e) => setMSource(e.target.value as LeadSource)}
                  className="h-9 w-full rounded-xl border border-slate-300 px-3 text-xs capitalize"
                >
                  {LEAD_SOURCES.map((s) => (
                    <option key={s} value={s}>
                      {s.replace(/_/g, ' ')}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Priority</label>
                <select
                  value={mPriority}
                  onChange={(e) => setMPriority(e.target.value as LeadPriority)}
                  className="h-9 w-full rounded-xl border border-slate-300 px-3 text-xs capitalize"
                >
                  {LEAD_PRIORITIES.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Assign Agent</label>
                <select
                  value={mAgentId}
                  onChange={(e) => setMAgentId(e.target.value)}
                  className="h-9 w-full rounded-xl border border-slate-300 px-3 text-xs"
                >
                  <option value="">Unassigned</option>
                  {agents.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-slate-700">Notes</label>
                <textarea
                  rows={2}
                  value={mNotes}
                  onChange={(e) => setMNotes(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 p-2.5 text-xs"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2 sm:col-span-2">
                <button
                  type="button"
                  onClick={() => setManualOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isAddingManual}
                  className="rounded-xl bg-[#142B45] px-4 py-2 text-xs font-semibold text-white"
                >
                  {isAddingManual ? 'Adding...' : 'Add Lead'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Lead Detail & Activity Slide-over Drawer */}
      {selectedLead && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <button
            type="button"
            aria-label="Close drawer"
            onClick={() => setSelectedLead(null)}
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
          />
          <div className="relative z-10 flex h-full w-full max-w-lg flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">{selectedLead.name}</h2>
                <p className="text-xs text-slate-500">
                  Lead #{selectedLead.id} • {selectedLead.source.replace(/_/g, ' ')} • Priority:{' '}
                  <span className="capitalize">{selectedLead.priority}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedLead(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto p-6 text-xs">
              <div className="flex flex-wrap gap-2">
                <a
                  href={`tel:${selectedLead.phone}`}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#142B45] px-3 py-1.5 font-semibold text-white"
                >
                  <Phone className="h-3.5 w-3.5 text-[#C5A46D]" />
                  {selectedLead.phone}
                </a>
                <a
                  href={`https://wa.me/${selectedLead.phone.replace(/[^0-9]/g, '')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 font-semibold text-emerald-700"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  WhatsApp
                </a>
                {selectedLead.email && (
                  <a
                    href={`mailto:${selectedLead.email}`}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 font-medium text-slate-700"
                  >
                    <Mail className="h-3.5 w-3.5" />
                    {selectedLead.email}
                  </a>
                )}
              </div>

              {(selectedLead.budget || selectedLead.preferredLocation || selectedLead.requirement) && (
                <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                  <div>
                    <p className="text-[10px] font-semibold uppercase text-slate-400">Budget</p>
                    <p className="mt-0.5 font-semibold text-slate-800">
                      {selectedLead.budget || 'Not specified'}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] font-semibold uppercase text-slate-400">
                      Preferred Area
                    </p>
                    <p className="mt-0.5 font-semibold text-slate-800">
                      {selectedLead.preferredLocation || 'Not specified'}
                    </p>
                  </div>
                  {selectedLead.requirement && (
                    <div>
                      <p className="text-[10px] font-semibold uppercase text-slate-400">
                        Requirement &amp; Config
                      </p>
                      <p className="mt-0.5 font-semibold text-slate-800">
                        {[selectedLead.requirement, selectedLead.propertyType, selectedLead.configuration]
                          .filter(Boolean)
                          .join(' · ')}
                      </p>
                    </div>
                  )}
                  {selectedLead.leadPriorityTier && (
                    <div>
                      <p className="text-[10px] font-semibold uppercase text-slate-400">
                        Chatbot Score
                      </p>
                      <p className="mt-0.5 font-semibold text-[#142B45]">
                        {selectedLead.leadPriorityTier} ({selectedLead.leadScore ?? 0}/100)
                        {selectedLead.consentRecorded ? ' · Consent Recorded' : ''}
                      </p>
                    </div>
                  )}
                  {selectedLead.timeline && (
                    <div>
                      <p className="text-[10px] font-semibold uppercase text-slate-400">Timeline</p>
                      <p className="mt-0.5 font-semibold text-slate-800">{selectedLead.timeline}</p>
                    </div>
                  )}
                  {selectedLead.financing && (
                    <div>
                      <p className="text-[10px] font-semibold uppercase text-slate-400">Financing</p>
                      <p className="mt-0.5 font-semibold text-slate-800">{selectedLead.financing}</p>
                    </div>
                  )}
                </div>
              )}

              {selectedLead.message && (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                  <p className="font-semibold text-slate-700">Client Message</p>
                  <p className="mt-1 text-slate-600">{selectedLead.message}</p>
                </div>
              )}

              <div className="space-y-3 rounded-xl border border-slate-200 p-4">
                <div>
                  <label className="mb-1 flex items-center gap-1.5 font-semibold text-slate-700">
                    <CalendarClock className="h-3.5 w-3.5 text-[#C5A46D]" />
                    Follow-up Date &amp; Time
                  </label>
                  <input
                    type="datetime-local"
                    value={followUpInput}
                    onChange={(e) => setFollowUpInput(e.target.value)}
                    className="h-9 w-full rounded-lg border border-slate-300 px-2.5 text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Internal Notes</label>
                  <textarea
                    rows={2}
                    value={notesInput}
                    onChange={(e) => setNotesInput(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 p-2.5 text-xs"
                  />
                </div>
                <button
                  type="button"
                  onClick={() =>
                    void handleUpdateLead(selectedLead.id, {
                      followUpDate: followUpInput ? new Date(followUpInput).toISOString() : null,
                      notes: notesInput.trim() || null,
                    })
                  }
                  className="rounded-lg bg-[#142B45] px-4 py-2 text-xs font-semibold text-white"
                >
                  Save Follow-up &amp; Notes
                </button>
              </div>

              <form onSubmit={(e) => void handleAddActivity(e)} className="flex gap-2">
                <input
                  type="text"
                  value={activityNote}
                  onChange={(e) => setActivityNote(e.target.value)}
                  placeholder="Log call outcome or site visit update..."
                  className="h-9 flex-1 rounded-lg border border-slate-300 px-3 text-xs"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 rounded-lg bg-[#142B45] px-3 text-xs font-semibold text-white"
                >
                  <Send className="h-3.5 w-3.5" />
                  Log
                </button>
              </form>

              <div>
                <h3 className="mb-3 font-bold uppercase tracking-wider text-slate-500">
                  Activity History
                </h3>
                <div className="space-y-3 border-l-2 border-slate-200 pl-4">
                  {(selectedLead.activities ?? []).map((act) => (
                    <div key={act.id} className="relative">
                      <span className="absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full bg-[#C5A46D]" />
                      <p className="font-semibold text-slate-800">{act.action}</p>
                      {act.note && <p className="mt-0.5 text-slate-600">{act.note}</p>}
                      <p className="mt-0.5 text-[10px] text-slate-400">
                        {act.actorName || 'System'} • {new Date(act.createdAt).toLocaleString()}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
