import type { RowDataPacket } from 'mysql2/promise';
import { dbPool } from '../../config/database.js';
import { AppError } from '../../shared/errors/AppError.js';
import { recordAuditLog } from '../../shared/services/audit.service.js';
import type { AuthenticatedUser } from '../../shared/types/express.js';
import { leadsRepository } from './leads.repository.js';
import type { CreateLeadInput, Lead, UpdateLeadInput } from './leads.types.js';

interface IdRow extends RowDataPacket {
  id: number;
  agent_id?: number | null;
}

async function resolveAgentId(userId: number): Promise<number | null> {
  const [rows] = await dbPool.query<IdRow[]>('SELECT id FROM agents WHERE user_id = ? LIMIT 1', [
    userId,
  ]);
  return rows[0]?.id ?? null;
}

function escapeCsvCell(value: string | number | null | undefined): string {
  const raw = value === null || value === undefined ? '' : String(value);
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

export const leadsService = {
  async createPublic(input: CreateLeadInput, user?: AuthenticatedUser): Promise<Lead> {
    let assignedAgentId: number | null = null;
    if (input.propertyId) {
      const [rows] = await dbPool.query<IdRow[]>(
        'SELECT id, agent_id FROM properties WHERE id = ? LIMIT 1',
        [input.propertyId],
      );
      assignedAgentId = rows[0]?.agent_id ?? null;
    }

    return leadsRepository.create({
      ...input,
      customerUserId: user?.id ?? null,
      assignedAgentId,
    });
  },

  async createManual(input: CreateLeadInput, actor: AuthenticatedUser, ip?: string): Promise<Lead> {
    let assignedAgentId = input.assignedAgentId ?? null;
    if (actor.role === 'agent') {
      assignedAgentId = await resolveAgentId(actor.id);
    }

    const created = await leadsRepository.create({
      ...input,
      customerUserId: null,
      assignedAgentId,
      actorName: actor.name,
      actorUserId: actor.id,
    });

    await recordAuditLog({
      actor,
      module: 'leads',
      action: 'manual_create',
      entityType: 'lead',
      entityId: created.id,
      summary: `Manually added lead "${created.name}" (${created.source})`,
      ipAddress: ip,
    });

    return created;
  },

  async listForCustomer(userId: number) {
    const { items, total } = await leadsRepository.list({
      customerUserId: userId,
      page: 1,
      limit: 50,
    });
    return { items, total };
  },

  async listForStaff(
    filters: {
      search?: string;
      status?: string;
      source?: string;
      priority?: string;
      agentId?: number;
      page: number;
      limit: number;
    },
    actor: AuthenticatedUser,
  ) {
    let agentId = filters.agentId;
    if (actor.role === 'agent') {
      const ownId = await resolveAgentId(actor.id);
      if (!ownId) {
        return { items: [], total: 0, page: filters.page, limit: filters.limit, totalPages: 1 };
      }
      agentId = ownId;
    }

    const { items, total } = await leadsRepository.list({ ...filters, agentId });
    return {
      items,
      total,
      page: filters.page,
      limit: filters.limit,
      totalPages: Math.max(1, Math.ceil(total / filters.limit)),
    };
  },

  async exportCsv(
    filters: { search?: string; status?: string; source?: string; priority?: string; agentId?: number },
    actor: AuthenticatedUser,
    ip?: string,
  ): Promise<string> {
    const { items } = await this.listForStaff({ ...filters, page: 1, limit: 2000 }, actor);

    await recordAuditLog({
      actor,
      module: 'leads',
      action: 'export_csv',
      entityType: 'lead',
      summary: `Exported ${items.length} leads to CSV`,
      ipAddress: ip,
    });

    const headers = [
      'ID',
      'Name',
      'Phone',
      'Email',
      'Budget',
      'Preferred Location',
      'Property',
      'Source',
      'Status',
      'Priority',
      'Assigned Agent',
      'Follow-Up Date',
      'Enquiry Date',
      'Notes',
    ];

    const lines = [
      headers.map(escapeCsvCell).join(','),
      ...items.map((l) =>
        [
          l.id,
          l.name,
          l.phone,
          l.email,
          l.budget,
          l.preferredLocation,
          l.propertyTitle,
          l.source,
          l.status,
          l.priority,
          l.assignedAgentName,
          l.followUpDate,
          l.createdAt,
          l.notes,
        ]
          .map(escapeCsvCell)
          .join(','),
      ),
    ];

    return lines.join('\r\n');
  },

  async getById(id: number, actor: AuthenticatedUser): Promise<Lead> {
    const lead = await leadsRepository.findById(id);
    if (!lead) throw AppError.notFound(`Lead #${id} not found`);

    if (actor.role === 'agent') {
      const ownId = await resolveAgentId(actor.id);
      if (!ownId || lead.assignedAgentId !== ownId) {
        throw AppError.forbidden('Agents can only access leads assigned to them');
      }
    }
    return lead;
  },

  async update(
    id: number,
    input: UpdateLeadInput,
    actor: AuthenticatedUser,
    ip?: string,
  ): Promise<Lead> {
    await this.getById(id, actor);
    const updated = await leadsRepository.update(id, input, { id: actor.id, name: actor.name });
    if (!updated) throw AppError.notFound(`Lead #${id} not found`);

    await recordAuditLog({
      actor,
      module: 'leads',
      action: 'update',
      entityType: 'lead',
      entityId: id,
      summary: `Updated lead "${updated.name}" (${updated.status})`,
      ipAddress: ip,
    });

    return updated;
  },

  async addActivity(
    id: number,
    action: string,
    note: string,
    actor: AuthenticatedUser,
  ): Promise<Lead> {
    await this.getById(id, actor);
    const updated = await leadsRepository.addActivity(id, { id: actor.id, name: actor.name }, action, note);
    if (!updated) throw AppError.notFound(`Lead #${id} not found`);
    return updated;
  },

  async remove(id: number, actor: AuthenticatedUser, ip?: string): Promise<void> {
    const existing = await leadsRepository.findById(id);
    const deleted = await leadsRepository.remove(id);
    if (!deleted) throw AppError.notFound(`Lead #${id} not found`);

    await recordAuditLog({
      actor,
      module: 'leads',
      action: 'delete',
      entityType: 'lead',
      entityId: id,
      summary: `Deleted lead "${existing?.name ?? id}"`,
      ipAddress: ip,
    });
  },
};
