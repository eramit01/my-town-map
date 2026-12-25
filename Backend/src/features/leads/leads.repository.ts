import type { ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { dbPool } from '../../config/database.js';
import type {
  CreateLeadInput,
  Lead,
  LeadActivity,
  LeadActivityRow,
  LeadRow,
  UpdateLeadInput,
} from './leads.types.js';

interface CountRow extends RowDataPacket {
  total: number;
}

function toIso(val: Date | string | null): string | null {
  if (!val) return null;
  const d = val instanceof Date ? val : new Date(val);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

function toMysqlDateTime(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString().slice(0, 19).replace('T', ' ');
}

function mapRow(row: LeadRow): Lead {
  return {
    id: row.id,
    propertyId: row.property_id,
    propertyTitle: row.property_title ?? null,
    propertySlug: row.property_slug ?? null,
    customerUserId: row.customer_user_id,
    assignedAgentId: row.assigned_agent_id,
    assignedAgentName: row.assigned_agent_name ?? null,
    name: row.name,
    phone: row.phone,
    email: row.email,
    budget: row.budget ?? null,
    preferredLocation: row.preferred_location ?? null,
    requirement: row.requirement ?? null,
    propertyCategory: row.property_category ?? null,
    propertyType: row.property_type ?? null,
    configuration: row.configuration ?? null,
    propertyStatus: row.property_status ?? null,
    purpose: row.purpose ?? null,
    timeline: row.timeline ?? null,
    financing: row.financing ?? null,
    siteVisitRequested: Boolean(row.site_visit_requested),
    leadScore: row.lead_score !== undefined && row.lead_score !== null ? Number(row.lead_score) : null,
    leadPriorityTier: row.lead_priority_tier ?? null,
    chatbotSessionId: row.chatbot_session_id ?? null,
    consentRecorded: Boolean(row.consent_recorded),
    preferredContactMethod: row.preferred_contact_method ?? null,
    message: row.message,
    source: row.source,
    status: row.status,
    priority: row.priority ?? 'medium',
    preferredVisitDate: toIso(row.preferred_visit_date),
    followUpDate: toIso(row.follow_up_date),
    notes: row.notes,
    duplicateCount: Number(row.duplicate_count ?? 0),
    createdAt: toIso(row.created_at) ?? new Date().toISOString(),
    updatedAt: toIso(row.updated_at) ?? new Date().toISOString(),
  };
}

function mapActivity(row: LeadActivityRow): LeadActivity {
  return {
    id: row.id,
    leadId: row.lead_id,
    actorUserId: row.actor_user_id,
    actorName: row.actor_name,
    action: row.action,
    note: row.note,
    createdAt: toIso(row.created_at) ?? new Date().toISOString(),
  };
}

const LEAD_SELECT = `
  SELECT l.*,
         p.title AS property_title,
         p.slug AS property_slug,
         a.name AS assigned_agent_name,
         (
           SELECT COUNT(*)
           FROM leads dup
           WHERE dup.id <> l.id
             AND RIGHT(REPLACE(REPLACE(REPLACE(dup.phone, ' ', ''), '-', ''), '+', ''), 10)
               = RIGHT(REPLACE(REPLACE(REPLACE(l.phone, ' ', ''), '-', ''), '+', ''), 10)
         ) AS duplicate_count
  FROM leads l
  LEFT JOIN properties p ON p.id = l.property_id
  LEFT JOIN agents a ON a.id = l.assigned_agent_id
`;

export const leadsRepository = {
  async create(
    input: CreateLeadInput & {
      customerUserId: number | null;
      assignedAgentId: number | null;
      actorName?: string;
      actorUserId?: number | null;
    },
  ): Promise<Lead> {
    const initialStatus =
      input.status ?? (input.source === 'site_visit' ? 'site_visit_scheduled' : 'new');
    const [res] = await dbPool.execute<ResultSetHeader>(
      `INSERT INTO leads
        (property_id, customer_user_id, assigned_agent_id, name, phone, email, budget, preferred_location, message, source, status, priority, preferred_visit_date, follow_up_date, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        input.propertyId ?? null,
        input.customerUserId,
        input.assignedAgentId,
        input.name,
        input.phone,
        input.email ?? null,
        input.budget ?? null,
        input.preferredLocation ?? null,
        input.message ?? null,
        input.source,
        initialStatus,
        input.priority ?? 'medium',
        toMysqlDateTime(input.preferredVisitDate),
        toMysqlDateTime(input.followUpDate),
        input.notes ?? null,
      ],
    );

    const leadId = res.insertId;
    await dbPool.execute(
      `INSERT INTO lead_activities (lead_id, actor_user_id, actor_name, action, note)
       VALUES (?, ?, ?, ?, ?)`,
      [
        leadId,
        input.actorUserId ?? input.customerUserId,
        input.actorName ?? input.name,
        input.source === 'manual'
          ? 'Manual lead added'
          : input.source === 'site_visit'
            ? 'Site visit requested'
            : 'Inquiry submitted',
        input.message ?? input.notes ?? null,
      ],
    );

    const created = await this.findById(leadId);
    if (!created) throw new Error('Failed to load created lead');
    return created;
  },

  async list(filters: {
    search?: string;
    status?: string;
    source?: string;
    priority?: string;
    agentId?: number;
    customerUserId?: number;
    page: number;
    limit: number;
  }): Promise<{ items: Lead[]; total: number }> {
    const conds: string[] = [];
    const params: (string | number)[] = [];

    if (filters.status && filters.status !== 'all') {
      conds.push('l.status = ?');
      params.push(filters.status);
    }
    if (filters.source && filters.source !== 'all') {
      conds.push('l.source = ?');
      params.push(filters.source);
    }
    if (filters.priority && filters.priority !== 'all') {
      conds.push('l.priority = ?');
      params.push(filters.priority);
    }
    if (filters.agentId !== undefined) {
      conds.push('l.assigned_agent_id = ?');
      params.push(filters.agentId);
    }
    if (filters.customerUserId !== undefined) {
      conds.push('l.customer_user_id = ?');
      params.push(filters.customerUserId);
    }
    if (filters.search) {
      const term = `%${filters.search}%`;
      conds.push(
        '(l.name LIKE ? OR l.phone LIKE ? OR l.email LIKE ? OR l.preferred_location LIKE ? OR p.title LIKE ?)',
      );
      params.push(term, term, term, term, term);
    }

    const where = conds.length > 0 ? `WHERE ${conds.join(' AND ')}` : '';
    const offset = (filters.page - 1) * filters.limit;

    const [countRows] = await dbPool.query<CountRow[]>(
      `SELECT COUNT(*) AS total FROM leads l LEFT JOIN properties p ON p.id = l.property_id ${where}`,
      params,
    );
    const total = Number(countRows[0]?.total ?? 0);

    const [rows] = await dbPool.query<LeadRow[]>(
      `${LEAD_SELECT} ${where} ORDER BY l.created_at DESC LIMIT ? OFFSET ?`,
      [...params, filters.limit, offset],
    );

    return { items: rows.map(mapRow), total };
  },

  async findById(id: number): Promise<Lead | null> {
    const [rows] = await dbPool.query<LeadRow[]>(`${LEAD_SELECT} WHERE l.id = ? LIMIT 1`, [id]);
    const row = rows[0];
    if (!row) return null;

    const [actRows] = await dbPool.query<LeadActivityRow[]>(
      `SELECT id, lead_id, actor_user_id, actor_name, action, note, created_at
       FROM lead_activities
       WHERE lead_id = ?
       ORDER BY created_at DESC, id DESC`,
      [id],
    );

    return {
      ...mapRow(row),
      activities: actRows.map(mapActivity),
    };
  },

  async update(
    id: number,
    input: UpdateLeadInput,
    actor: { id: number; name: string },
  ): Promise<Lead | null> {
    const fields: string[] = [];
    const values: (string | number | null)[] = [];
    const auditParts: string[] = [];

    if (input.status !== undefined) {
      fields.push('status = ?');
      values.push(input.status);
      auditParts.push(`Status → ${input.status.replace(/_/g, ' ')}`);
    }
    if (input.priority !== undefined) {
      fields.push('priority = ?');
      values.push(input.priority);
      auditParts.push(`Priority → ${input.priority}`);
    }
    if (input.budget !== undefined) {
      fields.push('budget = ?');
      values.push(input.budget);
      auditParts.push('Budget updated');
    }
    if (input.preferredLocation !== undefined) {
      fields.push('preferred_location = ?');
      values.push(input.preferredLocation);
      auditParts.push('Preferred location updated');
    }
    if (input.assignedAgentId !== undefined) {
      fields.push('assigned_agent_id = ?');
      values.push(input.assignedAgentId);
      auditParts.push(
        input.assignedAgentId ? `Assigned to agent #${input.assignedAgentId}` : 'Unassigned agent',
      );
    }
    if (input.followUpDate !== undefined) {
      fields.push('follow_up_date = ?');
      values.push(toMysqlDateTime(input.followUpDate));
      auditParts.push('Follow-up date updated');
    }
    if (input.notes !== undefined) {
      fields.push('notes = ?');
      values.push(input.notes);
      auditParts.push('Notes updated');
    }

    if (fields.length > 0) {
      values.push(id);
      const [res] = await dbPool.execute<ResultSetHeader>(
        `UPDATE leads SET ${fields.join(', ')} WHERE id = ?`,
        values,
      );
      if (res.affectedRows === 0) return null;

      await dbPool.execute(
        `INSERT INTO lead_activities (lead_id, actor_user_id, actor_name, action, note)
         VALUES (?, ?, ?, ?, ?)`,
        [id, actor.id, actor.name, auditParts.join(' • ') || 'Lead updated', input.notes ?? null],
      );
    }

    return this.findById(id);
  },

  async addActivity(
    leadId: number,
    actor: { id: number; name: string },
    action: string,
    note: string,
  ): Promise<Lead | null> {
    await dbPool.execute(
      `INSERT INTO lead_activities (lead_id, actor_user_id, actor_name, action, note)
       VALUES (?, ?, ?, ?, ?)`,
      [leadId, actor.id, actor.name, action, note],
    );
    return this.findById(leadId);
  },

  async remove(id: number): Promise<boolean> {
    const [res] = await dbPool.execute<ResultSetHeader>('DELETE FROM leads WHERE id = ?', [id]);
    return res.affectedRows > 0;
  },
};
