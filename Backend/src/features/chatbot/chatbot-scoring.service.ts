import type {
  ChatbotAnswers,
  LeadScoreResult,
  PriorityTier,
  ScoreBreakdownItem,
  ScoringRulesConfig,
} from './chatbot.types.js';

export const DEFAULT_SCORING_RULES: ScoringRulesConfig = {
  timelineImmediately: 25,
  timeline15Days: 20,
  timeline1Month: 15,
  budgetMatchesInventory: 20,
  siteVisitReady: 20,
  validPhoneAndConsent: 15,
  locationAndConfigSpecified: 10,
  hotThreshold: 70,
  warmThreshold: 40,
};

export function calculateLeadScore(params: {
  answers: ChatbotAnswers;
  validPhone: boolean;
  consentAccepted: boolean;
  budgetMatchedInventory: boolean;
  siteVisitRequested: boolean;
  rules?: Partial<ScoringRulesConfig>;
}): LeadScoreResult {
  const rules: ScoringRulesConfig = { ...DEFAULT_SCORING_RULES, ...(params.rules ?? {}) };
  const breakdown: ScoreBreakdownItem[] = [];

  // 1. Timeline points (max = timelineImmediately)
  const timelineVal = (params.answers.timeline || params.answers.moveInTimeline || '').toLowerCase();
  let timelineAwarded = 0;
  let timelineReason = 'Exploring or timeline not immediate';
  if (timelineVal.includes('immediately')) {
    timelineAwarded = rules.timelineImmediately;
    timelineReason = 'Immediate finalization timeline';
  } else if (timelineVal.includes('15')) {
    timelineAwarded = rules.timeline15Days;
    timelineReason = 'Finalizing within 15 days';
  } else if (timelineVal.includes('1 month')) {
    timelineAwarded = rules.timeline1Month;
    timelineReason = 'Finalizing within 1 month';
  }
  breakdown.push({
    criterion: 'Timeline Urgency',
    awarded: timelineAwarded,
    maxPoints: rules.timelineImmediately,
    reason: timelineReason,
  });

  // 2. Budget matches live active inventory (only awarded when inventory confirms availability!)
  const budgetAwarded = params.budgetMatchedInventory ? rules.budgetMatchesInventory : 0;
  breakdown.push({
    criterion: 'Budget Matches Active Inventory',
    awarded: budgetAwarded,
    maxPoints: rules.budgetMatchesInventory,
    reason: params.budgetMatchedInventory
      ? 'Active listings match stated budget'
      : 'No confirmed inventory match or budget undecided',
  });

  // 3. Site visit readiness
  const siteVisitAwarded = params.siteVisitRequested ? rules.siteVisitReady : 0;
  breakdown.push({
    criterion: 'Site Visit Readiness',
    awarded: siteVisitAwarded,
    maxPoints: rules.siteVisitReady,
    reason: params.siteVisitRequested ? 'Requested site visit' : 'Site visit not scheduled yet',
  });

  // 4. Valid phone & explicit consent
  const verifiedContact = params.validPhone && params.consentAccepted;
  const contactAwarded = verifiedContact ? rules.validPhoneAndConsent : 0;
  breakdown.push({
    criterion: 'Verified Contact & Consent',
    awarded: contactAwarded,
    maxPoints: rules.validPhoneAndConsent,
    reason: verifiedContact ? 'Valid mobile number and consent recorded' : 'Incomplete contact verification',
  });

  // 5. Location AND configuration specified (not empty / not "No Preference")
  const hasLocation =
    (params.answers.locations && params.answers.locations.length > 0) ||
    Boolean(params.answers.customLocation?.trim());
  const configVal = (params.answers.configuration || '').toLowerCase();
  const hasConfig = Boolean(configVal) && configVal !== 'no preference';
  const reqSpecified = hasLocation && hasConfig;
  const reqAwarded = reqSpecified ? rules.locationAndConfigSpecified : 0;
  breakdown.push({
    criterion: 'Location & Configuration',
    awarded: reqAwarded,
    maxPoints: rules.locationAndConfigSpecified,
    reason: reqSpecified
      ? 'Preferred location and configuration specified'
      : 'Location or configuration left open',
  });

  const rawScore = breakdown.reduce((sum, item) => sum + item.awarded, 0);
  const maxScore = Math.max(
    1,
    rules.timelineImmediately +
      rules.budgetMatchesInventory +
      rules.siteVisitReady +
      rules.validPhoneAndConsent +
      rules.locationAndConfigSpecified,
  );
  const normalizedScore = Math.min(100, Math.round((rawScore / maxScore) * 100));

  let priorityTier: PriorityTier = 'Cold';
  let crmPriority: 'urgent' | 'high' | 'medium' | 'low' = 'low';
  if (normalizedScore >= rules.hotThreshold) {
    priorityTier = 'Hot';
    crmPriority = normalizedScore >= 85 ? 'urgent' : 'high';
  } else if (normalizedScore >= rules.warmThreshold) {
    priorityTier = 'Warm';
    crmPriority = 'medium';
  }

  return {
    rawScore,
    maxScore,
    normalizedScore,
    priorityTier,
    crmPriority,
    breakdown,
  };
}
