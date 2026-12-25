import { z } from 'zod';

export const answersSchema = z
  .object({
    requirement: z.enum(['buy', 'rent', 'commercial']).optional(),
    commercialIntent: z.enum(['buy_commercial', 'rent_commercial']).optional(),
    propertyType: z.string().trim().max(80).optional(),
    cities: z.array(z.string().trim().max(80)).max(10).optional(),
    locations: z.array(z.string().trim().max(80)).max(20).optional(),
    customLocation: z.string().trim().max(120).optional(),
    budgetLabel: z.string().trim().max(80).optional(),
    budgetMin: z.number().nonnegative().nullable().optional(),
    budgetMax: z.number().nonnegative().nullable().optional(),
    configuration: z.string().trim().max(80).optional(),
    commercialUse: z.string().trim().max(120).optional(),
    purpose: z.string().trim().max(80).optional(),
    propertyStatus: z.string().trim().max(80).optional(),
    moveInTimeline: z.string().trim().max(80).optional(),
    timeline: z.string().trim().max(80).optional(),
    financing: z.string().trim().max(120).optional(),
    loanApproval: z.string().trim().max(120).optional(),
    additionalRequirements: z.array(z.string().trim().max(80)).max(20).optional(),
    humanHandoff: z.boolean().optional(),
  })
  .default({});

export const upsertSessionSchema = z.object({
  sessionUuid: z.string().trim().min(6).max(64),
  currentStep: z.string().trim().min(1).max(80),
  status: z.enum(['active', 'completed', 'abandoned']).default('active'),
  answers: answersSchema,
  questionKey: z.string().trim().max(80).optional(),
  questionText: z.string().trim().max(400).optional(),
  answerText: z.string().trim().max(500).optional(),
});

export const matchInventorySchema = z.object({
  answers: answersSchema,
});

export const submitChatbotLeadSchema = z.object({
  sessionUuid: z.string().trim().min(6).max(64),
  fullName: z.string().trim().min(2, 'Full name is required').max(120),
  phone: z
    .string()
    .trim()
    .min(10, 'Please enter a valid 10-digit mobile number')
    .max(30)
    .refine(
      (val) => {
        const digits = val.replace(/[^\d]/g, '');
        const ten = digits.length === 12 && digits.startsWith('91') ? digits.slice(2) : digits;
        return /^[6-9]\d{9}$/.test(ten);
      },
      { message: 'Please enter a valid 10-digit Indian mobile number' },
    ),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .transform((v) => (v.length === 0 ? null : v))
    .refine((v) => v === null || z.string().email().safeParse(v).success, {
      message: 'Please enter a valid email address',
    })
    .nullable()
    .optional(),
  preferredContactMethod: z.enum(['whatsapp', 'phone']).default('whatsapp'),
  consentAccepted: z.boolean().refine((v) => v === true, {
    message: 'Consent is required before submitting your enquiry',
  }),
  answers: answersSchema,
  matchedPropertyIds: z.array(z.coerce.number().int().positive()).max(10).default([]),
  budgetMatchedInventory: z.boolean().default(false),
  transcript: z
    .array(
      z.object({
        id: z.string().optional(),
        sender: z.enum(['bot', 'user']),
        text: z.string().max(1000),
        stepKey: z.string().max(80).optional(),
        timestamp: z.string().optional(),
      }),
    )
    .max(60)
    .default([]),
});

export const postActionSchema = z.object({
  sessionUuid: z.string().trim().min(6).max(64),
  actionType: z.enum(['site_visit', 'callback', 'whatsapp']),
  propertyId: z.coerce.number().int().positive().nullable().optional(),
  propertyTitle: z.string().trim().max(200).nullable().optional(),
  visitDate: z.string().trim().max(40).nullable().optional(),
  timeSlot: z.string().trim().max(60).nullable().optional(),
  callbackTiming: z.string().trim().max(120).nullable().optional(),
});

const budgetOptionSchema = z.object({
  label: z.string().trim().min(1).max(80),
  value: z.string().trim().min(1).max(60),
  min: z.number().nonnegative().nullable(),
  max: z.number().nonnegative().nullable(),
});

export const updateChatbotConfigSchema = z.object({
  isEnabled: z.boolean().optional(),
  botName: z.string().trim().min(2).max(80).optional(),
  welcomeMessage: z.string().trim().min(10).max(2000).optional(),
  privacyNotice: z.string().trim().min(10).max(500).optional(),
  whatsappEnabled: z.boolean().optional(),
  autoAssignAgent: z.boolean().optional(),
  defaultAgentId: z.coerce.number().int().positive().nullable().optional(),
  scoringRules: z
    .object({
      timelineImmediately: z.coerce.number().int().min(0).max(50),
      timeline15Days: z.coerce.number().int().min(0).max(50),
      timeline1Month: z.coerce.number().int().min(0).max(50),
      budgetMatchesInventory: z.coerce.number().int().min(0).max(50),
      siteVisitReady: z.coerce.number().int().min(0).max(50),
      validPhoneAndConsent: z.coerce.number().int().min(0).max(50),
      locationAndConfigSpecified: z.coerce.number().int().min(0).max(50),
      hotThreshold: z.coerce.number().int().min(40).max(95),
      warmThreshold: z.coerce.number().int().min(10).max(80),
    })
    .optional(),
  budgetRanges: z
    .object({
      buy_residential: z.array(budgetOptionSchema).min(1),
      rent_residential: z.array(budgetOptionSchema).min(1),
      buy_commercial: z.array(budgetOptionSchema).min(1),
      rent_commercial: z.array(budgetOptionSchema).min(1),
    })
    .optional(),
  locations: z
    .object({
      cities: z.array(z.string().trim().min(1).max(80)).min(1),
      subLocalities: z.record(z.string(), z.array(z.string().trim().min(1).max(80))),
    })
    .optional(),
  timeSlots: z.array(z.string().trim().min(2).max(60)).min(1).max(12).optional(),
});

export const createQuestionSchema = z.object({
  questionKey: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9_]+$/, 'Key can contain lowercase letters, numbers, and underscores')
    .min(2)
    .max(80),
  promptText: z.string().trim().min(4).max(400),
  stepOrder: z.coerce.number().int().min(1).max(100).default(10),
  inputType: z
    .enum([
      'single_choice',
      'multi_choice',
      'location_picker',
      'budget_picker',
      'text',
      'additional_requirements',
    ])
    .default('single_choice'),
  isRequired: z.boolean().default(true),
  isActive: z.boolean().default(true),
  appliesTo: z.string().trim().min(2).max(40).default('all'),
});

export const updateQuestionSchema = createQuestionSchema.partial().refine(
  (d) => Object.keys(d).length > 0,
  { message: 'At least one field is required' },
);

export const createOptionSchema = z.object({
  label: z.string().trim().min(1).max(140),
  value: z.string().trim().min(1).max(140),
  description: z.string().trim().max(240).nullable().optional(),
  displayOrder: z.coerce.number().int().min(0).max(100).default(0),
  isActive: z.boolean().default(true),
});

export const createRuleSchema = z.object({
  questionKey: z.string().trim().min(2).max(80),
  conditionField: z.string().trim().min(1).max(80),
  conditionOperator: z.enum(['equals', 'in', 'not_equals', 'always']).default('equals'),
  conditionValue: z.string().trim().max(240).default(''),
  nextQuestionKey: z.string().trim().min(2).max(80),
  priority: z.coerce.number().int().min(1).max(100).default(10),
  isActive: z.boolean().default(true),
});

export const idParamSchema = z.object({
  id: z.coerce.number().int().positive(),
});
