import mysql from 'mysql2/promise';
import { env } from './env.js';

export const dbPool = mysql.createPool({
  host: env.DB_HOST,
  port: env.DB_PORT,
  user: env.DB_USER,
  password: env.DB_PASSWORD,
  database: env.DB_NAME,
  waitForConnections: true,
  connectionLimit: env.DB_CONNECTION_LIMIT,
  queueLimit: 0,
  enableKeepAlive: true,
  keepAliveInitialDelay: 10_000,
  connectTimeout: 5_000,
  timezone: 'Z',
});

export interface DatabaseHealth {
  connected: boolean;
  latencyMs: number | null;
  error?: string;
}

export async function checkDatabaseConnection(): Promise<DatabaseHealth> {
  const start = performance.now();
  try {
    const connection = await dbPool.getConnection();
    try {
      await connection.ping();
      const latencyMs = Math.round((performance.now() - start) * 100) / 100;
      return { connected: true, latencyMs };
    } finally {
      connection.release();
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown database error';
    return { connected: false, latencyMs: null, error: message };
  }
}

export async function closeDatabasePool(): Promise<void> {
  await dbPool.end();
}
