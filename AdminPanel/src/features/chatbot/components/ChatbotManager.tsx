'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  BarChart3,
  Bot,
  CheckCircle2,
  Eye,
  Flame,
  GitBranch,
  MapPin,
  MessageSquare,
  Plus,
  RefreshCw,
  Save,
  Sliders,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { apiRequest } from '@/shared/lib/apiClient';
import { cn } from '@/shared/lib/cn';

interface ScoringRulesConfig {
  timelineImmediately: number;
  timeline15Days: number;
  timeline1Month: number;
  budgetMatchesInventory: number;
  siteVisitReady: number;
  validPhoneAndConsent: number;
  locationAndConfigSpecified: number;
  hotThreshold: number;
  warmThreshold: number;
}

interface BudgetOption {
  label: string;
  value: string;
  min: number | null;
  max: number | null;
}

interface ChatbotConfig {
  isEnabled: boolean;
  botName: string;
  welcomeMessage: string;
  privacyNotice: string;
  whatsappEnabled: boolean;
  autoAssignAgent: boolean;
  defaultAgentId: number | null;
  scoringRules: ScoringRulesConfig;
  budgetRanges: {
    buy_residential: BudgetOption[];
    rent_residential: BudgetOption[];
    buy_commercial: BudgetOption[];
    rent_commercial: BudgetOption[];
  };
  locations: {
    cities: string[];
    subLocalities: Record<string, string[]>;
  };
  timeSlots: string[];
}

interface ChatbotOption {
  id: number;
  questionId: number;
  label: string;
  value: string;
  description: string | null;
  displayOrder: number;
  isActive: boolean;
}

interface ChatbotQuestion {
  id: number;
  questionKey: string;
  promptText: string;
  stepOrder: number;
  inputType: string;
  isRequired: boolean;
  isActive: boolean;
  appliesTo: string;
  options: ChatbotOption[];
}

interface ChatbotRule {
  id: number;
  questionKey: string;
  conditionField: string;
  conditionOperator: 'equals' | 'in' | 'not_equals' | 'always';
  conditionValue: string;
  nextQuestionKey: string;
  priority: number;
  isActive: boolean;
}

interface ConversationSummary {
  id: number;
  sessionUuid: string;
  currentStep: string;
  status: string;
  answers: Record<string, unknown>;
  leadId: number | null;
  leadName: string | null;
  leadPhone: string | null;
  leadScore: number | null;
  leadPriorityTier: 'Hot' | 'Warm' | 'Cold' | null;
  assignedAgentId: number | null;
  assignedAgentName: string | null;
  createdAt: string;
  updatedAt: string;
}

interface AdminOverviewResponse {
  config: ChatbotConfig;
  questions: ChatbotQuestion[];
  rules: ChatbotRule[];
  metrics: {
    totalSessions: number;
    completedSessions: number;
    totalChatbotLeads: number;
    conversionRate: number;
    hotLeads: number;
    warmLeads: number;
    coldLeads: number;
    siteVisitsRequested: number;
  };
  conversations: ConversationSummary[];
}

interface TranscriptAnswer {
  id: number;
  questionKey: string;
  questionText: string;
  answerText: string;
  createdAt: string;
}

type BudgetBucket = keyof ChatbotConfig['budgetRanges'];

const TIER_STYLES: Record<string, string> = {
  Hot: 'bg-rose-100 text-rose-700',
  Warm: 'bg-amber-100 text-amber-800',
  Cold: 'bg-sky-100 text-sky-700',
};

export function ChatbotManager() {
  const [tab, setTab] = useState<
    'analytics' | 'settings' | 'questions' | 'rules' | 'budgets' | 'scoring'
  >('analytics');
  const [overview, setOverview] = useState<AdminOverviewResponse | null>(null);
  const [config, setConfig] = useState<ChatbotConfig | null>(null);
  const [agents, setAgents] = useState<{ id: number; name: string }[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // New question form
  const [qKey, setQKey] = useState('');
  const [qPrompt, setQPrompt] = useState('');
  const [qStep, setQStep] = useState('10');
  const [qApplies, setQApplies] = useState('all');

  // Add option inline state
  const [optionInputs, setOptionInputs] = useState<Record<number, string>>({});

  // New rule form
  const [rQKey, setRQKey] = useState('requirement');
  const [rField, setRField] = useState('requirement');
  const [rOp, setROp] = useState<'equals' | 'in' | 'not_equals' | 'always'>('equals');
  const [rVal, setRVal] = useState('');
  const [rNext, setRNext] = useState('');

  // Budget & Location editor state
  const [activeBucket, setActiveBucket] = useState<BudgetBucket>('buy_residential');
  const [newBudgetLabel, setNewBudgetLabel] = useState('');
  const [newBudgetMin, setNewBudgetMin] = useState('');
  const [newBudgetMax, setNewBudgetMax] = useState('');
  const [selectedCityEdit, setSelectedCityEdit] = useState('Navi Mumbai');
  const [newLocalityName, setNewLocalityName] = useState('');
  const [newTimeSlot, setNewTimeSlot] = useState('');

  // Conversation transcript modal
  const [activeConv, setActiveConv] = useState<ConversationSummary | null>(null);
  const [transcript, setTranscript] = useState<TranscriptAnswer[]>([]);

  const loadAll = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [ov, ag] = await Promise.all([
        apiRequest<AdminOverviewResponse>('/chatbot/admin/overview', {
          method: 'GET',
          cache: 'no-store',
        }),
        apiRequest<{ id: number; name: string }[]>('/agents').catch(() => []),
      ]);
      setOverview(ov);
      setConfig(ov.config);
      setAgents(ag);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load chatbot management data');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const notify = (msg: string) => {
    setFeedback(msg);
    window.setTimeout(() => setFeedback((prev) => (prev === msg ? null : prev)), 3500);
  };

  const handleSaveConfig = async (nextConfig?: ChatbotConfig) => {
    const target = nextConfig ?? config;
    if (!target) return;
    setIsSaving(true);
    setError(null);
    try {
      const saved = await apiRequest<ChatbotConfig>('/chatbot/admin/config', {
        method: 'PUT',
        body: target,
      });
      setConfig(saved);
      notify('Chatbot configuration saved.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save configuration');
    } finally {
      setIsSaving(false);
    }
  };

  const handleCreateQuestion = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await apiRequest('/chatbot/admin/questions', {
        method: 'POST',
        body: {
          questionKey: qKey.trim().toLowerCase().replace(/[^a-z0-9_]+/g, '_'),
          promptText: qPrompt.trim(),
          stepOrder: Number(qStep) || 10,
          inputType: 'single_choice',
          isRequired: true,
          isActive: true,
          appliesTo: qApplies,
        },
      });
      setQKey('');
      setQPrompt('');
      notify('Question added.');
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to add question');
    }
  };

  const handleCreateOption = async (questionId: number) => {
    const label = (optionInputs[questionId] ?? '').trim();
    if (!label) return;
    try {
      await apiRequest(`/chatbot/admin/questions/${questionId}/options`, {
        method: 'POST',
        body: { label, value: label, displayOrder: 10, isActive: true },
      });
      setOptionInputs((prev) => ({ ...prev, [questionId]: '' }));
      notify('Answer option added.');
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to add option');
    }
  };

  const handleCreateRule = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await apiRequest('/chatbot/admin/rules', {
        method: 'POST',
        body: {
          questionKey: rQKey.trim(),
          conditionField: rField.trim(),
          conditionOperator: rOp,
          conditionValue: rVal.trim(),
          nextQuestionKey: rNext.trim(),
          priority: 10,
          isActive: true,
        },
      });
      setRVal('');
      setRNext('');
      notify('Conditional branching rule added.');
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to add rule');
    }
  };

  const openTranscript = async (conv: ConversationSummary) => {
    setActiveConv(conv);
    setTranscript([]);
    try {
      const list = await apiRequest<TranscriptAnswer[]>(
        `/chatbot/admin/conversations/${conv.id}`,
        { method: 'GET', cache: 'no-store' },
      );
      setTranscript(list);
    } catch {
      setTranscript([]);
    }
  };

  const handleAssignLead = async (leadId: number, agentId: number | null) => {
    try {
      await apiRequest(`/leads/${leadId}`, {
        method: 'PATCH',
        body: { assignedAgentId: agentId },
      });
      notify('Sales executive assignment updated.');
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to assign lead');
    }
  };

  const metrics = overview?.metrics;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#142B45] text-[#C5A46D]">
            <Bot className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
              Property Assistant Chatbot
            </h1>
            <p className="text-xs text-slate-500 sm:text-sm">
              Manage bot settings, DB-driven questions, conditional branching, budgets, scoring rules &amp; transcripts.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {config && (
            <button
              type="button"
              onClick={() => {
                const toggled = { ...config, isEnabled: !config.isEnabled };
                setConfig(toggled);
                void handleSaveConfig(toggled);
              }}
              className={cn(
                'rounded-xl px-3.5 py-2 text-xs font-semibold transition',
                config.isEnabled
                  ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                  : 'bg-slate-200 text-slate-700 hover:bg-slate-300',
              )}
            >
              {config.isEnabled ? 'Chatbot Active' : 'Chatbot Disabled'}
            </button>
          )}
          <button
            type="button"
            onClick={() => void loadAll()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700"
          >
            <RefreshCw className={cn('h-3.5 w-3.5', isLoading && 'animate-spin')} />
            Refresh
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

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {[
          { id: 'analytics', label: 'Analytics & Conversations', icon: BarChart3 },
          { id: 'settings', label: 'Bot Settings & Welcome', icon: Sliders },
          { id: 'questions', label: `Questions & Options (${overview?.questions.length ?? 0})`, icon: MessageSquare },
          { id: 'rules', label: `Conditional Rules (${overview?.rules.length ?? 0})`, icon: GitBranch },
          { id: 'budgets', label: 'Budgets & Locations', icon: MapPin },
          { id: 'scoring', label: 'Lead Scoring Rules', icon: Flame },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id as typeof tab)}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition',
                tab === item.id
                  ? 'bg-[#142B45] text-white'
                  : 'bg-white text-slate-600 hover:bg-slate-100',
              )}
            >
              <Icon className="h-3.5 w-3.5" />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: Analytics & Conversations */}
      {tab === 'analytics' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
            {[
              { label: 'Total Chat Sessions', value: metrics?.totalSessions ?? 0 },
              { label: 'Qualified Leads', value: metrics?.totalChatbotLeads ?? 0 },
              { label: 'Conversion Rate', value: `${metrics?.conversionRate ?? 0}%` },
              { label: 'Site Visits Booked', value: metrics?.siteVisitsRequested ?? 0 },
              { label: 'Hot Leads (70–100)', value: metrics?.hotLeads ?? 0 },
              { label: 'Warm Leads (40–69)', value: metrics?.warmLeads ?? 0 },
              { label: 'Cold Leads (0–39)', value: metrics?.coldLeads ?? 0 },
              { label: 'Completed Flows', value: metrics?.completedSessions ?? 0 },
            ].map((card) => (
              <div key={card.label} className="rounded-2xl border border-slate-200 bg-white p-4">
                <p className="text-xs font-medium text-slate-500">{card.label}</p>
                <p className="mt-1.5 text-2xl font-bold text-slate-900">
                  {isLoading ? '—' : card.value}
                </p>
              </div>
            ))}
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
            <table className="w-full min-w-[820px] text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3">Visitor / Lead</th>
                  <th className="px-4 py-3">Requirement</th>
                  <th className="px-4 py-3">Score &amp; Priority</th>
                  <th className="px-4 py-3">Sales Executive</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Transcript</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(overview?.conversations ?? []).length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center text-slate-500">
                      No chatbot conversations recorded yet.
                    </td>
                  </tr>
                ) : (
                  overview?.conversations.map((conv) => (
                    <tr key={conv.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900">
                          {conv.leadName || `Session #${conv.id}`}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {conv.leadPhone || conv.sessionUuid.slice(0, 12)}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        <span className="capitalize">
                          {String(conv.answers.requirement || 'Exploring')}
                        </span>
                        {conv.answers.propertyType ? ` · ${String(conv.answers.propertyType)}` : ''}
                        {conv.answers.budgetLabel ? (
                          <p className="text-[11px] text-slate-400">
                            {String(conv.answers.budgetLabel)}
                          </p>
                        ) : null}
                      </td>
                      <td className="px-4 py-3">
                        {conv.leadPriorityTier ? (
                          <span
                            className={cn(
                              'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold',
                              TIER_STYLES[conv.leadPriorityTier],
                            )}
                          >
                            {conv.leadPriorityTier} · {conv.leadScore ?? 0}/100
                          </span>
                        ) : (
                          <span className="text-slate-400">In progress</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        {conv.leadId ? (
                          <select
                            value={conv.assignedAgentId ?? ''}
                            onChange={(e) =>
                              void handleAssignLead(
                                conv.leadId!,
                                e.target.value ? Number(e.target.value) : null,
                              )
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
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase text-slate-600">
                          {conv.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => void openTranscript(conv)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                        >
                          <Eye className="h-3.5 w-3.5" /> History
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: Bot Settings & Welcome */}
      {tab === 'settings' && config && (
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 text-xs">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-semibold text-slate-700">Bot Display Name</label>
              <input
                value={config.botName}
                onChange={(e) => setConfig({ ...config, botName: e.target.value })}
                className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold text-slate-700">
                Default Lead Assignment Executive
              </label>
              <select
                value={config.defaultAgentId ?? ''}
                onChange={(e) =>
                  setConfig({
                    ...config,
                    defaultAgentId: e.target.value ? Number(e.target.value) : null,
                  })
                }
                className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm"
              >
                <option value="">Auto Round-Robin (Least-Loaded Active Agent)</option>
                {agents.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block font-semibold text-slate-700">
              Welcome Message (use (Company Name) placeholder for dynamic branding)
            </label>
            <textarea
              rows={4}
              value={config.welcomeMessage}
              onChange={(e) => setConfig({ ...config, welcomeMessage: e.target.value })}
              className="w-full rounded-xl border border-slate-300 p-3 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block font-semibold text-slate-700">
              Lead Capture Privacy &amp; Consent Notice
            </label>
            <textarea
              rows={2}
              value={config.privacyNotice}
              onChange={(e) => setConfig({ ...config, privacyNotice: e.target.value })}
              className="w-full rounded-xl border border-slate-300 p-3 text-sm"
            />
          </div>

          <div className="flex flex-wrap gap-6 rounded-xl bg-slate-50 px-4 py-3">
            <label className="flex items-center gap-2 font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={config.isEnabled}
                onChange={(e) => setConfig({ ...config, isEnabled: e.target.checked })}
              />
              Enable Chatbot on Public Website
            </label>
            <label className="flex items-center gap-2 font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={config.whatsappEnabled}
                onChange={(e) => setConfig({ ...config, whatsappEnabled: e.target.checked })}
              />
              Enable WhatsApp Details Handoff
            </label>
            <label className="flex items-center gap-2 font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={config.autoAssignAgent}
                onChange={(e) => setConfig({ ...config, autoAssignAgent: e.target.checked })}
              />
              Auto-Assign Leads to Sales Executive
            </label>
          </div>

          <div>
            <label className="mb-2 block font-semibold text-slate-700">
              Available Site Visit Time Slots
            </label>
            <div className="flex flex-wrap gap-2">
              {config.timeSlots.map((slot) => (
                <span
                  key={slot}
                  className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 font-medium text-slate-700"
                >
                  {slot}
                  <button
                    type="button"
                    onClick={() =>
                      setConfig({
                        ...config,
                        timeSlots: config.timeSlots.filter((s) => s !== slot),
                      })
                    }
                    className="text-rose-600"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
            <div className="mt-2 flex max-w-sm gap-2">
              <input
                value={newTimeSlot}
                onChange={(e) => setNewTimeSlot(e.target.value)}
                placeholder="e.g. 6 PM – 7 PM"
                className="h-9 flex-1 rounded-xl border border-slate-300 px-3 text-xs"
              />
              <button
                type="button"
                onClick={() => {
                  const clean = newTimeSlot.trim();
                  if (clean && !config.timeSlots.includes(clean)) {
                    setConfig({ ...config, timeSlots: [...config.timeSlots, clean] });
                  }
                  setNewTimeSlot('');
                }}
                className="rounded-xl border border-slate-300 px-3 text-xs font-semibold"
              >
                Add Slot
              </button>
            </div>
          </div>

          <button
            type="button"
            disabled={isSaving}
            onClick={() => void handleSaveConfig()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#142B45] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#0D1D30] disabled:opacity-50"
          >
            <Save className="h-4 w-4 text-[#C5A46D]" />
            {isSaving ? 'Saving...' : 'Save Bot Settings'}
          </button>
        </div>
      )}

      {/* TAB 3: DB-Driven Questions & Options */}
      {tab === 'questions' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <form
            onSubmit={(e) => void handleCreateQuestion(e)}
            className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 text-xs lg:col-span-4"
          >
            <h2 className="text-sm font-bold text-slate-900">Add New Question</h2>
            <input
              required
              value={qKey}
              onChange={(e) => setQKey(e.target.value)}
              placeholder="question_key (e.g. parking_type)"
              className="h-9 w-full rounded-xl border border-slate-300 px-3 font-mono"
            />
            <textarea
              required
              rows={2}
              value={qPrompt}
              onChange={(e) => setQPrompt(e.target.value)}
              placeholder="Question prompt displayed by the bot..."
              className="w-full rounded-xl border border-slate-300 p-3"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                value={qStep}
                onChange={(e) => setQStep(e.target.value)}
                placeholder="Step order"
                className="h-9 rounded-xl border border-slate-300 px-3"
              />
              <select
                value={qApplies}
                onChange={(e) => setQApplies(e.target.value)}
                className="h-9 rounded-xl border border-slate-300 px-2.5"
              >
                <option value="all">All Flows</option>
                <option value="buy">Buy</option>
                <option value="rent">Rent</option>
                <option value="commercial">Commercial</option>
                <option value="residential">Residential</option>
              </select>
            </div>
            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#142B45] px-4 py-2.5 font-semibold text-white"
            >
              <Plus className="h-4 w-4 text-[#C5A46D]" /> Add Question
            </button>
          </form>

          <div className="space-y-3 lg:col-span-8">
            {(overview?.questions ?? []).map((q) => (
              <div key={q.id} className="rounded-2xl border border-slate-200 bg-white p-4 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[10px] font-semibold text-slate-700">
                      Step {q.stepOrder} · {q.questionKey}
                    </span>
                    <span className="ml-2 rounded bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-blue-700">
                      {q.appliesTo}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={async () => {
                        await apiRequest(`/chatbot/admin/questions/${q.id}`, {
                          method: 'PUT',
                          body: { isActive: !q.isActive },
                        });
                        await loadAll();
                      }}
                      className={cn(
                        'rounded-full px-2.5 py-0.5 text-[10px] font-semibold',
                        q.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600',
                      )}
                    >
                      {q.isActive ? 'Active' : 'Disabled'}
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await apiRequest(`/chatbot/admin/questions/${q.id}`, { method: 'DELETE' });
                        notify('Question deleted.');
                        await loadAll();
                      }}
                      className="rounded-lg border border-rose-200 p-1 text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                <p className="mt-2 font-semibold text-slate-900">{q.promptText}</p>
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {q.options.map((opt) => (
                    <span
                      key={opt.id}
                      className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px]"
                    >
                      {opt.label}
                      <button
                        type="button"
                        onClick={async () => {
                          await apiRequest(`/chatbot/admin/options/${opt.id}`, { method: 'DELETE' });
                          await loadAll();
                        }}
                        className="text-rose-500 hover:text-rose-700"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
                <div className="mt-3 flex gap-2">
                  <input
                    value={optionInputs[q.id] ?? ''}
                    onChange={(e) =>
                      setOptionInputs((prev) => ({ ...prev, [q.id]: e.target.value }))
                    }
                    placeholder="Add new answer option..."
                    className="h-8 flex-1 rounded-lg border border-slate-200 px-2.5 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => void handleCreateOption(q.id)}
                    className="rounded-lg bg-slate-100 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-200"
                  >
                    + Option
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: Conditional Branching Rules */}
      {tab === 'rules' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <form
            onSubmit={(e) => void handleCreateRule(e)}
            className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 text-xs lg:col-span-4"
          >
            <h2 className="text-sm font-bold text-slate-900">Add Branching Rule</h2>
            <input
              required
              value={rQKey}
              onChange={(e) => setRQKey(e.target.value)}
              placeholder="Current Question Key"
              className="h-9 w-full rounded-xl border border-slate-300 px-3 font-mono"
            />
            <input
              required
              value={rField}
              onChange={(e) => setRField(e.target.value)}
              placeholder="Answer Field (e.g. requirement, financing)"
              className="h-9 w-full rounded-xl border border-slate-300 px-3 font-mono"
            />
            <select
              value={rOp}
              onChange={(e) => setROp(e.target.value as typeof rOp)}
              className="h-9 w-full rounded-xl border border-slate-300 px-3"
            >
              <option value="equals">equals</option>
              <option value="in">in (comma separated)</option>
              <option value="not_equals">not_equals</option>
              <option value="always">always</option>
            </select>
            <input
              value={rVal}
              onChange={(e) => setRVal(e.target.value)}
              placeholder="Condition Value"
              className="h-9 w-full rounded-xl border border-slate-300 px-3"
            />
            <input
              required
              value={rNext}
              onChange={(e) => setRNext(e.target.value)}
              placeholder="Next Question Key"
              className="h-9 w-full rounded-xl border border-slate-300 px-3 font-mono"
            />
            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#142B45] px-4 py-2.5 font-semibold text-white"
            >
              <Plus className="h-4 w-4 text-[#C5A46D]" /> Save Rule
            </button>
          </form>

          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs lg:col-span-8">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3">When At</th>
                  <th className="px-4 py-3">Condition</th>
                  <th className="px-4 py-3">Go To Next</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(overview?.rules ?? []).map((rule) => (
                  <tr key={rule.id}>
                    <td className="px-4 py-3 font-mono font-semibold text-slate-800">
                      {rule.questionKey}
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      <code>{rule.conditionField}</code> {rule.conditionOperator}{' '}
                      <strong>{rule.conditionValue || '(any)'}</strong>
                    </td>
                    <td className="px-4 py-3 font-mono text-[#142B45]">{rule.nextQuestionKey}</td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={async () => {
                          await apiRequest(`/chatbot/admin/rules/${rule.id}`, { method: 'DELETE' });
                          notify('Rule deleted.');
                          await loadAll();
                        }}
                        className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 5: Configurable Budget Ranges & Locations */}
      {tab === 'budgets' && config && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 text-xs">
            <h2 className="text-sm font-bold text-slate-900">Configurable Budget Ranges</h2>
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'buy_residential', label: 'Buy Residential' },
                  { id: 'rent_residential', label: 'Rent Residential' },
                  { id: 'buy_commercial', label: 'Buy Commercial' },
                  { id: 'rent_commercial', label: 'Rent Commercial' },
                ] as const
              ).map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setActiveBucket(b.id)}
                  className={cn(
                    'rounded-lg px-2.5 py-1.5 font-semibold',
                    activeBucket === b.id
                      ? 'bg-[#142B45] text-white'
                      : 'bg-slate-100 text-slate-600',
                  )}
                >
                  {b.label}
                </button>
              ))}
            </div>
            <div className="space-y-2">
              {config.budgetRanges[activeBucket].map((opt, idx) => (
                <div
                  key={`${opt.value}-${idx}`}
                  className="flex items-center justify-between rounded-xl border border-slate-200 px-3 py-2"
                >
                  <div>
                    <p className="font-semibold text-slate-800">{opt.label}</p>
                    <p className="text-[10px] text-slate-400">
                      Min: {opt.min ?? 'None'} · Max: {opt.max ?? 'None'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setConfig({
                        ...config,
                        budgetRanges: {
                          ...config.budgetRanges,
                          [activeBucket]: config.budgetRanges[activeBucket].filter(
                            (_, i) => i !== idx,
                          ),
                        },
                      })
                    }
                    className="text-rose-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
            <div className="grid grid-cols-3 gap-2">
              <input
                value={newBudgetLabel}
                onChange={(e) => setNewBudgetLabel(e.target.value)}
                placeholder="Label (₹2–5 Cr)"
                className="h-9 rounded-lg border border-slate-300 px-2.5"
              />
              <input
                type="number"
                value={newBudgetMin}
                onChange={(e) => setNewBudgetMin(e.target.value)}
                placeholder="Min INR"
                className="h-9 rounded-lg border border-slate-300 px-2.5"
              />
              <input
                type="number"
                value={newBudgetMax}
                onChange={(e) => setNewBudgetMax(e.target.value)}
                placeholder="Max INR"
                className="h-9 rounded-lg border border-slate-300 px-2.5"
              />
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  if (!newBudgetLabel.trim()) return;
                  const minVal = newBudgetMin ? Number(newBudgetMin) : null;
                  const maxVal = newBudgetMax ? Number(newBudgetMax) : null;
                  setConfig({
                    ...config,
                    budgetRanges: {
                      ...config.budgetRanges,
                      [activeBucket]: [
                        ...config.budgetRanges[activeBucket],
                        {
                          label: newBudgetLabel.trim(),
                          value: `${minVal ?? 0}-${maxVal ?? 'plus'}`,
                          min: minVal,
                          max: maxVal,
                        },
                      ],
                    },
                  });
                  setNewBudgetLabel('');
                  setNewBudgetMin('');
                  setNewBudgetMax('');
                }}
                className="rounded-xl border border-slate-300 px-3 py-2 font-semibold"
              >
                + Add Range
              </button>
              <button
                type="button"
                disabled={isSaving}
                onClick={() => void handleSaveConfig()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#142B45] px-4 py-2 font-semibold text-white"
              >
                <Save className="h-3.5 w-3.5 text-[#C5A46D]" /> Save Budgets
              </button>
            </div>
          </div>

          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 text-xs">
            <h2 className="text-sm font-bold text-slate-900">Chatbot Locations &amp; Localities</h2>
            <div className="flex flex-wrap gap-1.5">
              {Object.keys(config.locations.subLocalities).map((city) => (
                <button
                  key={city}
                  type="button"
                  onClick={() => setSelectedCityEdit(city)}
                  className={cn(
                    'rounded-lg px-2.5 py-1.5 font-semibold',
                    selectedCityEdit === city
                      ? 'bg-[#142B45] text-white'
                      : 'bg-slate-100 text-slate-600',
                  )}
                >
                  {city}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(config.locations.subLocalities[selectedCityEdit] ?? []).map((loc) => (
                <span
                  key={loc}
                  className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 font-medium text-slate-700"
                >
                  {loc}
                  <button
                    type="button"
                    onClick={() =>
                      setConfig({
                        ...config,
                        locations: {
                          ...config.locations,
                          subLocalities: {
                            ...config.locations.subLocalities,
                            [selectedCityEdit]: (
                              config.locations.subLocalities[selectedCityEdit] ?? []
                            ).filter((l) => l !== loc),
                          },
                        },
                      })
                    }
                    className="text-rose-600"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                value={newLocalityName}
                onChange={(e) => setNewLocalityName(e.target.value)}
                placeholder={`Add locality in ${selectedCityEdit}...`}
                className="h-9 flex-1 rounded-lg border border-slate-300 px-3"
              />
              <button
                type="button"
                onClick={() => {
                  const clean = newLocalityName.trim();
                  const existing = config.locations.subLocalities[selectedCityEdit] ?? [];
                  if (clean && !existing.includes(clean)) {
                    setConfig({
                      ...config,
                      locations: {
                        ...config.locations,
                        subLocalities: {
                          ...config.locations.subLocalities,
                          [selectedCityEdit]: [...existing, clean],
                        },
                      },
                    });
                  }
                  setNewLocalityName('');
                }}
                className="rounded-xl border border-slate-300 px-3 font-semibold"
              >
                + Add
              </button>
              <button
                type="button"
                disabled={isSaving}
                onClick={() => void handleSaveConfig()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#142B45] px-4 font-semibold text-white"
              >
                <Save className="h-3.5 w-3.5 text-[#C5A46D]" /> Save
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 6: Lead Scoring Rules */}
      {tab === 'scoring' && config && (
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 text-xs">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#C5A46D]" />
            <h2 className="text-sm font-bold text-slate-900">
              Configurable Lead Qualification Scoring (Normalized to 100)
            </h2>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            {(
              [
                ['timelineImmediately', 'Timeline: Immediately (pts)'],
                ['timeline15Days', 'Timeline: Within 15 Days (pts)'],
                ['timeline1Month', 'Timeline: Within 1 Month (pts)'],
                ['budgetMatchesInventory', 'Budget Matches Active Inventory (pts)'],
                ['siteVisitReady', 'Site Visit Ready / Requested (pts)'],
                ['validPhoneAndConsent', 'Valid Phone & Consent (pts)'],
                ['locationAndConfigSpecified', 'Location & Config Specified (pts)'],
                ['hotThreshold', 'Hot Lead Threshold (0–100)'],
                ['warmThreshold', 'Warm Lead Threshold (0–100)'],
              ] as const
            ).map(([key, label]) => (
              <div key={key}>
                <label className="mb-1 block font-semibold text-slate-700">{label}</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={config.scoringRules[key]}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      scoringRules: {
                        ...config.scoringRules,
                        [key]: Number(e.target.value) || 0,
                      },
                    })
                  }
                  className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm"
                />
              </div>
            ))}
          </div>

          <button
            type="button"
            disabled={isSaving}
            onClick={() => void handleSaveConfig()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#142B45] px-5 py-2.5 text-xs font-semibold text-white"
          >
            <Save className="h-4 w-4 text-[#C5A46D]" />
            {isSaving ? 'Saving...' : 'Save Scoring Rules'}
          </button>
        </div>
      )}

      {/* Transcript Modal */}
      {activeConv && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <button
            type="button"
            aria-label="Close transcript"
            onClick={() => setActiveConv(null)}
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
          />
          <div className="relative z-10 flex max-h-[85vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Conversation History — {activeConv.leadName || `Session #${activeConv.id}`}
                </h3>
                <p className="text-[11px] text-slate-500">
                  Session ID: {activeConv.sessionUuid}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveConv(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 space-y-3 overflow-y-auto p-5 text-xs">
              {transcript.length === 0 ? (
                <p className="text-slate-500">No individual Q&amp;A rows recorded for this session.</p>
              ) : (
                transcript.map((item) => (
                  <div key={item.id} className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                    <p className="text-[10px] font-semibold uppercase text-slate-400">
                      {item.questionKey}
                    </p>
                    <p className="font-semibold text-slate-700">{item.questionText}</p>
                    <p className="mt-1 text-[#142B45]">Answer: {item.answerText}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
