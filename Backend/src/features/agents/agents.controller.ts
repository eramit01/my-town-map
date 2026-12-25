import type { Request, Response } from 'express';
import { sendSuccess } from '../../shared/utils/apiResponse.js';
import { agentsService } from './agents.service.js';
import type { AgentInput } from './agents.types.js';

export const agentsController = {
  async listPublic(_req: Request, res: Response): Promise<void> {
    const agents = await agentsService.listPublic();
    sendSuccess(res, agents, { meta: { total: agents.length } });
  },

  async listAdmin(_req: Request, res: Response): Promise<void> {
    const agents = await agentsService.listAdmin();
    sendSuccess(res, agents, { meta: { total: agents.length } });
  },

  async getBySlug(req: Request, res: Response): Promise<void> {
    const data = await agentsService.getBySlug(String(req.params.slug ?? ''));
    sendSuccess(res, data);
  },

  async create(req: Request, res: Response): Promise<void> {
    const created = await agentsService.create(req.body as AgentInput);
    sendSuccess(res, created, { statusCode: 201, message: 'Agent created successfully' });
  },

  async update(req: Request, res: Response): Promise<void> {
    const updated = await agentsService.update(Number(req.params.id), req.body as Partial<AgentInput>);
    sendSuccess(res, updated, { message: 'Agent updated successfully' });
  },

  async toggleActive(req: Request, res: Response): Promise<void> {
    const { isActive } = req.body as { isActive: boolean };
    const updated = await agentsService.toggleActive(Number(req.params.id), isActive);
    sendSuccess(res, updated, { message: `Agent ${updated.isActive ? 'activated' : 'deactivated'}` });
  },

  async remove(req: Request, res: Response): Promise<void> {
    const id = Number(req.params.id);
    await agentsService.remove(id);
    sendSuccess(res, { id }, { message: 'Agent deleted successfully' });
  },
};
