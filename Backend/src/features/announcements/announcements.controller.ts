import type { Request, Response } from 'express';
import { sendSuccess } from '../../shared/utils/apiResponse.js';
import { announcementsService } from './announcements.service.js';
import type {
  CreateAnnouncementInput,
  ReorderAnnouncementItem,
  UpdateAnnouncementInput,
} from './announcements.types.js';

export const announcementsController = {
  async listActive(_req: Request, res: Response): Promise<void> {
    const items = await announcementsService.listActive();
    sendSuccess(res, items, {
      meta: { total: items.length },
    });
  },

  async listAll(_req: Request, res: Response): Promise<void> {
    const items = await announcementsService.listAll();
    sendSuccess(res, items, {
      meta: { total: items.length },
    });
  },

  async getById(req: Request, res: Response): Promise<void> {
    const id = Number(req.params.id);
    const item = await announcementsService.getById(id);
    sendSuccess(res, item);
  },

  async create(req: Request, res: Response): Promise<void> {
    const payload = req.body as CreateAnnouncementInput;
    const created = await announcementsService.create(payload);
    sendSuccess(res, created, {
      statusCode: 201,
      message: 'Announcement created successfully',
    });
  },

  async update(req: Request, res: Response): Promise<void> {
    const id = Number(req.params.id);
    const payload = req.body as UpdateAnnouncementInput;
    const updated = await announcementsService.update(id, payload);
    sendSuccess(res, updated, {
      message: 'Announcement updated successfully',
    });
  },

  async toggleActive(req: Request, res: Response): Promise<void> {
    const id = Number(req.params.id);
    const { isActive } = req.body as { isActive: boolean };
    const updated = await announcementsService.toggleActive(id, isActive);
    sendSuccess(res, updated, {
      message: `Announcement ${updated.isActive ? 'activated' : 'deactivated'}`,
    });
  },

  async reorder(req: Request, res: Response): Promise<void> {
    const { items } = req.body as { items: ReorderAnnouncementItem[] };
    const updatedList = await announcementsService.reorder(items);
    sendSuccess(res, updatedList, {
      message: 'Announcement order updated',
      meta: { total: updatedList.length },
    });
  },

  async remove(req: Request, res: Response): Promise<void> {
    const id = Number(req.params.id);
    await announcementsService.remove(id);
    sendSuccess(res, { id }, {
      message: 'Announcement deleted successfully',
    });
  },
};
