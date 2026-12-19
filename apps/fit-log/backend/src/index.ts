import { createDatabase } from '@jrposada/backend-core/data/database';
import { createJobsManager } from '@jrposada/backend-core/jobs/jobs-manager';
import type { Lifecycle } from '@jrposada/backend-core/lifecycle';
import Logger from '@jrposada/backend-core/logger';
import dotenv from 'dotenv';

import { createServer } from './api/server.ts';
import { registerQueues, registerWorkers } from './jobs/registry.ts';

dotenv.config();

let api: Lifecycle | undefined;
let database: Lifecycle | undefined;
let jobs: Lifecycle | undefined;

async function main() {
  database = createDatabase();
  await database.start();

  jobs = createJobsManager({
    queues: registerQueues(),
    workers: registerWorkers(),
  });
  await jobs.start();

  api = createServer();
  await api.start();
}

let isShuttingDown = false;

async function shutdown() {
  if (isShuttingDown) return;
  isShuttingDown = true;

  try {
    await api?.stop();
    await jobs?.stop();
    await database?.stop();
    process.exit(0);
  } catch (error) {
    Logger.error('Error during shutdown:', error);
    process.exit(1);
  }
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

main().catch((error) => {
  Logger.error('Error in main execution:', error);
  process.exit(1);
});
