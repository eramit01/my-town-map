import type { Request, Response } from 'express';
import { sendSuccess } from '../../shared/utils/apiResponse.js';
import { leadsService } from './leads.service.js';
import type { CreateLeadInput, UpdateLeadInput } from './leads.types.js';

function parseLeadQuery(req: Request) {
  const q = req.query;
  const str = (k: string) => (typeof q[k] === 'string' && q[k].trim() ? q[k].trim() : undefined);
  const page = Math.max(1, Number(str('page') ?? 1) || 1);
  const limit = Math.min(100, Math.max(1, Number(str('limit') ?? 20) || 20));
  const agentIdRaw = str('agentId');
  const agentId = agentIdRaw ? Number(agentIdRaw) : undefined;
  return {
    search: str('search'),
    status: str('status'),
    source: str('source'),
    priority: str('priority'),
    agentId: agentId && !Number.isNaN(agentId) ? agentId : undefined,
    page,
    limit,
  };
}

export const leadsController = {
  async create(req: Request, res: Response): Promise<void> {
    const created = await leadsService.createPublic(req.body as CreateLeadInput, req.user);
    sendSuccess(res, created, {
      statusCode: 201,
      message: 'Your inquiry has been submitted. Our advisor will reach out shortly.',
    });
  },

  async createManual(req: Request, res: Response): Promise<void> {
    const created = await leadsService.createManual(req.body as CreateLeadInput, req.user!, req.ip);
    sendSuccess(res, created, {
      statusCode: 201,
      message: 'Lead added to CRM',
    });
  },

  async listMine(req: Request, res: Response): Promise<void> {
    const data = await leadsService.listForCustomer(req.user!.id);
    sendSuccess(res, data);
  },

  async listStaff(req: Request, res: Response): Promise<void> {
    const data = await leadsService.listForStaff(parseLeadQuery(req), req.user!);
    sendSuccess(res, data);
  },

  async exportCsv(req: Request, res: Response): Promise<void> {
    const filters = parseLeadQuery(req);
    const csv = await leadsService.exportCsv(filters, req.user!, req.ip);
    const stamp = new Date().toISOString().slice(0, 10);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="mytownmap-leads-${stamp}.csv"`);
    res.status(200).send(csv);
  },

  async getById(req: Request, res: Response): Promise<void> {
    const lead = await leadsService.getById(Number(req.params.id), req.user!);
    sendSuccess(res, lead);
  },

  async update(req: Request, res: Response): Promise<void> {
    const updated = await leadsService.update(
      Number(req.params.id),
      req.body as UpdateLeadInput,
      req.user!,
      req.ip,
    );
    sendSuccess(res, updated, { message: 'Lead updated successfully' });
  },

  async addActivity(req: Request, res: Response): Promise<void> {
    const { action, note } = req.body as { action: string; note: string };
    const updated = await leadsService.addActivity(Number(req.params.id), action, note, req.user!);
    sendSuccess(res, updated, { statusCode: 201, message: 'Activity logged' });
  },

  async remove(req: Request, res: Response): Promise<void> {
    const id = Number(req.params.id);
    await leadsService.remove(id, req.user!, req.ip);
    sendSuccess(res, { id }, { message: 'Lead deleted' });
  },
};
