import { createServer as createCoreServer } from '@jrposada/http-server/server';
import express from 'express';

import type { Lifecycle } from '../infrastructure/lifecycle.ts';
import { FilesService } from '../services/files.ts';
import { router } from './routes/router.ts';

export function createServer(): Lifecycle {
  return createCoreServer({
    jsonLimit: '512mb',
    async setup(app) {
      await FilesService.ensureDirectories();

      app.use('/files', express.static(FilesService.publicDir()));
      app.use('/api', router);
    },
  });
}
