import type { ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { dbPool } from '../../config/database.js';
import { AppError } from '../../shared/errors/AppError.js';
import { cmsService } from '../cms/cms.service.js';
import { DEFAULT_SCORING_RULES } from './chatbot-scoring.service.js';
import type {
  BudgetConfigMap,
  ChatbotConfig,
  ChatbotOption,
  ChatbotQuestion,
  ChatbotRule,
  LocationConfig,
  ScoringRulesConfig,
} from './chatbot.types.js';

interface ConfigRow extends RowDataPacket {
  id: number;
  is_enabled: number;
  bot_name: string;
  welcome_message: string;
  privacy_notice: string;
  whatsapp_enabled: number;
  auto_assign_agent: number;
  default_agent_id: number | null;
  scoring_rules_json: string | ScoringRulesConfig;
  budget_ranges_json: string | BudgetConfigMap;
  locations_json: string | LocationConfig;
  time_slots_json: string | string[];
}

interface QuestionRow extends RowDataPacket {
  id: number;
  question_key: string;
  prompt_text: string;
  step_order: number;
  input_type: ChatbotQuestion['inputType'];
  is_required: number;
  is_active: number;
  applies_to: string;
}

interface OptionRow extends RowDataPacket {
  id: number;
  question_id: number;
  label: string;
  value: string;
  description: string | null;
  display_order: number;
  is_active: number;
}

interface RuleRow extends RowDataPacket {
  id: number;
  question_key: string;
  condition_field: string;
  condition_operator: ChatbotRule['conditionOperator'];
  condition_value: string;
  next_question_key: string;
  priority: number;
  is_active: number;
}

function parseJson<T>(raw: unknown, fallback: T): T {
  if (raw === null || raw === undefined) return fallback;
  if (typeof raw !== 'string') return raw as T;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

const DEFAULT_BUDGETS: BudgetConfigMap = {
  buy_residential: [
    { label: 'Below ₹25 Lakhs', value: '0-2500000', min: 0, max: 2500000 },
    { label: '₹25–50 Lakhs', value: '2500000-5000000', min: 2500000, max: 5000000 },
    { label: '₹50–75 Lakhs', value: '5000000-7500000', min: 5000000, max: 7500000 },
    { label: '₹75 Lakhs–₹1 Crore', value: '7500000-10000000', min: 7500000, max: 10000000 },
    { label: '₹1–2 Crore', value: '10000000-20000000', min: 10000000, max: 20000000 },
    { label: 'Above ₹2 Crore', value: '20000000-plus', min: 20000000, max: null },
    { label: 'Not Decided', value: 'not_decided', min: null, max: null },
  ],
  rent_residential: [
    { label: 'Below ₹10,000/month', value: '0-10000', min: 0, max: 10000 },
    { label: '₹10,000–20,000/month', value: '10000-20000', min: 10000, max: 20000 },
    { label: '₹20,000–30,000/month', value: '20000-30000', min: 20000, max: 30000 },
    { label: '₹30,000–50,000/month', value: '30000-50000', min: 30000, max: 50000 },
    { label: 'Above ₹50,000/month', value: '50000-plus', min: 50000, max: null },
    { label: 'Not Decided', value: 'not_decided', min: null, max: null },
  ],
  buy_commercial: [
    { label: 'Below ₹50 Lakhs', value: '0-5000000', min: 0, max: 5000000 },
    { label: '₹50 Lakhs–₹1 Crore', value: '5000000-10000000', min: 5000000, max: 10000000 },
    { label: '₹1–3 Crore', value: '10000000-30000000', min: 10000000, max: 30000000 },
    { label: '₹3–5 Crore', value: '30000000-50000000', min: 30000000, max: 50000000 },
    { label: 'Above ₹5 Crore', value: '50000000-plus', min: 50000000, max: null },
    { label: 'Not Decided', value: 'not_decided', min: null, max: null },
  ],
  rent_commercial: [
    { label: 'Below ₹25,000/month', value: '0-25000', min: 0, max: 25000 },
    { label: '₹25,000–50,000/month', value: '25000-50000', min: 25000, max: 50000 },
    { label: '₹50,000–1 Lakh/month', value: '50000-100000', min: 50000, max: 100000 },
    { label: '₹1–3 Lakh/month', value: '100000-300000', min: 100000, max: 300000 },
    { label: 'Above ₹3 Lakh/month', value: '300000-plus', min: 300000, max: null },
    { label: 'Not Decided', value: 'not_decided', min: null, max: null },
  ],
};

const DEFAULT_LOCATIONS: LocationConfig = {
  cities: ['Navi Mumbai', 'Mumbai', 'Thane', 'Pune', 'Other Location'],
  subLocalities: {
    'Navi Mumbai': [
      'Kharghar',
      'Panvel',
      'Belapur',
      'Nerul',
      'Vashi',
      'Seawoods',
      'Kamothe',
      'Ulwe',
      'Airoli',
      'Ghansoli',
      'Sanpada',
      'Other',
    ],
    Mumbai: ['Bandra', 'Worli', 'Powai', 'BKC', 'Andheri', 'Juhu', 'Lower Parel', 'Malad', 'Other'],
    Thane: ['Ghodbunder Road', 'Majiwada', 'Hiranandani Estate', 'Pokhran Road', 'Kolshet', 'Other'],
    Pune: ['Baner', 'Hinjewadi', 'Kharadi', 'Wakad', 'Koregaon Park', 'Other'],
  },
};

const DEFAULT_TIME_SLOTS = ['10 AM – 12 PM', '12 PM – 2 PM', '2 PM – 4 PM', '4 PM – 6 PM'];

export const chatbotRulesService = {
  async getConfig(): Promise<ChatbotConfig> {
    const [rows] = await dbPool.query<ConfigRow[]>('SELECT * FROM chatbot_configs WHERE id = 1 LIMIT 1');
    const r = rows[0];
    if (!r) {
      return {
        isEnabled: true,
        botName: 'Property Assistant',
        welcomeMessage:
          "Hi! Welcome to (Company Name).\n\nLooking for your dream property? I'm here to help you find the right property based on your budget, preferred location and requirements.\n\nWhat are you looking for today?",
        privacyNotice:
          'By submitting, you consent to receive property recommendations, callbacks, or WhatsApp updates from our advisory team regarding this enquiry.',
        whatsappEnabled: true,
        autoAssignAgent: true,
        defaultAgentId: null,
        scoringRules: DEFAULT_SCORING_RULES,
        budgetRanges: DEFAULT_BUDGETS,
        locations: DEFAULT_LOCATIONS,
        timeSlots: DEFAULT_TIME_SLOTS,
      };
    }

    return {
      isEnabled: Boolean(r.is_enabled),
      botName: r.bot_name,
      welcomeMessage: r.welcome_message,
      privacyNotice: r.privacy_notice,
      whatsappEnabled: Boolean(r.whatsapp_enabled),
      autoAssignAgent: Boolean(r.auto_assign_agent),
      defaultAgentId: r.default_agent_id,
      scoringRules: {
        ...DEFAULT_SCORING_RULES,
        ...parseJson<Partial<ScoringRulesConfig>>(r.scoring_rules_json, {}),
      },
      budgetRanges: parseJson<BudgetConfigMap>(r.budget_ranges_json, DEFAULT_BUDGETS),
      locations: parseJson<LocationConfig>(r.locations_json, DEFAULT_LOCATIONS),
      timeSlots: parseJson<string[]>(r.time_slots_json, DEFAULT_TIME_SLOTS),
    };
  },

  async listQuestions(activeOnly = false): Promise<ChatbotQuestion[]> {
    const qWhere = activeOnly ? 'WHERE is_active = 1' : '';
    const [qRows] = await dbPool.query<QuestionRow[]>(
      `SELECT * FROM chatbot_questions ${qWhere} ORDER BY step_order ASC, id ASC`,
    );
    const oWhere = activeOnly ? 'WHERE is_active = 1' : '';
    const [oRows] = await dbPool.query<OptionRow[]>(
      `SELECT * FROM chatbot_options ${oWhere} ORDER BY display_order ASC, id ASC`,
    );

    const optionsByQ = new Map<number, ChatbotOption[]>();
    for (const o of oRows) {
      const list = optionsByQ.get(o.question_id) ?? [];
      list.push({
        id: o.id,
        questionId: o.question_id,
        label: o.label,
        value: o.value,
        description: o.description,
        displayOrder: o.display_order,
        isActive: Boolean(o.is_active),
      });
      optionsByQ.set(o.question_id, list);
    }

    return qRows.map((q) => ({
      id: q.id,
      questionKey: q.question_key,
      promptText: q.prompt_text,
      stepOrder: q.step_order,
      inputType: q.input_type,
      isRequired: Boolean(q.is_required),
      isActive: Boolean(q.is_active),
      appliesTo: q.applies_to,
      options: optionsByQ.get(q.id) ?? [],
    }));
  },

  async listRules(activeOnly = false): Promise<ChatbotRule[]> {
    const where = activeOnly ? 'WHERE is_active = 1' : '';
    const [rows] = await dbPool.query<RuleRow[]>(
      `SELECT * FROM chatbot_rules ${where} ORDER BY question_key ASC, priority ASC, id ASC`,
    );
    return rows.map((r) => ({
      id: r.id,
      questionKey: r.question_key,
      conditionField: r.condition_field,
      conditionOperator: r.condition_operator,
      conditionValue: r.condition_value,
      nextQuestionKey: r.next_question_key,
      priority: r.priority,
      isActive: Boolean(r.is_active),
    }));
  },

  async getPublicBundle() {
    const [config, questions, rules, siteSettings] = await Promise.all([
      this.getConfig(),
      this.listQuestions(true),
      this.listRules(true),
      cmsService.getSettings().catch(() => null),
    ]);

    return {
      isEnabled: config.isEnabled,
      botName: config.botName,
      companyName: siteSettings?.companyName ?? 'MyTownMap Private Realty',
      welcomeMessage: config.welcomeMessage,
      privacyNotice: config.privacyNotice,
      whatsappEnabled: config.whatsappEnabled,
      whatsappNumber: siteSettings?.whatsappNumber ?? '919820012345',
      budgetRanges: config.budgetRanges,
      locations: config.locations,
      timeSlots: config.timeSlots,
      questions,
      rules,
    };
  },

  async updateConfig(patch: Partial<ChatbotConfig>): Promise<ChatbotConfig> {
    const current = await this.getConfig();
    const next: ChatbotConfig = {
      isEnabled: patch.isEnabled ?? current.isEnabled,
      botName: patch.botName ?? current.botName,
      welcomeMessage: patch.welcomeMessage ?? current.welcomeMessage,
      privacyNotice: patch.privacyNotice ?? current.privacyNotice,
      whatsappEnabled: patch.whatsappEnabled ?? current.whatsappEnabled,
      autoAssignAgent: patch.autoAssignAgent ?? current.autoAssignAgent,
      defaultAgentId:
        patch.defaultAgentId !== undefined ? patch.defaultAgentId : current.defaultAgentId,
      scoringRules: patch.scoringRules ?? current.scoringRules,
      budgetRanges: patch.budgetRanges ?? current.budgetRanges,
      locations: patch.locations ?? current.locations,
      timeSlots: patch.timeSlots ?? current.timeSlots,
    };

    await dbPool.execute(
      `INSERT INTO chatbot_configs (
        id, is_enabled, bot_name, welcome_message, privacy_notice,
        whatsapp_enabled, auto_assign_agent, default_agent_id,
        scoring_rules_json, budget_ranges_json, locations_json, time_slots_json
      ) VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE
        is_enabled = VALUES(is_enabled),
        bot_name = VALUES(bot_name),
        welcome_message = VALUES(welcome_message),
        privacy_notice = VALUES(privacy_notice),
        whatsapp_enabled = VALUES(whatsapp_enabled),
        auto_assign_agent = VALUES(auto_assign_agent),
        default_agent_id = VALUES(default_agent_id),
        scoring_rules_json = VALUES(scoring_rules_json),
        budget_ranges_json = VALUES(budget_ranges_json),
        locations_json = VALUES(locations_json),
        time_slots_json = VALUES(time_slots_json)`,
      [
        next.isEnabled ? 1 : 0,
        next.botName,
        next.welcomeMessage,
        next.privacyNotice,
        next.whatsappEnabled ? 1 : 0,
        next.autoAssignAgent ? 1 : 0,
        next.defaultAgentId,
        JSON.stringify(next.scoringRules),
        JSON.stringify(next.budgetRanges),
        JSON.stringify(next.locations),
        JSON.stringify(next.timeSlots),
      ],
    );

    return this.getConfig();
  },

  async createQuestion(input: {
    questionKey: string;
    promptText: string;
    stepOrder: number;
    inputType: ChatbotQuestion['inputType'];
    isRequired: boolean;
    isActive: boolean;
    appliesTo: string;
  }) {
    const [res] = await dbPool.execute<ResultSetHeader>(
      `INSERT INTO chatbot_questions (question_key, prompt_text, step_order, input_type, is_required, is_active, applies_to)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        input.questionKey,
        input.promptText,
        input.stepOrder,
        input.inputType,
        input.isRequired ? 1 : 0,
        input.isActive ? 1 : 0,
        input.appliesTo,
      ],
    );
    return { id: res.insertId, ...input, options: [] };
  },

  async updateQuestion(
    id: number,
    input: Partial<{
      questionKey: string;
      promptText: string;
      stepOrder: number;
      inputType: ChatbotQuestion['inputType'];
      isRequired: boolean;
      isActive: boolean;
      appliesTo: string;
    }>,
  ) {
    const fields: string[] = [];
    const values: (string | number)[] = [];
    if (input.questionKey !== undefined) {
      fields.push('question_key = ?');
      values.push(input.questionKey);
    }
    if (input.promptText !== undefined) {
      fields.push('prompt_text = ?');
      values.push(input.promptText);
    }
    if (input.stepOrder !== undefined) {
      fields.push('step_order = ?');
      values.push(input.stepOrder);
    }
    if (input.inputType !== undefined) {
      fields.push('input_type = ?');
      values.push(input.inputType);
    }
    if (input.isRequired !== undefined) {
      fields.push('is_required = ?');
      values.push(input.isRequired ? 1 : 0);
    }
    if (input.isActive !== undefined) {
      fields.push('is_active = ?');
      values.push(input.isActive ? 1 : 0);
    }
    if (input.appliesTo !== undefined) {
      fields.push('applies_to = ?');
      values.push(input.appliesTo);
    }
    values.push(id);
    const [res] = await dbPool.execute<ResultSetHeader>(
      `UPDATE chatbot_questions SET ${fields.join(', ')} WHERE id = ?`,
      values,
    );
    if (res.affectedRows === 0) throw AppError.notFound('Question not found');
    return { id, ...input };
  },

  async deleteQuestion(id: number) {
    const [res] = await dbPool.execute<ResultSetHeader>(
      'DELETE FROM chatbot_questions WHERE id = ?',
      [id],
    );
    if (res.affectedRows === 0) throw AppError.notFound('Question not found');
  },

  async createOption(
    questionId: number,
    input: {
      label: string;
      value: string;
      description?: string | null;
      displayOrder: number;
      isActive: boolean;
    },
  ) {
    const [res] = await dbPool.execute<ResultSetHeader>(
      `INSERT INTO chatbot_options (question_id, label, value, description, display_order, is_active)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        questionId,
        input.label,
        input.value,
        input.description ?? null,
        input.displayOrder,
        input.isActive ? 1 : 0,
      ],
    );
    return { id: res.insertId, questionId, ...input };
  },

  async deleteOption(optionId: number) {
    const [res] = await dbPool.execute<ResultSetHeader>('DELETE FROM chatbot_options WHERE id = ?', [
      optionId,
    ]);
    if (res.affectedRows === 0) throw AppError.notFound('Option not found');
  },

  async createRule(input: {
    questionKey: string;
    conditionField: string;
    conditionOperator: ChatbotRule['conditionOperator'];
    conditionValue: string;
    nextQuestionKey: string;
    priority: number;
    isActive: boolean;
  }) {
    const [res] = await dbPool.execute<ResultSetHeader>(
      `INSERT INTO chatbot_rules (question_key, condition_field, condition_operator, condition_value, next_question_key, priority, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        input.questionKey,
        input.conditionField,
        input.conditionOperator,
        input.conditionValue,
        input.nextQuestionKey,
        input.priority,
        input.isActive ? 1 : 0,
      ],
    );
    return { id: res.insertId, ...input };
  },

  async deleteRule(ruleId: number) {
    const [res] = await dbPool.execute<ResultSetHeader>('DELETE FROM chatbot_rules WHERE id = ?', [
      ruleId,
    ]);
    if (res.affectedRows === 0) throw AppError.notFound('Rule not found');
  },
};
