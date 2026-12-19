import { createServer as createCoreServer } from '@jrposada/backend-core/api/server';
import type { Lifecycle } from '@jrposada/backend-core/lifecycle';
import express from 'express';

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
