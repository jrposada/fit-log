import type { Server } from 'node:http';

import Logger from '@jrposada/server-logger/logger';
import cors from 'cors';
import type { Express } from 'express';
import express from 'express';

import { traceId } from './middlewares/trace-id.ts';

/** Started and stopped by the app's entry point, like its own `Lifecycle`. */
export type Lifecycle = {
  start: () => Promise<void>;
  stop: () => Promise<void>;
};
export type ServerOptions = {
  /** Largest JSON request body, as express.json() takes it. */
  jsonLimit?: string;
  /** Adds the app's routes. Runs on start, before `/health` is added. */
  setup: (app: Express) => void | Promise<void>;
};

/**
 * The Express server every backend runs: CORS, trace ids, JSON bodies and
 * `GET /health`, listening on `PORT` (default 3100).
 */
export function createServer({ jsonLimit, setup }: ServerOptions): Lifecycle {
  let server: Server | undefined;

  async function start(): Promise<void> {
    const app = express();

    app.use(cors());
    app.use(traceId);
    app.use(express.json({ limit: jsonLimit }));

    await setup(app);

    app.get('/health', (_req, res) => {
      res.json({ status: 'ok' });
    });

    const port = process.env.PORT || 3100;

    return await new Promise<void>((resolve, reject) => {
      server = app
        .listen(port, () => {
          Logger.info(`🚀 Server is running on http://localhost:${port}`);
          resolve();
        })
        .on('error', reject);
    });
  }

  function stop(): Promise<void> {
    const current = server;
    if (!current) {
      return Promise.resolve();
    }

    server = undefined;
    return new Promise<void>((resolve, reject) => {
      current.close((error) => (error ? reject(error) : resolve()));
    });
  }

  return { start, stop };
}
