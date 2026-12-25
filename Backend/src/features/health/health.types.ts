export interface HealthStatus {
  status: 'ok' | 'degraded';
  timestamp: string;
  uptimeSeconds: number;
  environment: string;
  services: {
    api: 'up';
    database: {
      status: 'up' | 'down';
      latencyMs: number | null;
      message?: string;
    };
  };
}
