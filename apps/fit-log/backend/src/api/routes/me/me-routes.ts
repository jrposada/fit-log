import { logRequest } from '@jrposada/http-server/middlewares/log-request';
import { logResponse } from '@jrposada/http-server/middlewares/log-response';
import type { Router } from 'express';

import { authenticate } from '../../middlewares/authenticate.ts';
import { handler as meGet } from './me-get.ts';

export function registerMeRoutes(router: Router): void {
  router.get('/me', authenticate, logRequest, logResponse, meGet);
}
