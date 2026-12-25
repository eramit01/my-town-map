import type {
  BudgetRangeOption,
  ChatbotAnswers,
  ChatbotPublicConfig,
  ChatbotRule,
  PrimaryRequirement,
} from '../types/chatbot.types';

export type FlowStepKey =
  | 'requirement'
  | 'property_type_buy'
  | 'property_type_rent'
  | 'property_type_commercial'
  | 'commercial_intent'
  | 'location'
  | 'budget'
  | 'config_residential'
  | 'config_commercial'
  | 'purpose_residential'
  | 'purpose_commercial'
  | 'status_buy'
  | 'move_in_rent'
  | 'timeline'
  | 'financing'
  | 'loan_approval'
  | 'additional_residential'
  | 'additional_commercial'
  | 'property_matching'
  | 'contact_capture'
  | 'post_action';

export function isBuyFlow(answers: ChatbotAnswers): boolean {
  return (
    answers.requirement === 'buy' ||
    (answers.requirement === 'commercial' && answers.commercialIntent === 'buy_commercial')
  );
}

export function isRentFlow(answers: ChatbotAnswers): boolean {
  return (
    answers.requirement === 'rent' ||
    (answers.requirement === 'commercial' && answers.commercialIntent === 'rent_commercial')
  );
}

export function getBudgetOptionsForFlow(
  config: ChatbotPublicConfig,
  answers: ChatbotAnswers,
): BudgetRangeOption[] {
  if (answers.requirement === 'commercial') {
    return answers.commercialIntent === 'rent_commercial'
      ? config.budgetRanges.rent_commercial
      : config.budgetRanges.buy_commercial;
  }
  return answers.requirement === 'rent'
    ? config.budgetRanges.rent_residential
    : config.budgetRanges.buy_residential;
}

function evaluateDbRule(rule: ChatbotRule, answers: ChatbotAnswers): boolean {
  if (!rule.isActive) return false;
  if (rule.conditionOperator === 'always') return true;
  const rawVal = (answers as Record<string, unknown>)[rule.conditionField];
  const val = rawVal === undefined || rawVal === null ? '' : String(rawVal);

  if (rule.conditionOperator === 'equals') return val.toLowerCase() === rule.conditionValue.toLowerCase();
  if (rule.conditionOperator === 'not_equals') return val.toLowerCase() !== rule.conditionValue.toLowerCase();
  if (rule.conditionOperator === 'in') {
    const list = rule.conditionValue.split(',').map((v) => v.trim().toLowerCase());
    return list.includes(val.toLowerCase());
  }
  return false;
}

export function resolveNextStep(
  currentStep: FlowStepKey,
  answers: ChatbotAnswers,
  rules: ChatbotRule[] = [],
): FlowStepKey {
  // Check Admin-configured DB conditional rules first (ordered by priority ASC)
  const matchingRules = rules
    .filter((r) => r.questionKey === currentStep && r.isActive)
    .sort((a, b) => a.priority - b.priority);

  for (const rule of matchingRules) {
    if (evaluateDbRule(rule, answers)) {
      return rule.nextQuestionKey as FlowStepKey;
    }
  }

  // Deterministic real-estate decision tree (includes Commercial Buy/Rent right before budget)
  switch (currentStep) {
    case 'requirement':
      if (answers.requirement === 'buy') return 'property_type_buy';
      if (answers.requirement === 'rent') return 'property_type_rent';
      return 'property_type_commercial';

    case 'property_type_buy':
    case 'property_type_rent':
      return 'location';

    case 'property_type_commercial':
      // Critical flow correction: ask Buy vs Rent commercial BEFORE budget!
      return 'commercial_intent';

    case 'commercial_intent':
      return 'location';

    case 'location':
      return 'budget';

    case 'budget':
      return answers.requirement === 'commercial' ? 'config_commercial' : 'config_residential';

    case 'config_residential':
      return 'purpose_residential';

    case 'config_commercial':
      return 'purpose_commercial';

    case 'purpose_residential':
    case 'purpose_commercial':
      return isBuyFlow(answers) ? 'status_buy' : 'move_in_rent';

    case 'status_buy':
    case 'move_in_rent':
      return 'timeline';

    case 'timeline':
      if (isBuyFlow(answers)) return 'financing';
      // Skip financing completely for Rent flows
      return answers.requirement === 'commercial'
        ? 'additional_commercial'
        : 'additional_residential';

    case 'financing':
      if (
        answers.financing === 'Home Loan / Bank Loan' ||
        answers.financing === 'Combination of Both'
      ) {
        return 'loan_approval';
      }
      return answers.requirement === 'commercial'
        ? 'additional_commercial'
        : 'additional_residential';

    case 'loan_approval':
      return answers.requirement === 'commercial'
        ? 'additional_commercial'
        : 'additional_residential';

    case 'additional_residential':
    case 'additional_commercial':
      return 'property_matching';

    case 'property_matching':
      return 'contact_capture';

    case 'contact_capture':
      return 'post_action';

    default:
      return 'contact_capture';
  }
}

/**
 * Edge case handler: when user switches Buy <-> Rent <-> Commercial midway,
 * clear incompatible downstream answers so budget/financing/status stay valid.
 */
export function resetIncompatibleAnswers(
  prev: ChatbotAnswers,
  nextRequirement: PrimaryRequirement,
): ChatbotAnswers {
  if (prev.requirement === nextRequirement) return prev;
  return {
    requirement: nextRequirement,
    cities: prev.cities,
    locations: prev.locations,
    customLocation: prev.customLocation,
  };
}

export function validateIndianMobile(input: string): { valid: boolean; normalized: string } {
  const digits = input.replace(/[^\d]/g, '');
  const ten = digits.length === 12 && digits.startsWith('91') ? digits.slice(2) : digits;
  const valid = /^[6-9]\d{9}$/.test(ten);
  return { valid, normalized: valid ? `+91 ${ten}` : input.trim() };
}

export function formatRequirementLabel(answers: ChatbotAnswers): string {
  if (answers.requirement === 'commercial') {
    return answers.commercialIntent === 'rent_commercial'
      ? 'Rent Commercial Property'
      : 'Buy Commercial Property';
  }
  return answers.requirement === 'rent' ? 'Rent Property' : 'Buy Property';
}

export function formatLocationSummary(answers: ChatbotAnswers): string {
  const parts = [...(answers.locations ?? [])];
  if (answers.customLocation?.trim()) parts.push(answers.customLocation.trim());
  if (parts.length === 0 && answers.cities?.length) return answers.cities.join(', ');
  return parts.length > 0 ? parts.join(', ') : 'Flexible';
}
