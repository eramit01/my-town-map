'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
  UserSquare2,
  X,
} from 'lucide-react';
import { apiRequest } from '@/shared/lib/apiClient';
import { cn } from '@/shared/lib/cn';

interface AdminAgent {
  id: number;
  userId: number | null;
  slug: string;
  name: string;
  title: string;
  bio: string | null;
  licenseNumber: string | null;
  experienceYears: number;
  languages: string[];
  specialties: string[];
  phone: string;
  whatsapp: string;
  email: string;
  photoUrl: string | null;
  isFeatured: boolean;
  isActive: boolean;
  propertiesCount: number;
  leadsCount: number;
  convertedCount: number;
}

export function AgentsManager() {
  const [agents, setAgents] = useState<AdminAgent[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AdminAgent | null>(null);
  const [name, setName] = useState('');
  const [title, setTitle] = useState('Real Estate Advisor');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [licenseNumber, setLicenseNumber] = useState('');
  const [experienceYears, setExperienceYears] = useState('5');
  const [languages, setLanguages] = useState('English, Hindi');
  const [specialties, setSpecialties] = useState('Luxury Residences, Commercial');
  const [bio, setBio] = useState('');
  const [isFeatured, setIsFeatured] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const loadAgents = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const list = await apiRequest<AdminAgent[]>('/agents/admin', {
        method: 'GET',
        cache: 'no-store',
      });
      setAgents(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load agents');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAgents();
  }, [loadAgents]);

  const notify = (msg: string) => {
    setFeedback(msg);
    window.setTimeout(() => setFeedback((prev) => (prev === msg ? null : prev)), 3500);
  };

  const openModal = (agent: AdminAgent | null) => {
    setEditing(agent);
    if (agent) {
      setName(agent.name);
      setTitle(agent.title);
      setEmail(agent.email);
      setPhone(agent.phone);
      setWhatsapp(agent.whatsapp);
      setLicenseNumber(agent.licenseNumber ?? '');
      setExperienceYears(String(agent.experienceYears));
      setLanguages(agent.languages.join(', '));
      setSpecialties(agent.specialties.join(', '));
      setBio(agent.bio ?? '');
      setIsFeatured(agent.isFeatured);
    } else {
      setName('');
      setTitle('Senior Property Advisor');
      setEmail('');
      setPhone('');
      setWhatsapp('');
      setLicenseNumber('');
      setExperienceYears('5');
      setLanguages('English, Hindi');
      setSpecialties('Residential, Luxury');
      setBio('');
      setIsFeatured(true);
    }
    setModalOpen(true);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setError(null);
    const body = {
      name: name.trim(),
      title: title.trim(),
      email: email.trim(),
      phone: phone.trim(),
      whatsapp: whatsapp.trim() || phone.trim(),
      licenseNumber: licenseNumber.trim() || null,
      experienceYears: Number(experienceYears) || 0,
      languages: languages
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      specialties: specialties
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      bio: bio.trim() || null,
      isFeatured,
      isActive: editing ? editing.isActive : true,
    };

    try {
      if (editing) {
        await apiRequest(`/agents/${editing.id}`, { method: 'PUT', body });
        notify('Agent profile updated.');
      } else {
        await apiRequest('/agents', { method: 'POST', body });
        notify('Agent added successfully.');
      }
      setModalOpen(false);
      await loadAgents();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save agent');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#142B45]/10 text-[#142B45]">
            <UserSquare2 className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
              Agents &amp; Performance ({agents.length})
            </h1>
            <p className="text-xs text-slate-500 sm:text-sm">
              Manage advisor profiles, RERA credentials, assigned listings, and lead conversion
              reports.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void loadAgents()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className={cn('h-3.5 w-3.5', isLoading && 'animate-spin')} />
            Refresh
          </button>
          <button
            type="button"
            onClick={() => openModal(null)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#142B45] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0D1D30]"
          >
            <Plus className="h-4 w-4 text-[#C5A46D]" />
            Add Agent
          </button>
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

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
        <table className="w-full min-w-[780px] text-left text-xs">
          <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-4 py-3">Advisor</th>
              <th className="px-4 py-3">Contact</th>
              <th className="px-4 py-3">Active Listings</th>
              <th className="px-4 py-3">Leads / Converted</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {isLoading ? (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-slate-400">
                  Loading agents...
                </td>
              </tr>
            ) : agents.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-slate-500">
                  No agents yet. Add your first advisor above.
                </td>
              </tr>
            ) : (
              agents.map((a) => (
                <tr key={a.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3">
                    <p className="font-semibold text-slate-900">{a.name}</p>
                    <p className="text-[11px] text-slate-500">
                      {a.title} • {a.experienceYears} yrs
                    </p>
                  </td>
                  <td className="px-4 py-3 text-slate-600">
                    <p>{a.phone}</p>
                    <p className="text-[11px] text-slate-400">{a.email}</p>
                  </td>
                  <td className="px-4 py-3 font-semibold text-[#142B45]">{a.propertiesCount}</td>
                  <td className="px-4 py-3">
                    <span className="font-semibold text-slate-800">{a.leadsCount}</span>
                    <span className="mx-1 text-slate-400">/</span>
                    <span className="font-semibold text-emerald-700">{a.convertedCount} won</span>
                  </td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={async () => {
                        await apiRequest(`/agents/${a.id}/toggle`, {
                          method: 'PATCH',
                          body: { isActive: !a.isActive },
                        });
                        await loadAgents();
                      }}
                      className={cn(
                        'rounded-full px-2.5 py-0.5 text-[11px] font-semibold',
                        a.isActive
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-slate-200 text-slate-600',
                      )}
                    >
                      {a.isActive ? 'Active' : 'Inactive'}
                    </button>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => openModal(a)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await apiRequest(`/agents/${a.id}`, { method: 'DELETE' });
                          notify('Agent removed.');
                          await loadAgents();
                        }}
                        className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <button
            type="button"
            aria-label="Close backdrop"
            onClick={() => setModalOpen(false)}
            className="fixed inset-0 bg-slate-950/55 backdrop-blur-xs"
          />
          <div className="relative z-10 max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-base font-bold text-slate-900">
                {editing ? 'Edit Agent Profile' : 'Add Real Estate Agent'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={(e) => void handleSave(e)} className="mt-4 space-y-3.5">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Name *</label>
                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Title *</label>
                  <input
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Email *</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Phone *</label>
                  <input
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    WhatsApp Number *
                  </label>
                  <input
                    required
                    value={whatsapp}
                    onChange={(e) => setWhatsapp(e.target.value)}
                    placeholder="919820012345"
                    className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    RERA / License #
                  </label>
                  <input
                    value={licenseNumber}
                    onChange={(e) => setLicenseNumber(e.target.value)}
                    className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Experience (Years)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={experienceYears}
                    onChange={(e) => setExperienceYears(e.target.value)}
                    className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Languages (comma separated)
                  </label>
                  <input
                    value={languages}
                    onChange={(e) => setLanguages(e.target.value)}
                    className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Specialties (comma separated)
                </label>
                <input
                  value={specialties}
                  onChange={(e) => setSpecialties(e.target.value)}
                  className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Bio</label>
                <textarea
                  rows={3}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 p-3 text-sm"
                />
              </div>
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={isFeatured}
                  onChange={(e) => setIsFeatured(e.target.checked)}
                  className="h-4 w-4 accent-[#142B45]"
                />
                Featured Advisor
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="rounded-xl bg-[#142B45] px-5 py-2 text-xs font-semibold text-white hover:bg-[#0D1D30] disabled:opacity-50"
                >
                  {isSaving ? 'Saving...' : 'Save Agent'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
