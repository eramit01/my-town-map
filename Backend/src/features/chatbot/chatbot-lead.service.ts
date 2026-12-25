import type { ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { dbPool } from '../../config/database.js';
import { AppError } from '../../shared/errors/AppError.js';
import { chatbotRulesService } from './chatbot-rules.service.js';
import { calculateLeadScore } from './chatbot-scoring.service.js';
import type { ChatbotAnswers, ChatTurnInput } from './chatbot.types.js';

interface SessionRow extends RowDataPacket {
  id: number;
  session_uuid: string;
  current_step: string;
  status: 'active' | 'completed' | 'abandoned';
  answers_json: string | ChatbotAnswers;
  matched_property_ids_json: string | number[] | null;
  lead_id: number | null;
  created_at: Date | string;
  updated_at: Date | string;
}

interface AgentPickRow extends RowDataPacket {
  id: number;
  name: string;
}

interface CountRow extends RowDataPacket {
  total: number;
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

function toIso(val: Date | string): string {
  const d = val instanceof Date ? val : new Date(val);
  return Number.isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
}

function buildLocationText(answers: ChatbotAnswers): string | null {
  const locs = [
    ...(answers.locations ?? []).filter((l) => l && l !== 'Other'),
    ...(answers.customLocation?.trim() ? [answers.customLocation.trim()] : []),
  ];
  if (locs.length === 0 && answers.cities?.length) return answers.cities.join(', ');
  return locs.length > 0 ? locs.join(', ').slice(0, 120) : null;
}

function buildRequirementText(answers: ChatbotAnswers): string {
  if (answers.requirement === 'commercial') {
    return answers.commercialIntent === 'rent_commercial' ? 'Rent Commercial' : 'Buy Commercial';
  }
  return answers.requirement === 'rent' ? 'Rent' : 'Buy';
}

export const chatbotLeadService = {
  async upsertSession(input: {
    sessionUuid: string;
    currentStep: string;
    status: 'active' | 'completed' | 'abandoned';
    answers: ChatbotAnswers;
    questionKey?: string;
    questionText?: string;
    answerText?: string;
  }): Promise<{ sessionId: number; sessionUuid: string }> {
    await dbPool.execute(
      `INSERT INTO chatbot_sessions (session_uuid, current_step, status, answers_json)
       VALUES (?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         current_step = VALUES(current_step),
         status = CASE WHEN status = 'completed' THEN 'completed' ELSE VALUES(status) END,
         answers_json = VALUES(answers_json)`,
      [input.sessionUuid, input.currentStep, input.status, JSON.stringify(input.answers)],
    );

    const [rows] = await dbPool.query<SessionRow[]>(
      'SELECT id FROM chatbot_sessions WHERE session_uuid = ? LIMIT 1',
      [input.sessionUuid],
    );
    const sessionId = rows[0]?.id;
    if (!sessionId) throw new Error('Failed to load chatbot session');

    if (input.questionKey && input.answerText) {
      await dbPool.execute(
        `INSERT INTO chatbot_answers (session_id, question_key, question_text, answer_text, answer_json)
         VALUES (?, ?, ?, ?, ?)`,
        [
          sessionId,
          input.questionKey,
          (input.questionText || input.questionKey).slice(0, 400),
          input.answerText.slice(0, 500),
          JSON.stringify(input.answers),
        ],
      );
    }

    return { sessionId, sessionUuid: input.sessionUuid };
  },

  async pickAssignedAgent(
    defaultAgentId: number | null,
    autoAssign: boolean,
  ): Promise<{ id: number; name: string } | null> {
    if (defaultAgentId) {
      const [rows] = await dbPool.query<AgentPickRow[]>(
        'SELECT id, name FROM agents WHERE id = ? AND is_active = 1 LIMIT 1',
        [defaultAgentId],
      );
      if (rows[0]) return { id: rows[0].id, name: rows[0].name };
    }
    if (!autoAssign) return null;

    // Least-loaded active agent round-robin assignment
    const [rows] = await dbPool.query<AgentPickRow[]>(
      `SELECT a.id, a.name
       FROM agents a
       LEFT JOIN leads l ON l.assigned_agent_id = a.id
       WHERE a.is_active = 1
       GROUP BY a.id, a.name
       ORDER BY COUNT(l.id) ASC, a.id ASC
       LIMIT 1`,
    );
    return rows[0] ? { id: rows[0].id, name: rows[0].name } : null;
  },

  async submitLead(input: {
    sessionUuid: string;
    fullName: string;
    phone: string;
    email: string | null;
    preferredContactMethod: 'whatsapp' | 'phone';
    consentAccepted: boolean;
    answers: ChatbotAnswers;
    matchedPropertyIds: number[];
    budgetMatchedInventory: boolean;
    transcript: ChatTurnInput[];
  }) {
    // 1. Ensure session exists and check duplicate submission for this exact sessionUuid
    const { sessionId } = await this.upsertSession({
      sessionUuid: input.sessionUuid,
      currentStep: 'post_action',
      status: 'completed',
      answers: input.answers,
    });

    const [existingSessRows] = await dbPool.query<SessionRow[]>(
      'SELECT lead_id FROM chatbot_sessions WHERE id = ? LIMIT 1',
      [sessionId],
    );
    if (existingSessRows[0]?.lead_id) {
      const existingLeadId = existingSessRows[0].lead_id;
      const [scoreRows] = await dbPool.query<RowDataPacket[]>(
        `SELECT l.lead_score, l.lead_priority_tier, a.name AS agent_name
         FROM leads l
         LEFT JOIN agents a ON a.id = l.assigned_agent_id
         WHERE l.id = ? LIMIT 1`,
        [existingLeadId],
      );
      return {
        leadId: existingLeadId,
        score: Number(scoreRows[0]?.lead_score ?? 50),
        priorityTier: (scoreRows[0]?.lead_priority_tier as 'Hot' | 'Warm' | 'Cold') ?? 'Warm',
        assignedAgentName: scoreRows[0]?.agent_name ? String(scoreRows[0].agent_name) : null,
        alreadySubmitted: true,
      };
    }

    const config = await chatbotRulesService.getConfig();
    const assigned = await this.pickAssignedAgent(config.defaultAgentId, config.autoAssignAgent);

    // 2. Calculate real lead qualification score (configurable rules, no points for missing data)
    const scoreResult = calculateLeadScore({
      answers: input.answers,
      validPhone: true,
      consentAccepted: input.consentAccepted,
      budgetMatchedInventory: input.budgetMatchedInventory,
      siteVisitRequested: false,
      rules: config.scoringRules,
    });

    const requirement = buildRequirementText(input.answers);
    const propertyCategory = input.answers.requirement === 'commercial' ? 'Commercial' : 'Residential';
    const locationText = buildLocationText(input.answers);
    const financingSummary = [input.answers.financing, input.answers.loanApproval]
      .filter(Boolean)
      .join(' — ');
    const primaryPropertyId = input.matchedPropertyIds[0] ?? null;

    const summaryNote = [
      `Chatbot Requirement: ${requirement} (${propertyCategory})`,
      input.answers.propertyType ? `Type: ${input.answers.propertyType}` : null,
      locationText ? `Locations: ${locationText}` : null,
      input.answers.budgetLabel ? `Budget: ${input.answers.budgetLabel}` : null,
      input.answers.configuration ? `Config/Area: ${input.answers.configuration}` : null,
      input.answers.commercialUse ? `Use: ${input.answers.commercialUse}` : null,
      input.answers.purpose ? `Purpose: ${input.answers.purpose}` : null,
      input.answers.propertyStatus ? `Status: ${input.answers.propertyStatus}` : null,
      input.answers.moveInTimeline ? `Move-in: ${input.answers.moveInTimeline}` : null,
      input.answers.timeline ? `Timeline: ${input.answers.timeline}` : null,
      financingSummary ? `Financing: ${financingSummary}` : null,
      input.answers.additionalRequirements?.length
        ? `Extras: ${input.answers.additionalRequirements.join(', ')}`
        : null,
      input.answers.humanHandoff ? 'Requested direct human sales advisor handoff.' : null,
    ]
      .filter(Boolean)
      .join(' | ');

    // 3. Create structured lead in CRM `leads` table
    const [leadRes] = await dbPool.execute<ResultSetHeader>(
      `INSERT INTO leads (
        property_id, assigned_agent_id, name, phone, email, budget, preferred_location,
        requirement, property_category, property_type, budget_min, budget_max,
        configuration, property_status, purpose, timeline, financing,
        site_visit_requested, lead_score, lead_priority_tier, chatbot_session_id,
        consent_recorded, preferred_contact_method, additional_requirements_json,
        message, source, status, priority
      ) VALUES (
        ?, ?, ?, ?, ?, ?, ?,
        ?, ?, ?, ?, ?,
        ?, ?, ?, ?, ?,
        0, ?, ?, ?,
        ?, ?, ?,
        ?, 'website_chatbot', 'new', ?
      )`,
      [
        primaryPropertyId,
        assigned?.id ?? null,
        input.fullName,
        input.phone,
        input.email,
        input.answers.budgetLabel ?? null,
        locationText,
        requirement,
        propertyCategory,
        input.answers.propertyType ?? null,
        input.answers.budgetMin ?? null,
        input.answers.budgetMax ?? null,
        input.answers.configuration ?? null,
        input.answers.propertyStatus ?? input.answers.moveInTimeline ?? null,
        input.answers.purpose ?? null,
        input.answers.timeline ?? input.answers.moveInTimeline ?? null,
        financingSummary || null,
        scoreResult.normalizedScore,
        scoreResult.priorityTier,
        input.sessionUuid,
        input.consentAccepted ? 1 : 0,
        input.preferredContactMethod,
        JSON.stringify(input.answers.additionalRequirements ?? []),
        summaryNote,
        scoreResult.crmPriority,
      ],
    );

    const leadId = leadRes.insertId;

    // 4. Persist score breakdown & link session -> lead
    await dbPool.execute(
      `INSERT INTO chatbot_lead_scores (lead_id, session_id, raw_score, max_score, normalized_score, priority_tier, breakdown_json)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        leadId,
        sessionId,
        scoreResult.rawScore,
        scoreResult.maxScore,
        scoreResult.normalizedScore,
        scoreResult.priorityTier,
        JSON.stringify(scoreResult.breakdown),
      ],
    );

    await dbPool.execute(
      `UPDATE chatbot_sessions
       SET lead_id = ?, status = 'completed', matched_property_ids_json = ?
       WHERE id = ?`,
      [leadId, JSON.stringify(input.matchedPropertyIds), sessionId],
    );

    // 5. Log CRM lead activity
    await dbPool.execute(
      `INSERT INTO lead_activities (lead_id, actor_user_id, actor_name, action, note)
       VALUES (?, NULL, 'Property Assistant Bot', ?, ?)`,
      [
        leadId,
        `Chatbot Lead Qualified (${scoreResult.priorityTier} · ${scoreResult.normalizedScore}/100)`,
        summaryNote,
      ],
    );

    // 6. Store full transcript snapshot if no answers recorded yet
    const [ansCount] = await dbPool.query<CountRow[]>(
      'SELECT COUNT(*) AS total FROM chatbot_answers WHERE session_id = ?',
      [sessionId],
    );
    if (Number(ansCount[0]?.total ?? 0) === 0 && input.transcript.length > 0) {
      for (const turn of input.transcript) {
        if (turn.sender === 'user') {
          await dbPool.execute(
            `INSERT INTO chatbot_answers (session_id, question_key, question_text, answer_text)
             VALUES (?, ?, ?, ?)`,
            [sessionId, turn.stepKey ?? 'chat', turn.stepKey ?? 'User Response', turn.text.slice(0, 500)],
          );
        }
      }
    }

    return {
      leadId,
      score: scoreResult.normalizedScore,
      priorityTier: scoreResult.priorityTier,
      assignedAgentName: assigned?.name ?? null,
    };
  },

  async handlePostAction(
    leadId: number,
    input: {
      sessionUuid: string;
      actionType: 'site_visit' | 'callback' | 'whatsapp';
      propertyId?: number | null;
      propertyTitle?: string | null;
      visitDate?: string | null;
      timeSlot?: string | null;
      callbackTiming?: string | null;
    },
  ) {
    // Verify session owns this lead to prevent tampering
    const [sessRows] = await dbPool.query<SessionRow[]>(
      'SELECT * FROM chatbot_sessions WHERE session_uuid = ? AND lead_id = ? LIMIT 1',
      [input.sessionUuid, leadId],
    );
    const session = sessRows[0];
    if (!session) throw AppError.notFound('Chatbot session not found for this lead');

    const answers = parseJson<ChatbotAnswers>(session.answers_json, {});
    const matchedIds = parseJson<number[]>(session.matched_property_ids_json, []);

    if (input.actionType === 'site_visit') {
      const config = await chatbotRulesService.getConfig();
      const upgraded = calculateLeadScore({
        answers,
        validPhone: true,
        consentAccepted: true,
        budgetMatchedInventory: matchedIds.length > 0 && Boolean(answers.budgetLabel && answers.budgetLabel !== 'Not Decided'),
        siteVisitRequested: true,
        rules: config.scoringRules,
      });

      const visitDateTime = input.visitDate ? `${input.visitDate} 10:00:00` : null;
      await dbPool.execute(
        `UPDATE leads
         SET status = 'site_visit_scheduled',
             site_visit_requested = 1,
             preferred_visit_date = COALESCE(?, preferred_visit_date),
             property_id = COALESCE(?, property_id),
             lead_score = ?,
             lead_priority_tier = ?,
             priority = ?
         WHERE id = ?`,
        [
          visitDateTime,
          input.propertyId ?? null,
          upgraded.normalizedScore,
          upgraded.priorityTier,
          upgraded.crmPriority,
          leadId,
        ],
      );

      await dbPool.execute(
        `UPDATE chatbot_lead_scores
         SET raw_score = ?, normalized_score = ?, priority_tier = ?, breakdown_json = ?
         WHERE lead_id = ?`,
        [
          upgraded.rawScore,
          upgraded.normalizedScore,
          upgraded.priorityTier,
          JSON.stringify(upgraded.breakdown),
          leadId,
        ],
      );

      await dbPool.execute(
        `INSERT INTO lead_activities (lead_id, actor_user_id, actor_name, action, note)
         VALUES (?, NULL, 'Property Assistant Bot', 'Site visit scheduled via Chatbot', ?)`,
        [
          leadId,
          `Property: ${input.propertyTitle || 'Curated Shortlist'} | Date: ${input.visitDate || 'TBD'} | Slot: ${input.timeSlot || 'Any'}`,
        ],
      );

      return {
        updated: true,
        score: upgraded.normalizedScore,
        priorityTier: upgraded.priorityTier,
      };
    }

    if (input.actionType === 'callback') {
      await dbPool.execute(
        `INSERT INTO lead_activities (lead_id, actor_user_id, actor_name, action, note)
         VALUES (?, NULL, 'Property Assistant Bot', 'Callback requested via Chatbot', ?)`,
        [leadId, `Preferred callback timing: ${input.callbackTiming || 'Immediately'}`],
      );
      return { updated: true };
    }

    await dbPool.execute(
      `INSERT INTO lead_activities (lead_id, actor_user_id, actor_name, action, note)
       VALUES (?, NULL, 'Property Assistant Bot', 'Requested WhatsApp details via Chatbot', 'Customer opened WhatsApp details handoff.')`,
      [leadId],
    );
    return { updated: true };
  },

  async getAdminAnalytics() {
    const [
      [totalSessions],
      [completedSessions],
      [chatbotLeads],
      [hotLeads],
      [warmLeads],
      [coldLeads],
      [siteVisits],
      [recentConversations],
    ] = await Promise.all([
      dbPool.query<CountRow[]>('SELECT COUNT(*) AS total FROM chatbot_sessions'),
      dbPool.query<CountRow[]>("SELECT COUNT(*) AS total FROM chatbot_sessions WHERE status = 'completed'"),
      dbPool.query<CountRow[]>("SELECT COUNT(*) AS total FROM leads WHERE source = 'website_chatbot'"),
      dbPool.query<CountRow[]>(
        "SELECT COUNT(*) AS total FROM leads WHERE source = 'website_chatbot' AND lead_priority_tier = 'Hot'",
      ),
      dbPool.query<CountRow[]>(
        "SELECT COUNT(*) AS total FROM leads WHERE source = 'website_chatbot' AND lead_priority_tier = 'Warm'",
      ),
      dbPool.query<CountRow[]>(
        "SELECT COUNT(*) AS total FROM leads WHERE source = 'website_chatbot' AND lead_priority_tier = 'Cold'",
      ),
      dbPool.query<CountRow[]>(
        "SELECT COUNT(*) AS total FROM leads WHERE source = 'website_chatbot' AND site_visit_requested = 1",
      ),
      dbPool.query<RowDataPacket[]>(
        `SELECT s.id, s.session_uuid, s.current_step, s.status, s.answers_json, s.lead_id, s.created_at, s.updated_at,
                l.name AS lead_name, l.phone AS lead_phone, l.lead_score, l.lead_priority_tier,
                l.assigned_agent_id, a.name AS assigned_agent_name
         FROM chatbot_sessions s
         LEFT JOIN leads l ON l.id = s.lead_id
         LEFT JOIN agents a ON a.id = l.assigned_agent_id
         ORDER BY s.updated_at DESC
         LIMIT 50`,
      ),
    ]);

    const sessTotal = Number(totalSessions[0]?.total ?? 0);
    const leadsTotal = Number(chatbotLeads[0]?.total ?? 0);
    const conversionRate =
      sessTotal > 0 ? Math.round((leadsTotal / sessTotal) * 1000) / 10 : 0;

    return {
      metrics: {
        totalSessions: sessTotal,
        completedSessions: Number(completedSessions[0]?.total ?? 0),
        totalChatbotLeads: leadsTotal,
        conversionRate,
        hotLeads: Number(hotLeads[0]?.total ?? 0),
        warmLeads: Number(warmLeads[0]?.total ?? 0),
        coldLeads: Number(coldLeads[0]?.total ?? 0),
        siteVisitsRequested: Number(siteVisits[0]?.total ?? 0),
      },
      conversations: recentConversations.map((r) => ({
        id: Number(r.id),
        sessionUuid: String(r.session_uuid),
        currentStep: String(r.current_step),
        status: String(r.status),
        answers: parseJson<ChatbotAnswers>(r.answers_json, {}),
        leadId: r.lead_id ? Number(r.lead_id) : null,
        leadName: r.lead_name ? String(r.lead_name) : null,
        leadPhone: r.lead_phone ? String(r.lead_phone) : null,
        leadScore: r.lead_score !== null && r.lead_score !== undefined ? Number(r.lead_score) : null,
        leadPriorityTier: r.lead_priority_tier ? String(r.lead_priority_tier) : null,
        assignedAgentId: r.assigned_agent_id ? Number(r.assigned_agent_id) : null,
        assignedAgentName: r.assigned_agent_name ? String(r.assigned_agent_name) : null,
        createdAt: toIso(r.created_at as Date | string),
        updatedAt: toIso(r.updated_at as Date | string),
      })),
    };
  },

  async getConversationDetail(sessionId: number) {
    const [rows] = await dbPool.query<RowDataPacket[]>(
      `SELECT id, question_key, question_text, answer_text, created_at
       FROM chatbot_answers
       WHERE session_id = ?
       ORDER BY id ASC`,
      [sessionId],
    );
    return rows.map((r) => ({
      id: Number(r.id),
      questionKey: String(r.question_key),
      questionText: String(r.question_text),
      answerText: String(r.answer_text),
      createdAt: toIso(r.created_at as Date | string),
    }));
  },
};
