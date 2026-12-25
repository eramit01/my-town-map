'use client';

import Image from 'next/image';
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  Compass,
  Headphones,
  Home,
  KeyRound,
  MessageSquare,
  RotateCcw,
  Search,
  Send,
  User,
  X,
} from 'lucide-react';
import { useSiteSettings } from '@/shared/hooks/useSiteSettings';
import { cn } from '@/shared/lib/cn';
import { chatbotApi } from '../api/chatbot.api';
import { DEFAULT_CHATBOT_CONFIG } from '../data/defaultChatbotConfig';
import {
  getBudgetOptionsForFlow,
  resetIncompatibleAnswers,
  resolveNextStep,
  type FlowStepKey,
} from '../lib/flowEngine';
import type {
  BudgetRangeOption,
  ChatbotAnswers,
  ChatbotLeadResult,
  ChatbotPublicConfig,
  ChatTurn,
  CommercialIntent,
  MatchedProperty,
  PrimaryRequirement,
} from '../types/chatbot.types';
import { ChatbotContactForm } from './ChatbotContactForm';
import { ChatbotPostActions } from './ChatbotPostActions';
import { ChatbotPropertyCards } from './ChatbotPropertyCards';

const STORAGE_KEY = 'mtm_chatbot_session_v1';

interface PersistedSession {
  sessionUuid: string;
  currentStep: FlowStepKey;
  stepHistory: FlowStepKey[];
  answers: ChatbotAnswers;
  turns: ChatTurn[];
  leadResult: ChatbotLeadResult | null;
  updatedAt: number;
}

const STEP_PROGRESS: Record<FlowStepKey, number> = {
  requirement: 10,
  property_type_buy: 20,
  property_type_rent: 20,
  property_type_commercial: 18,
  commercial_intent: 25,
  location: 35,
  budget: 45,
  config_residential: 55,
  config_commercial: 55,
  purpose_residential: 64,
  purpose_commercial: 64,
  status_buy: 72,
  move_in_rent: 72,
  timeline: 80,
  financing: 86,
  loan_approval: 90,
  additional_residential: 92,
  additional_commercial: 92,
  property_matching: 95,
  contact_capture: 98,
  post_action: 100,
};

function createSessionUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `mtm-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function makeTurn(sender: 'bot' | 'user', text: string, stepKey?: string): ChatTurn {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    sender,
    text,
    stepKey,
    timestamp: new Date().toISOString(),
  };
}

function formatTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function getRequirementIcon(value: string) {
  if (value === 'buy') return Home;
  if (value === 'rent') return KeyRound;
  return Building2;
}

export function PropertyChatbotWidget() {
  const siteSettings = useSiteSettings();
  const [config, setConfig] = useState<ChatbotPublicConfig>(DEFAULT_CHATBOT_CONFIG);
  const [isOpen, setIsOpen] = useState(false);
  const [showPopup, setShowPopup] = useState(false);
  const [popupDismissed, setPopupDismissed] = useState(false);
  const [hasUnread, setHasUnread] = useState(true);
  const [isBotTyping, setIsBotTyping] = useState(false);

  const [sessionUuid, setSessionUuid] = useState<string>('');
  const [currentStep, setCurrentStep] = useState<FlowStepKey>('requirement');
  const [stepHistory, setStepHistory] = useState<FlowStepKey[]>([]);
  const [answers, setAnswers] = useState<ChatbotAnswers>({});
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [hasResumableSession, setHasResumableSession] = useState(false);

  // Interactive step local state
  const [selectedCity, setSelectedCity] = useState<string>('Navi Mumbai');
  const [selectedLocalities, setSelectedLocalities] = useState<string[]>([]);
  const [locationSearch, setLocationSearch] = useState('');
  const [customLocationInput, setCustomLocationInput] = useState('');
  const [commercialCustomArea, setCommercialCustomArea] = useState('');
  const [commercialUseInput, setCommercialUseInput] = useState('');
  const [selectedExtras, setSelectedExtras] = useState<string[]>([]);
  const [freeTextInput, setFreeTextInput] = useState('');

  // Matching & lead state
  const [matches, setMatches] = useState<MatchedProperty[]>([]);
  const [budgetMatchedInventory, setBudgetMatchedInventory] = useState(false);
  const [isMatching, setIsMatching] = useState(false);
  const [isSubmittingLead, setIsSubmittingLead] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [leadResult, setLeadResult] = useState<ChatbotLeadResult | null>(null);

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const typingTimerRef = useRef<number | null>(null);

  // Load live DB-driven chatbot config from Backend
  useEffect(() => {
    const controller = new AbortController();
    chatbotApi
      .getPublicConfig(controller.signal)
      .then((live) => {
        if (live) {
          setConfig({
            ...DEFAULT_CHATBOT_CONFIG,
            ...live,
            isEnabled: live.isEnabled !== false,
            questions: live.questions?.length ? live.questions : DEFAULT_CHATBOT_CONFIG.questions,
            budgetRanges: live.budgetRanges ?? DEFAULT_CHATBOT_CONFIG.budgetRanges,
            locations: live.locations ?? DEFAULT_CHATBOT_CONFIG.locations,
            timeSlots: live.timeSlots?.length ? live.timeSlots : DEFAULT_CHATBOT_CONFIG.timeSlots,
          });
        }
      })
      .catch(() => {
        // Keep graceful default config if DB/API is offline
      });
    return () => controller.abort();
  }, []);

  // Show proactive greeting pop-up bubble after 600ms
  useEffect(() => {
    if (isOpen || popupDismissed) {
      setShowPopup(false);
      if (isOpen) setHasUnread(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setShowPopup(true);
    }, 600);
    return () => window.clearTimeout(timer);
  }, [isOpen, popupDismissed]);

  // Cleanup typing timer on unmount
  useEffect(() => {
    return () => {
      if (typingTimerRef.current) window.clearTimeout(typingTimerRef.current);
    };
  }, []);

  // Hydrate saved incomplete session from localStorage (or create fresh client UUID)
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const saved = JSON.parse(raw) as PersistedSession;
        const isFresh = Date.now() - saved.updatedAt < 48 * 60 * 60 * 1000;
        if (isFresh && saved.sessionUuid && saved.turns.length > 1) {
          setSessionUuid(saved.sessionUuid);
          setCurrentStep(saved.currentStep);
          setStepHistory(saved.stepHistory ?? []);
          setAnswers(saved.answers ?? {});
          setTurns(saved.turns);
          setLeadResult(saved.leadResult ?? null);
          setSelectedLocalities(saved.answers?.locations ?? []);
          setSelectedExtras(saved.answers?.additionalRequirements ?? []);
          if (!saved.leadResult && saved.currentStep !== 'requirement') {
            setHasResumableSession(true);
          }
          return;
        }
      }
    } catch {
      // ignore storage errors
    }
    setSessionUuid(createSessionUuid());
  }, []);

  // Initialize welcome message when opening fresh
  useEffect(() => {
    if (turns.length === 0) {
      const company = config.companyName || siteSettings.companyName;
      const welcome = config.welcomeMessage.replace(/\\?\(Company Name\\?\)/gi, company);
      setTurns([makeTurn('bot', welcome, 'requirement')]);
    }
  }, [config.companyName, config.welcomeMessage, siteSettings.companyName, turns.length]);

  // Persist session to localStorage
  useEffect(() => {
    if (turns.length === 0 || !sessionUuid) return;
    try {
      const payload: PersistedSession = {
        sessionUuid,
        currentStep,
        stepHistory,
        answers,
        turns: turns.slice(-40),
        leadResult,
        updatedAt: Date.now(),
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore quota errors
    }
  }, [sessionUuid, currentStep, stepHistory, answers, turns, leadResult]);

  // Auto-scroll chat feed
  useEffect(() => {
    if (!isOpen) return;
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: 'smooth',
    });
  }, [turns, currentStep, isOpen, isMatching, matches.length, isBotTyping]);

  const currentQuestion = useMemo(
    () => config.questions.find((q) => q.questionKey === currentStep && q.isActive),
    [config.questions, currentStep],
  );

  const syncSessionToBackend = useCallback(
    (
      nextStep: FlowStepKey,
      nextAnswers: ChatbotAnswers,
      questionKey?: string,
      questionText?: string,
      answerText?: string,
    ) => {
      void chatbotApi
        .upsertSession({
          sessionUuid,
          currentStep: nextStep,
          status: nextStep === 'post_action' ? 'completed' : 'active',
          answers: nextAnswers,
          questionKey,
          questionText,
          answerText,
        })
        .catch(() => undefined);
    },
    [sessionUuid],
  );

  const runInventoryMatching = useCallback(async (finalAnswers: ChatbotAnswers) => {
    setIsMatching(true);
    try {
      const res = await chatbotApi.matchInventory(finalAnswers);
      setMatches(res.matches);
      setBudgetMatchedInventory(res.budgetMatchedInventory);
    } catch {
      setMatches([]);
      setBudgetMatchedInventory(false);
    } finally {
      setIsMatching(false);
    }
  }, []);

  const advanceFlow = useCallback(
    (
      nextAnswers: ChatbotAnswers,
      userAnswerLabel: string,
      explicitNextStep?: FlowStepKey,
    ) => {
      const nextStep =
        explicitNextStep ?? resolveNextStep(currentStep, nextAnswers, config.rules);
      const qPrompt = currentQuestion?.promptText ?? currentStep;
      const nextQuestion = config.questions.find((q) => q.questionKey === nextStep);

      let botReplyText: string | null = null;
      if (nextStep === 'property_matching') {
        botReplyText =
          'Great! Based on your requirements, let me check live verified properties for you right now.';
      } else if (nextStep === 'contact_capture') {
        botReplyText =
          'We have understood your property requirements! Share your contact details below so our senior property advisor can send your curated shortlist and arrange viewings.';
      } else if (nextQuestion) {
        botReplyText = nextQuestion.promptText;
      }

      // Immediately show user's message + realistic typing indicator
      setStepHistory((prev) => [...prev, currentStep]);
      setAnswers(nextAnswers);
      setTurns((prev) => [...prev, makeTurn('user', userAnswerLabel, currentStep)]);
      setHasResumableSession(false);
      setIsBotTyping(true);

      syncSessionToBackend(nextStep, nextAnswers, currentStep, qPrompt, userAnswerLabel);

      if (typingTimerRef.current) window.clearTimeout(typingTimerRef.current);
      typingTimerRef.current = window.setTimeout(() => {
        setIsBotTyping(false);
        setCurrentStep(nextStep);
        if (botReplyText) {
          setTurns((prev) => [...prev, makeTurn('bot', botReplyText!, nextStep)]);
        }
        if (nextStep === 'property_matching') {
          void runInventoryMatching(nextAnswers);
        }
      }, 420);
    },
    [
      config.questions,
      config.rules,
      currentQuestion?.promptText,
      currentStep,
      runInventoryMatching,
      syncSessionToBackend,
    ],
  );

  const dismissPopup = () => {
    setPopupDismissed(true);
    setShowPopup(false);
  };

  const openFromPopupQuickAction = (req: PrimaryRequirement, label: string) => {
    setShowPopup(false);
    setHasUnread(false);
    setIsOpen(true);
    if (currentStep === 'requirement' && !leadResult) {
      const nextAnswers = resetIncompatibleAnswers(answers, req);
      advanceFlow(nextAnswers, label);
    }
  };

  const handleRestart = () => {
    if (typingTimerRef.current) window.clearTimeout(typingTimerRef.current);
    setIsBotTyping(false);
    const freshId = createSessionUuid();
    const company = config.companyName || siteSettings.companyName;
    const welcome = config.welcomeMessage.replace(/\\?\(Company Name\\?\)/gi, company);
    setSessionUuid(freshId);
    setCurrentStep('requirement');
    setStepHistory([]);
    setAnswers({});
    setSelectedLocalities([]);
    setCustomLocationInput('');
    setSelectedExtras([]);
    setMatches([]);
    setBudgetMatchedInventory(false);
    setLeadResult(null);
    setSubmitError(null);
    setHasResumableSession(false);
    setTurns([makeTurn('bot', welcome, 'requirement')]);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  };

  const handleGoBack = () => {
    if (stepHistory.length === 0 || leadResult || isBotTyping) return;
    const prevStep = stepHistory[stepHistory.length - 1];
    if (!prevStep) return;
    setStepHistory((prev) => prev.slice(0, -1));
    setCurrentStep(prevStep);
  };

  const handleHumanHandoff = () => {
    if (leadResult || isBotTyping) return;
    const nextAnswers: ChatbotAnswers = { ...answers, humanHandoff: true };
    advanceFlow(nextAnswers, 'Connect me with a property advisor', 'contact_capture');
  };

  const handleSingleChoice = (value: string, label: string) => {
    if (isBotTyping) return;
    let nextAnswers: ChatbotAnswers = { ...answers };

    if (currentStep === 'requirement') {
      nextAnswers = resetIncompatibleAnswers(answers, value as PrimaryRequirement);
    } else if (
      currentStep === 'property_type_buy' ||
      currentStep === 'property_type_rent' ||
      currentStep === 'property_type_commercial'
    ) {
      nextAnswers.propertyType = value;
    } else if (currentStep === 'commercial_intent') {
      nextAnswers.commercialIntent = value as CommercialIntent;
      nextAnswers.budgetLabel = undefined;
      nextAnswers.budgetMin = undefined;
      nextAnswers.budgetMax = undefined;
    } else if (currentStep === 'config_residential' || currentStep === 'config_commercial') {
      if (value === 'Custom Requirement' && commercialCustomArea.trim()) {
        nextAnswers.configuration = commercialCustomArea.trim();
      } else {
        nextAnswers.configuration = value;
      }
      if (commercialUseInput.trim()) {
        nextAnswers.commercialUse = commercialUseInput.trim();
      }
    } else if (currentStep === 'purpose_residential' || currentStep === 'purpose_commercial') {
      nextAnswers.purpose = value;
    } else if (currentStep === 'status_buy') {
      nextAnswers.propertyStatus = value;
    } else if (currentStep === 'move_in_rent') {
      nextAnswers.moveInTimeline = value;
    } else if (currentStep === 'timeline') {
      nextAnswers.timeline = value;
    } else if (currentStep === 'financing') {
      nextAnswers.financing = value;
    } else if (currentStep === 'loan_approval') {
      nextAnswers.loanApproval = value;
    }

    advanceFlow(nextAnswers, label);
  };

  const handleLocationContinue = () => {
    if (isBotTyping) return;
    const locs = [...selectedLocalities];
    const custom = customLocationInput.trim();
    if (locs.length === 0 && !custom && selectedCity !== 'Other Location') {
      locs.push(selectedCity);
    }
    if (locs.length === 0 && !custom) return;

    const nextAnswers: ChatbotAnswers = {
      ...answers,
      cities: selectedCity === 'Other Location' ? ['Other'] : [selectedCity],
      locations: locs,
      customLocation: custom || undefined,
    };
    const label = [...locs, ...(custom ? [custom] : [])].join(', ');
    advanceFlow(nextAnswers, label);
  };

  const handleBudgetSelect = (opt: BudgetRangeOption) => {
    if (isBotTyping) return;
    const nextAnswers: ChatbotAnswers = {
      ...answers,
      budgetLabel: opt.label,
      budgetMin: opt.min,
      budgetMax: opt.max,
    };
    advanceFlow(nextAnswers, opt.label);
  };

  const handleExtrasSubmit = (skip = false) => {
    if (isBotTyping) return;
    const nextAnswers: ChatbotAnswers = {
      ...answers,
      additionalRequirements: skip ? [] : selectedExtras,
    };
    advanceFlow(
      nextAnswers,
      skip || selectedExtras.length === 0
        ? 'Skipped additional preferences'
        : selectedExtras.join(', '),
    );
  };

  // Smart conversational free-text composer at bottom of widget
  const handleFreeTextSubmit = (e: FormEvent) => {
    e.preventDefault();
    const text = freeTextInput.trim();
    if (!text || isBotTyping || leadResult) return;
    setFreeTextInput('');
    const lower = text.toLowerCase();

    // Global natural-language intents
    if (lower.includes('human') || lower.includes('agent') || lower.includes('call me') || lower.includes('expert')) {
      advanceFlow({ ...answers, humanHandoff: true }, text, 'contact_capture');
      return;
    }
    if (lower.includes('restart') || lower.includes('start over')) {
      handleRestart();
      return;
    }
    if (currentStep === 'requirement') {
      if (lower.includes('commercial') || lower.includes('office') || lower.includes('shop')) {
        handleSingleChoice('commercial', text);
        return;
      }
      if (lower.includes('rent') || lower.includes('lease')) {
        handleSingleChoice('rent', text);
        return;
      }
      if (lower.includes('buy') || lower.includes('purchase') || lower.includes('flat') || lower.includes('bhk')) {
        handleSingleChoice('buy', text);
        return;
      }
    }
    if (currentStep === 'location') {
      const nextAnswers: ChatbotAnswers = {
        ...answers,
        cities: ['Custom'],
        locations: [text],
        customLocation: text,
      };
      advanceFlow(nextAnswers, text);
      return;
    }
    if (currentQuestion?.inputType === 'single_choice') {
      const matchedOpt = currentQuestion.options.find(
        (o) =>
          o.isActive &&
          (o.label.toLowerCase().includes(lower) || lower.includes(o.value.toLowerCase())),
      );
      if (matchedOpt) {
        handleSingleChoice(matchedOpt.value, matchedOpt.label);
        return;
      }
    }

    // Friendly guidance if message doesn't match an active quick option
    setTurns((prev) => [
      ...prev,
      makeTurn('user', text, currentStep),
      makeTurn(
        'bot',
        'Please pick one of the quick options above, or click "Expert" at the top to speak directly with our senior property advisor.',
        currentStep,
      ),
    ]);
  };

  const handleLeadSubmit = async (contact: {
    fullName: string;
    phone: string;
    email: string | null;
    preferredContactMethod: 'whatsapp' | 'phone';
    consentAccepted: boolean;
  }) => {
    setIsSubmittingLead(true);
    setSubmitError(null);
    try {
      const result = await chatbotApi.submitLead({
        sessionUuid,
        fullName: contact.fullName,
        phone: contact.phone,
        email: contact.email,
        preferredContactMethod: contact.preferredContactMethod,
        consentAccepted: contact.consentAccepted,
        answers,
        matchedPropertyIds: matches.map((m) => m.id),
        budgetMatchedInventory,
        transcript: turns,
      });
      setLeadResult(result);
      setCurrentStep('post_action');
      setTurns((prev) => [
        ...prev,
        makeTurn('user', `${contact.fullName} · ${contact.phone}`, 'contact_capture'),
        makeTurn(
          'bot',
          'Thank you! Your property enquiry has been successfully submitted. How would you like to proceed?',
          'post_action',
        ),
      ]);
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Unable to submit enquiry. Please try again.',
      );
    } finally {
      setIsSubmittingLead(false);
    }
  };

  if (!config.isEnabled) return null;

  const subLocalitiesForCity = config.locations.subLocalities[selectedCity] ?? [];
  const filteredSubLocalities = locationSearch.trim()
    ? subLocalitiesForCity.filter((l) =>
        l.toLowerCase().includes(locationSearch.trim().toLowerCase()),
      )
    : subLocalitiesForCity;

  const budgetOptions = getBudgetOptionsForFlow(config, answers);
  const progressPct = STEP_PROGRESS[currentStep] ?? 15;

  return (
    <>
      {/* Proactive Greeting Pop-Up Bubble + Floating Luxury Concierge Launcher */}
      {!isOpen && (
        <div className="pointer-events-auto fixed bottom-5 right-5 z-[9999] flex flex-col items-end gap-3">
          {/* Interactive Pop-up Greeting Card */}
          {showPopup && (
            <div className="w-[310px] overflow-hidden rounded-2xl border border-gold/45 bg-surface shadow-[0_20px_50px_-15px_rgba(0,31,72,0.38)] transition-all sm:w-[340px]">
              <div className="flex items-center justify-between bg-gradient-to-r from-[#001F48] to-[#2E4A6F] px-3.5 py-2.5 text-white">
                <div className="flex items-center gap-2.5">
                  <div className="relative flex items-center rounded-lg bg-white px-2 py-1 shadow-xs">
                    <Image
                      src="/images/Logo/my_town_map_logo.avif"
                      alt="MyTownMap"
                      width={108}
                      height={22}
                      unoptimized
                      className="h-5 w-auto object-contain"
                    />
                    <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-emerald-500" />
                  </div>
                  <p className="text-[10px] font-semibold text-gold">Online</p>
                </div>
                <button
                  type="button"
                  onClick={dismissPopup}
                  aria-label="Dismiss greeting"
                  className="cursor-pointer rounded-md p-1 text-white/70 transition hover:bg-white/10 hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="p-3.5">
                <button
                  type="button"
                  onClick={() => {
                    setShowPopup(false);
                    setHasUnread(false);
                    setIsOpen(true);
                  }}
                  className="block w-full cursor-pointer text-left text-xs font-medium leading-relaxed text-navy hover:text-navy-dark"
                >
                  Hi there! Looking to <strong className="font-semibold">buy, rent, or lease</strong>{' '}
                  a verified property? Tell me your budget &amp; area — I&apos;ll match live listings in 60 seconds.
                </button>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => openFromPopupQuickAction('buy', 'Buy a Property')}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-navy px-2.5 py-1.5 text-[11px] font-semibold text-white transition hover:bg-navy-dark"
                  >
                    <Home className="h-3 w-3 text-gold" />
                    <span>Buy Home</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openFromPopupQuickAction('rent', 'Rent a Property')}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-navy/20 bg-canvas px-2.5 py-1.5 text-[11px] font-semibold text-navy transition hover:border-gold"
                  >
                    <KeyRound className="h-3 w-3 text-gold" />
                    <span>Rent</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openFromPopupQuickAction('commercial', 'Commercial Property')}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-navy/20 bg-canvas px-2.5 py-1.5 text-[11px] font-semibold text-navy transition hover:border-gold"
                  >
                    <Building2 className="h-3 w-3 text-gold" />
                    <span>Commercial</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Launcher Pill with Subtle Pulse Ring */}
          <button
            type="button"
            onClick={() => {
              setShowPopup(false);
              setHasUnread(false);
              setIsOpen(true);
            }}
            aria-label="Open Property Assistant Chatbot"
            className="group relative flex cursor-pointer items-center gap-3 rounded-full border border-gold/50 bg-navy py-2.5 pl-2.5 pr-4 text-white shadow-[0_14px_34px_-8px_rgba(13,29,48,0.55)] transition hover:-translate-y-0.5 hover:bg-navy-dark"
          >
            <span className="relative flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-[#FF9F2E] to-[#FF8A00] text-white shadow-inner">
              <span className="absolute inset-0 animate-ping rounded-full bg-gold/30 [animation-duration:2.8s]" />
              <MessageSquare className="relative h-4 w-4" />
              <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-navy bg-emerald-400" />
            </span>
            <span className="text-left">
              <span className="block text-xs font-semibold leading-tight tracking-wide">
                {config.botName}
              </span>
              <span className="block text-[10px] text-gold">Ask · Shortlist · Visit</span>
            </span>
            {hasUnread && (
              <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-rose-500 text-[10px] font-bold text-white shadow-sm ring-2 ring-white">
                1
              </span>
            )}
          </button>
        </div>
      )}

      {/* Luxury Interactive Conversational Drawer */}
      {isOpen && (
        <div
          role="dialog"
          aria-label="Property Assistant"
          className="pointer-events-auto fixed bottom-0 right-0 z-[9999] flex h-[92vh] w-full flex-col overflow-hidden border border-gold/35 bg-[#F7F9FC] shadow-[0_28px_70px_-15px_rgba(0,31,72,0.45)] sm:bottom-5 sm:right-5 sm:h-[660px] sm:max-h-[88vh] sm:w-[420px] sm:rounded-2xl"
        >
          {/* Concierge Header */}
          <div className="bg-gradient-to-r from-[#001F48] via-[#2E4A6F] to-[#3D5F8C] px-4 py-3.5 text-white">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="relative flex items-center rounded-xl bg-white px-2.5 py-1.5 shadow-sm">
                  <Image
                    src="/images/Logo/my_town_map_logo.avif"
                    alt="MyTownMap"
                    width={120}
                    height={26}
                    unoptimized
                    className="h-6 w-auto object-contain"
                  />
                  <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-emerald-500" />
                </div>
                <div className="hidden sm:block">
                  <p className="text-[11px] font-semibold leading-tight text-white">
                    {config.botName}
                  </p>
                  <p className="mt-0.5 text-[9.5px] text-gold">
                    {isBotTyping ? 'Typing...' : 'Live Concierge'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1">
                {!leadResult && stepHistory.length > 0 && (
                  <button
                    type="button"
                    onClick={handleGoBack}
                    title="Previous step"
                    className="cursor-pointer rounded-lg p-1.5 text-white/75 transition hover:bg-white/10 hover:text-white"
                  >
                    <ArrowLeft className="h-4 w-4" />
                  </button>
                )}
                {!leadResult && currentStep !== 'contact_capture' && (
                  <button
                    type="button"
                    onClick={handleHumanHandoff}
                    title="Talk to Human Sales Advisor"
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-gold/45 bg-gold/15 px-2.5 py-1 text-[10px] font-semibold text-gold transition hover:bg-gold hover:text-navy"
                  >
                    <Headphones className="h-3 w-3" />
                    <span>Expert</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleRestart}
                  title="Start New Search"
                  className="cursor-pointer rounded-lg p-1.5 text-white/75 transition hover:bg-white/10 hover:text-white"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  aria-label="Minimize chatbot"
                  className="cursor-pointer rounded-lg p-1.5 text-white/75 transition hover:bg-white/10 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Progress Bar */}
            <div className="mt-3 flex items-center gap-2">
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/15">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#FF8A00] to-[#FFB347] transition-all duration-500"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
              <span className="text-[10px] font-medium tabular-nums text-gold/90">
                {progressPct}%
              </span>
            </div>
          </div>

          {/* Resume Session Banner */}
          {hasResumableSession && !leadResult && (
            <div className="flex items-center justify-between border-b border-gold/25 bg-gold/15 px-4 py-2 text-[11px] text-navy">
              <span className="font-medium">Welcome back! Resumed your property search.</span>
              <button
                type="button"
                onClick={handleRestart}
                className="cursor-pointer font-semibold underline hover:text-gold"
              >
                Start Fresh
              </button>
            </div>
          )}

          {/* Switch Buy / Rent Midway Shortcut */}
          {answers.requirement && !leadResult && currentStep !== 'requirement' && (
            <div className="flex items-center justify-between border-b border-hairline bg-surface px-4 py-1.5 text-[11px]">
              <span className="text-muted">
                Active:{' '}
                <strong className="capitalize text-navy">
                  {answers.requirement === 'commercial'
                    ? 'Commercial'
                    : `${answers.requirement} Residential`}
                </strong>
              </span>
              <div className="flex items-center gap-2.5">
                {answers.requirement !== 'buy' && (
                  <button
                    type="button"
                    onClick={() => {
                      const reset = resetIncompatibleAnswers(answers, 'buy');
                      advanceFlow(reset, 'Switch to Buy Property', 'property_type_buy');
                    }}
                    className="cursor-pointer font-semibold text-navy underline hover:text-gold"
                  >
                    Switch to Buy
                  </button>
                )}
                {answers.requirement !== 'rent' && (
                  <button
                    type="button"
                    onClick={() => {
                      const reset = resetIncompatibleAnswers(answers, 'rent');
                      advanceFlow(reset, 'Switch to Rent Property', 'property_type_rent');
                    }}
                    className="cursor-pointer font-semibold text-navy underline hover:text-gold"
                  >
                    Switch to Rent
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Conversational Stream */}
          <div ref={scrollRef} className="flex-1 space-y-3.5 overflow-y-auto px-4 py-4">
            {turns.map((turn) => (
              <div
                key={turn.id}
                className={cn(
                  'flex items-end gap-2',
                  turn.sender === 'user' ? 'justify-end' : 'justify-start',
                )}
              >
                {turn.sender === 'bot' && (
                  <div className="mb-4 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-navy text-gold shadow-xs">
                    <Compass className="h-3.5 w-3.5" />
                  </div>
                )}

                <div
                  className={cn(
                    'max-w-[82%] space-y-1',
                    turn.sender === 'user' ? 'items-end text-right' : 'items-start text-left',
                  )}
                >
                  <div
                    className={cn(
                      'whitespace-pre-line rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed shadow-xs',
                      turn.sender === 'user'
                        ? 'rounded-br-sm bg-navy text-white'
                        : 'rounded-bl-sm border border-hairline bg-surface text-charcoal',
                    )}
                  >
                    {turn.text}
                  </div>
                  <p className="px-1 text-[9px] text-muted/80">{formatTime(turn.timestamp)}</p>
                </div>

                {turn.sender === 'user' && (
                  <div className="mb-4 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gold/25 text-navy">
                    <User className="h-3 w-3" />
                  </div>
                )}
              </div>
            ))}

            {/* Realistic Bot Typing Bubble */}
            {isBotTyping && (
              <div className="flex items-end gap-2">
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-navy text-gold">
                  <Compass className="h-3.5 w-3.5" />
                </div>
                <div className="flex items-center gap-1 rounded-2xl rounded-bl-sm border border-hairline bg-surface px-4 py-3 shadow-xs">
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-gold [animation-delay:-0.25s]" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-gold [animation-delay:-0.12s]" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-gold" />
                </div>
              </div>
            )}

            {/* Interactive Controls for Current Step */}
            {!isBotTyping && (
              <div className="pl-9 pt-1">
                {/* STEP 1 / Single Choice Questions */}
                {currentQuestion?.inputType === 'single_choice' && (
                  <div className="space-y-2">
                    {currentStep === 'requirement' ? (
                      <div className="space-y-2">
                        {currentQuestion.options
                          .filter((o) => o.isActive)
                          .map((opt) => {
                            const Icon = getRequirementIcon(opt.value);
                            return (
                              <button
                                key={opt.value}
                                type="button"
                                onClick={() => handleSingleChoice(opt.value, opt.label)}
                                className="group flex w-full cursor-pointer items-center justify-between rounded-xl border border-hairline bg-surface px-3.5 py-3 text-left shadow-xs transition hover:-translate-y-0.5 hover:border-gold hover:shadow-md"
                              >
                                <div className="flex items-center gap-3">
                                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-canvas text-navy transition group-hover:bg-navy group-hover:text-gold">
                                    <Icon className="h-4 w-4" />
                                  </span>
                                  <div>
                                    <p className="text-xs font-semibold text-navy">{opt.label}</p>
                                    {opt.description && (
                                      <p className="mt-0.5 text-[11px] text-muted">
                                        {opt.description}
                                      </p>
                                    )}
                                  </div>
                                </div>
                                <ArrowRight className="h-4 w-4 shrink-0 text-muted transition group-hover:translate-x-0.5 group-hover:text-gold" />
                              </button>
                            );
                          })}
                      </div>
                    ) : (
                      <>
                        <div className="flex flex-wrap gap-1.5">
                          {currentQuestion.options
                            .filter((o) => o.isActive)
                            .map((opt) => (
                              <button
                                key={opt.value}
                                type="button"
                                onClick={() => handleSingleChoice(opt.value, opt.label)}
                                className="cursor-pointer rounded-full border border-navy/20 bg-surface px-3.5 py-1.5 text-xs font-medium text-navy shadow-2xs transition hover:-translate-y-0.5 hover:border-navy hover:bg-navy hover:text-white"
                              >
                                {opt.label}
                              </button>
                            ))}
                        </div>

                        {currentStep === 'config_commercial' && (
                          <div className="mt-2 space-y-2 rounded-xl border border-hairline bg-surface p-3 text-xs shadow-xs">
                            <input
                              type="text"
                              value={commercialUseInput}
                              onChange={(e) => setCommercialUseInput(e.target.value)}
                              placeholder="Intended business use (optional, e.g. IT Office, Clinic)"
                              className="h-8 w-full rounded-lg border border-hairline bg-canvas/50 px-2.5 text-xs outline-none focus:border-navy"
                            />
                            <div className="flex gap-1.5">
                              <input
                                type="text"
                                value={commercialCustomArea}
                                onChange={(e) => setCommercialCustomArea(e.target.value)}
                                placeholder="Or enter custom area (sq. ft.)"
                                className="h-8 flex-1 rounded-lg border border-hairline bg-canvas/50 px-2.5 text-xs outline-none focus:border-navy"
                              />
                              <button
                                type="button"
                                disabled={!commercialCustomArea.trim()}
                                onClick={() =>
                                  handleSingleChoice(
                                    commercialCustomArea.trim(),
                                    `${commercialCustomArea.trim()}${
                                      commercialUseInput.trim()
                                        ? ` (${commercialUseInput.trim()})`
                                        : ''
                                    }`,
                                  )
                                }
                                className="inline-flex cursor-pointer items-center rounded-lg bg-navy px-2.5 text-xs font-semibold text-white disabled:opacity-40"
                              >
                                <Send className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                )}

                {/* Location Multi-Select Picker */}
                {currentStep === 'location' && (
                  <div className="space-y-3 rounded-xl border border-hairline bg-surface p-3.5 shadow-xs">
                    <div className="flex flex-wrap gap-1.5">
                      {config.locations.cities.map((city) => (
                        <button
                          key={city}
                          type="button"
                          onClick={() => {
                            setSelectedCity(city);
                            setLocationSearch('');
                          }}
                          className={cn(
                            'cursor-pointer rounded-full px-3 py-1 text-xs font-semibold transition',
                            selectedCity === city
                              ? 'bg-navy text-white shadow-xs'
                              : 'bg-canvas text-navy hover:bg-navy/10',
                          )}
                        >
                          {city}
                        </button>
                      ))}
                    </div>

                    {selectedCity !== 'Other Location' && subLocalitiesForCity.length > 0 && (
                      <div className="space-y-2">
                        <div className="relative">
                          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
                          <input
                            type="text"
                            value={locationSearch}
                            onChange={(e) => setLocationSearch(e.target.value)}
                            placeholder={`Search ${selectedCity} localities...`}
                            className="h-8 w-full rounded-lg border border-hairline bg-canvas/60 pl-8 pr-2.5 text-xs outline-none focus:border-navy"
                          />
                        </div>
                        <div className="flex max-h-36 flex-wrap gap-1.5 overflow-y-auto">
                          {filteredSubLocalities.map((loc) => {
                            const active = selectedLocalities.includes(loc);
                            return (
                              <button
                                key={loc}
                                type="button"
                                onClick={() =>
                                  setSelectedLocalities((prev) =>
                                    prev.includes(loc)
                                      ? prev.filter((x) => x !== loc)
                                      : [...prev, loc],
                                  )
                                }
                                className={cn(
                                  'inline-flex cursor-pointer items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium transition',
                                  active
                                    ? 'border-navy bg-navy text-white'
                                    : 'border-hairline bg-canvas/50 text-navy hover:border-gold',
                                )}
                              >
                                {active && <Check className="h-3 w-3 text-gold" />}
                                <span>{loc}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {(selectedCity === 'Other Location' || selectedLocalities.includes('Other')) && (
                      <input
                        type="text"
                        value={customLocationInput}
                        onChange={(e) => setCustomLocationInput(e.target.value)}
                        placeholder="Type any preferred city, locality, or landmark..."
                        className="h-9 w-full rounded-lg border border-hairline bg-canvas/60 px-3 text-xs outline-none focus:border-navy"
                      />
                    )}

                    <button
                      type="button"
                      onClick={handleLocationContinue}
                      disabled={
                        selectedCity === 'Other Location' &&
                        !customLocationInput.trim() &&
                        selectedLocalities.length === 0
                      }
                      className="w-full cursor-pointer rounded-lg bg-navy px-3 py-2 text-xs font-semibold text-white transition hover:bg-navy-dark disabled:opacity-40"
                    >
                      Continue
                      {selectedLocalities.length > 0
                        ? ` (${selectedLocalities.length} selected)`
                        : ''}
                    </button>
                  </div>
                )}

                {/* Budget Picker */}
                {currentStep === 'budget' && (
                  <div className="flex flex-wrap gap-1.5">
                    {budgetOptions.map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => handleBudgetSelect(opt)}
                        className="cursor-pointer rounded-full border border-navy/20 bg-surface px-3.5 py-1.5 text-xs font-medium text-navy shadow-2xs transition hover:-translate-y-0.5 hover:border-navy hover:bg-navy hover:text-white"
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                )}

                {/* Additional Requirements (Optional + Skip) */}
                {(currentStep === 'additional_residential' ||
                  currentStep === 'additional_commercial') &&
                  currentQuestion && (
                    <div className="space-y-3 rounded-xl border border-hairline bg-surface p-3.5 shadow-xs">
                      <div className="flex flex-wrap gap-1.5">
                        {currentQuestion.options
                          .filter((o) => o.isActive)
                          .map((opt) => {
                            const active = selectedExtras.includes(opt.value);
                            return (
                              <button
                                key={opt.value}
                                type="button"
                                onClick={() =>
                                  setSelectedExtras((prev) =>
                                    prev.includes(opt.value)
                                      ? prev.filter((x) => x !== opt.value)
                                      : [...prev, opt.value],
                                  )
                                }
                                className={cn(
                                  'inline-flex cursor-pointer items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium transition',
                                  active
                                    ? 'border-navy bg-navy text-white'
                                    : 'border-hairline bg-canvas/50 text-navy hover:border-gold',
                                )}
                              >
                                {active && <Check className="h-3 w-3 text-gold" />}
                                <span>{opt.label}</span>
                              </button>
                            );
                          })}
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => handleExtrasSubmit(true)}
                          className="cursor-pointer rounded-lg border border-hairline px-3 py-2 text-xs font-semibold text-muted hover:text-navy"
                        >
                          Skip
                        </button>
                        <button
                          type="button"
                          onClick={() => handleExtrasSubmit(false)}
                          className="flex-1 cursor-pointer rounded-lg bg-navy px-3 py-2 text-xs font-semibold text-white hover:bg-navy-dark"
                        >
                          Check Matching Properties
                        </button>
                      </div>
                    </div>
                  )}

                {/* Live Property Matching */}
                {currentStep === 'property_matching' && (
                  <ChatbotPropertyCards
                    answers={answers}
                    matches={matches}
                    isLoading={isMatching}
                    onProceedToContact={(intent) =>
                      advanceFlow(
                        answers,
                        intent === 'site_visit'
                          ? 'Schedule a Site Visit'
                          : 'Request Expert Callback',
                        'contact_capture',
                      )
                    }
                    onChangeLocations={() => setCurrentStep('location')}
                    onChangeBudget={() => setCurrentStep('budget')}
                  />
                )}

                {/* Lead Contact Capture */}
                {currentStep === 'contact_capture' && !leadResult && (
                  <ChatbotContactForm
                    privacyNotice={config.privacyNotice}
                    isSubmitting={isSubmittingLead}
                    error={submitError}
                    onSubmit={handleLeadSubmit}
                  />
                )}

                {/* Post-Capture Next Actions */}
                {currentStep === 'post_action' && leadResult && (
                  <ChatbotPostActions
                    leadResult={leadResult}
                    answers={answers}
                    matches={matches}
                    timeSlots={config.timeSlots}
                    whatsappNumber={config.whatsappNumber || siteSettings.whatsappNumber}
                    whatsappEnabled={config.whatsappEnabled}
                    onBookVisit={async (payload) => {
                      await chatbotApi.submitPostAction(leadResult.leadId, {
                        sessionUuid,
                        actionType: 'site_visit',
                        ...payload,
                      });
                    }}
                    onRequestCallback={async (timing) => {
                      await chatbotApi.submitPostAction(leadResult.leadId, {
                        sessionUuid,
                        actionType: 'callback',
                        callbackTiming: timing,
                      });
                    }}
                    onLogWhatsApp={async () => {
                      await chatbotApi
                        .submitPostAction(leadResult.leadId, {
                          sessionUuid,
                          actionType: 'whatsapp',
                        })
                        .catch(() => undefined);
                    }}
                  />
                )}
              </div>
            )}
          </div>

          {/* Realistic Bottom Chat Composer */}
          {!leadResult && currentStep !== 'contact_capture' && (
            <form
              onSubmit={handleFreeTextSubmit}
              className="flex items-center gap-2 border-t border-hairline bg-surface px-3.5 py-2.5"
            >
              <input
                type="text"
                value={freeTextInput}
                onChange={(e) => setFreeTextInput(e.target.value)}
                placeholder="Type a message or pick an option above..."
                className="h-9 flex-1 rounded-full border border-hairline bg-canvas/70 px-3.5 text-xs text-navy outline-none transition focus:border-navy focus:bg-surface"
              />
              <button
                type="submit"
                disabled={!freeTextInput.trim() || isBotTyping}
                aria-label="Send message"
                className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-gold text-white transition hover:bg-gold-hover disabled:opacity-40"
              >
                <Send className="h-3.5 w-3.5" />
              </button>
            </form>
          )}

          {/* Branded Trust Footer */}
          <div className="flex items-center justify-center gap-2 border-t border-hairline/70 bg-canvas px-3 py-1.5 text-[10px] text-muted">
            <span>Verified Advisory by</span>
            <Image
              src="/images/Logo/my_town_map_logo.avif"
              alt="MyTownMap"
              width={74}
              height={16}
              unoptimized
              className="h-3.5 w-auto object-contain"
            />
          </div>
        </div>
      )}
    </>
  );
}
