export type PrimaryRequirement = 'buy' | 'rent' | 'commercial';
export type CommercialIntent = 'buy_commercial' | 'rent_commercial';
export type PriorityTier = 'Hot' | 'Warm' | 'Cold';

export interface ScoringRulesConfig {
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

export interface BudgetRangeOption {
  label: string;
  value: string;
  min: number | null;
  max: number | null;
}

export interface BudgetConfigMap {
  buy_residential: BudgetRangeOption[];
  rent_residential: BudgetRangeOption[];
  buy_commercial: BudgetRangeOption[];
  rent_commercial: BudgetRangeOption[];
}

export interface LocationConfig {
  cities: string[];
  subLocalities: Record<string, string[]>;
}

export interface ChatbotOption {
  id: number;
  questionId: number;
  label: string;
  value: string;
  description: string | null;
  displayOrder: number;
  isActive: boolean;
}

export interface ChatbotQuestion {
  id: number;
  questionKey: string;
  promptText: string;
  stepOrder: number;
  inputType:
    | 'single_choice'
    | 'multi_choice'
    | 'location_picker'
    | 'budget_picker'
    | 'text'
    | 'additional_requirements';
  isRequired: boolean;
  isActive: boolean;
  appliesTo: string;
  options: ChatbotOption[];
}

export interface ChatbotRule {
  id: number;
  questionKey: string;
  conditionField: string;
  conditionOperator: 'equals' | 'in' | 'not_equals' | 'always';
  conditionValue: string;
  nextQuestionKey: string;
  priority: number;
  isActive: boolean;
}

export interface ChatbotConfig {
  isEnabled: boolean;
  botName: string;
  welcomeMessage: string;
  privacyNotice: string;
  whatsappEnabled: boolean;
  autoAssignAgent: boolean;
  defaultAgentId: number | null;
  scoringRules: ScoringRulesConfig;
  budgetRanges: BudgetConfigMap;
  locations: LocationConfig;
  timeSlots: string[];
}

export interface ChatbotAnswers {
  requirement?: PrimaryRequirement;
  commercialIntent?: CommercialIntent;
  propertyType?: string;
  cities?: string[];
  locations?: string[];
  customLocation?: string;
  budgetLabel?: string;
  budgetMin?: number | null;
  budgetMax?: number | null;
  configuration?: string;
  commercialUse?: string;
  purpose?: string;
  propertyStatus?: string;
  moveInTimeline?: string;
  timeline?: string;
  financing?: string;
  loanApproval?: string;
  additionalRequirements?: string[];
  humanHandoff?: boolean;
}

export interface ScoreBreakdownItem {
  criterion: string;
  awarded: number;
  maxPoints: number;
  reason: string;
}

export interface LeadScoreResult {
  rawScore: number;
  maxScore: number;
  normalizedScore: number;
  priorityTier: PriorityTier;
  crmPriority: 'urgent' | 'high' | 'medium' | 'low';
  breakdown: ScoreBreakdownItem[];
}

export interface ChatTurnInput {
  id?: string;
  sender: 'bot' | 'user';
  text: string;
  stepKey?: string;
  timestamp?: string;
}
