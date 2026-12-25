import type { Server } from 'node:http';
import { createApp } from './app.js';
import { checkDatabaseConnection, closeDatabasePool } from './config/database.js';
import { env } from './config/env.js';
import { logger } from './shared/utils/logger.js';

async function bootstrap(): Promise<void> {
  const app = createApp();

  const dbStatus = await checkDatabaseConnection();
  if (dbStatus.connected) {
    logger.info({ latencyMs: dbStatus.latencyMs }, 'MySQL connection pool ready');
  } else {
    logger.warn(
      { error: dbStatus.error },
      'MySQL is not reachable yet — server will still start and report degraded health',
    );
  }

  const server: Server = app.listen(env.PORT, () => {
    logger.info(
      { port: env.PORT, env: env.NODE_ENV },
      `Backend server running on http://localhost:${env.PORT}`,
    );
  });

  let isShuttingDown = false;

  const shutdown = (signal: string) => {
    if (isShuttingDown) return;
    isShuttingDown = true;
    logger.info({ signal }, 'Received shutdown signal, closing resources...');

    server.close(async (serverErr) => {
      if (serverErr) {
        logger.error({ err: serverErr }, 'Error closing HTTP server');
      }

      try {
        await closeDatabasePool();
        logger.info('MySQL pool closed cleanly');
        process.exit(serverErr ? 1 : 0);
      } catch (dbErr) {
        logger.error({ err: dbErr }, 'Error closing MySQL pool');
        process.exit(1);
      }
    });

    setTimeout(() => {
      logger.error('Forced shutdown after timeout');
      process.exit(1);
    }, 10_000).unref();
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('unhandledRejection', (reason) => {
    logger.error({ err: reason }, 'Unhandled promise rejection');
  });
  process.on('uncaughtException', (err) => {
    logger.fatal({ err }, 'Uncaught exception');
    shutdown('uncaughtException');
  });
}

bootstrap().catch((err: unknown) => {
  logger.fatal({ err }, 'Failed to start server');
  process.exit(1);
});
