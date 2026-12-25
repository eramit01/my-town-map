import { apiRequest } from '@/shared/lib/apiClient';
import type {
  ChatbotAnswers,
  ChatbotLeadResult,
  ChatbotPublicConfig,
  ChatTurn,
  MatchedProperty,
} from '../types/chatbot.types';

export const chatbotApi = {
  getPublicConfig(signal?: AbortSignal) {
    return apiRequest<ChatbotPublicConfig>('/chatbot/config', {
      method: 'GET',
      cache: 'no-store',
      signal,
    });
  },

  upsertSession(payload: {
    sessionUuid: string;
    currentStep: string;
    status?: 'active' | 'completed' | 'abandoned';
    answers: ChatbotAnswers;
    questionKey?: string;
    questionText?: string;
    answerText?: string;
  }) {
    return apiRequest<{ sessionUuid: string }>('/chatbot/sessions', {
      method: 'POST',
      body: payload,
    });
  },

  matchInventory(answers: ChatbotAnswers) {
    return apiRequest<{
      matches: MatchedProperty[];
      totalMatches: number;
      budgetMatchedInventory: boolean;
    }>('/chatbot/match', {
      method: 'POST',
      body: { answers },
    });
  },

  submitLead(payload: {
    sessionUuid: string;
    fullName: string;
    phone: string;
    email?: string | null;
    preferredContactMethod: 'whatsapp' | 'phone';
    consentAccepted: boolean;
    answers: ChatbotAnswers;
    matchedPropertyIds: number[];
    budgetMatchedInventory: boolean;
    transcript: ChatTurn[];
  }) {
    return apiRequest<ChatbotLeadResult>('/chatbot/leads', {
      method: 'POST',
      body: payload,
    });
  },

  submitPostAction(
    leadId: number,
    payload: {
      sessionUuid: string;
      actionType: 'site_visit' | 'callback' | 'whatsapp';
      propertyId?: number | null;
      propertyTitle?: string | null;
      visitDate?: string | null;
      timeSlot?: string | null;
      callbackTiming?: string | null;
    },
  ) {
    return apiRequest<{ updated: boolean; score?: number; priorityTier?: string }>(
      `/chatbot/leads/${leadId}/action`,
      {
        method: 'POST',
        body: payload,
      },
    );
  },
};
