import { env } from '../../config/env.js';
import { healthRepository } from './health.repository.js';
import type { HealthStatus } from './health.types.js';

export const healthService = {
  async getStatus(): Promise<HealthStatus> {
    const db = await healthRepository.pingDatabase();

    return {
      status: db.connected ? 'ok' : 'degraded',
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.floor(process.uptime()),
      environment: env.NODE_ENV,
      services: {
        api: 'up',
        database: {
          status: db.connected ? 'up' : 'down',
          latencyMs: db.latencyMs,
          ...(db.error && env.NODE_ENV !== 'production' ? { message: db.error } : {}),
        },
      },
    };
  },
};
