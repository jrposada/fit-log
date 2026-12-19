import { logRequest } from '@jrposada/server-api/middlewares/log-request';
import { logResponse } from '@jrposada/server-api/middlewares/log-response';
import type { Router } from 'express';

import { handler as versionGet } from './version-get.ts';

export function registerVersionRoutes(router: Router): void {
  router.get('/version', logRequest, logResponse, versionGet);
}
