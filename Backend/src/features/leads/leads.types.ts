import type { RowDataPacket } from 'mysql2/promise';

export const LEAD_SOURCES = [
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
export type LeadSource = (typeof LEAD_SOURCES)[number];

export const LEAD_STATUSES = [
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
export type LeadStatus = (typeof LEAD_STATUSES)[number];

export const LEAD_PRIORITIES = ['low', 'medium', 'high', 'urgent'] as const;
export type LeadPriority = (typeof LEAD_PRIORITIES)[number];

export interface LeadActivity {
  id: number;
  leadId: number;
  actorUserId: number | null;
  actorName: string | null;
  action: string;
  note: string | null;
  createdAt: string;
}

export interface Lead {
  id: number;
  propertyId: number | null;
  propertyTitle: string | null;
  propertySlug: string | null;
  customerUserId: number | null;
  assignedAgentId: number | null;
  assignedAgentName: string | null;
  name: string;
  phone: string;
  email: string | null;
  budget: string | null;
  preferredLocation: string | null;
  requirement: string | null;
  propertyCategory: string | null;
  propertyType: string | null;
  configuration: string | null;
  propertyStatus: string | null;
  purpose: string | null;
  timeline: string | null;
  financing: string | null;
  siteVisitRequested: boolean;
  leadScore: number | null;
  leadPriorityTier: 'Hot' | 'Warm' | 'Cold' | null;
  chatbotSessionId: string | null;
  consentRecorded: boolean;
  preferredContactMethod: string | null;
  message: string | null;
  source: LeadSource;
  status: LeadStatus;
  priority: LeadPriority;
  preferredVisitDate: string | null;
  followUpDate: string | null;
  notes: string | null;
  duplicateCount: number;
  createdAt: string;
  updatedAt: string;
  activities?: LeadActivity[];
}

export interface LeadRow extends RowDataPacket {
  id: number;
  property_id: number | null;
  property_title?: string | null;
  property_slug?: string | null;
  customer_user_id: number | null;
  assigned_agent_id: number | null;
  assigned_agent_name?: string | null;
  name: string;
  phone: string;
  email: string | null;
  budget?: string | null;
  preferred_location?: string | null;
  requirement?: string | null;
  property_category?: string | null;
  property_type?: string | null;
  configuration?: string | null;
  property_status?: string | null;
  purpose?: string | null;
  timeline?: string | null;
  financing?: string | null;
  site_visit_requested?: number;
  lead_score?: number | null;
  lead_priority_tier?: 'Hot' | 'Warm' | 'Cold' | null;
  chatbot_session_id?: string | null;
  consent_recorded?: number;
  preferred_contact_method?: string | null;
  message: string | null;
  source: LeadSource;
  status: LeadStatus;
  priority?: LeadPriority;
  preferred_visit_date: Date | string | null;
  follow_up_date: Date | string | null;
  notes: string | null;
  duplicate_count?: number;
  created_at: Date | string;
  updated_at: Date | string;
}

export interface LeadActivityRow extends RowDataPacket {
  id: number;
  lead_id: number;
  actor_user_id: number | null;
  actor_name: string | null;
  action: string;
  note: string | null;
  created_at: Date | string;
}

export interface CreateLeadInput {
  propertyId?: number | null;
  name: string;
  phone: string;
  email?: string | null;
  budget?: string | null;
  preferredLocation?: string | null;
  message?: string | null;
  source: LeadSource;
  status?: LeadStatus;
  priority?: LeadPriority;
  assignedAgentId?: number | null;
  preferredVisitDate?: string | null;
  followUpDate?: string | null;
  notes?: string | null;
}

export interface UpdateLeadInput {
  status?: LeadStatus;
  priority?: LeadPriority;
  budget?: string | null;
  preferredLocation?: string | null;
  assignedAgentId?: number | null;
  followUpDate?: string | null;
  notes?: string | null;
}
