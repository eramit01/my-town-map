import type { Request, Response } from 'express';
import { sendSuccess } from '../../shared/utils/apiResponse.js';
import { heroService } from './hero.service.js';
import type { UpdateHeroConfigInput } from './hero.types.js';

export const heroController = {
  async getConfig(_req: Request, res: Response): Promise<void> {
    const config = await heroService.getConfig();
    sendSuccess(res, config);
  },

  async updateConfig(req: Request, res: Response): Promise<void> {
    const payload = req.body as UpdateHeroConfigInput;
    const updated = await heroService.updateConfig(payload);
    sendSuccess(res, updated, {
      message: 'Hero section updated successfully',
    });
  },

  async resetConfig(_req: Request, res: Response): Promise<void> {
    const reset = await heroService.resetToDefault();
    sendSuccess(res, reset, {
      message: 'Hero section restored to default settings',
    });
  },
};
