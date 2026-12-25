import type { Request, Response } from 'express';
import { sendSuccess } from '../../shared/utils/apiResponse.js';
import { healthService } from './health.service.js';

export const healthController = {
  async check(_req: Request, res: Response): Promise<void> {
    const status = await healthService.getStatus();
    sendSuccess(res, status, {
      statusCode: 200,
      message: status.status === 'ok' ? 'All services operational' : 'API is running; database unavailable',
    });
  },
};
