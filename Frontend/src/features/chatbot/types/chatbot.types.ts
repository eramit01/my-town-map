export type PrimaryRequirement = 'buy' | 'rent' | 'commercial';
export type CommercialIntent = 'buy_commercial' | 'rent_commercial';

export interface ChatbotOption {
  id: number;
  label: string;
  value: string;
  description?: string | null;
  displayOrder: number;
  isActive: boolean;
  meta?: Record<string, unknown> | null;
}

export interface ChatbotQuestion {
  id: number;
  questionKey: string;
  promptText: string;
  stepOrder: number;
  inputType: 'single_choice' | 'multi_choice' | 'location_picker' | 'budget_picker' | 'text' | 'additional_requirements';
  isRequired: boolean;
  isActive: boolean;
  appliesTo: string; // 'all' | 'buy' | 'rent' | 'commercial' | 'buy_any' | 'rent_any'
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

export interface ChatbotPublicConfig {
  isEnabled: boolean;
  botName: string;
  companyName: string;
  welcomeMessage: string;
  privacyNotice: string;
  whatsappEnabled: boolean;
  whatsappNumber: string;
  budgetRanges: BudgetConfigMap;
  locations: LocationConfig;
  timeSlots: string[];
  questions: ChatbotQuestion[];
  rules: ChatbotRule[];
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

export interface MatchedProperty {
  id: number;
  slug: string;
  title: string;
  propertyType: string;
  listingType: 'buy' | 'rent' | 'lease';
  category: string;
  price: number;
  priceOnRequest?: boolean;
  location: string;
  city: string;
  bedrooms: number;
  carpetArea: number;
  areaUnit: string;
  featuredImage: string;
}

export interface ChatTurn {
  id: string;
  sender: 'bot' | 'user';
  text: string;
  stepKey?: string;
  timestamp: string;
}

export interface ChatbotLeadResult {
  leadId: number;
  score: number;
  priorityTier: 'Hot' | 'Warm' | 'Cold';
  assignedAgentName: string | null;
  alreadySubmitted?: boolean;
}
