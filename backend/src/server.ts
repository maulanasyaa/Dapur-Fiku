import app from './app.js';
import { env } from './config/env.js';
import { logger } from './config/logger.js';
import { db } from './config/db.js';

const server = app.listen(env.PORT, () => {
  logger.info(`Server listening on port ${env.PORT} (${env.NODE_ENV})`);
});

let shuttingDown = false;

const shutdown = (reason: string, exitCode = 0) => {
  if (shuttingDown) return;
  shuttingDown = true;
  logger.info({ reason }, 'Shutting down...');

  setTimeout(() => {
    logger.error('Forced shutdown');
    process.exit(1);
  }, 10_000).unref();

  server.close(async () => {
    try {
      await db.$disconnect();
    } finally {
      process.exit(exitCode);
    }
  });
};

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('unhandledRejection', (err) => {
  logger.fatal({ err }, 'unhandledRejection');
  shutdown('unhandledRejection', 1);
});
process.on('uncaughtException', (err) => {
  logger.fatal({ err }, 'uncaughtException');
  shutdown('uncaughtException', 1);
});
