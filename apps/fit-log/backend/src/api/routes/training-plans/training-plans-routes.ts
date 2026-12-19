import { trainingPlansGetByIdParamsSchema } from '@jrposada/fit-log-shared/models/training-plans/training-plans-get-by-id';
import { logRequest } from '@jrposada/http-server/middlewares/log-request';
import { logResponse } from '@jrposada/http-server/middlewares/log-response';
import { validateParams } from '@jrposada/http-server/middlewares/validate-params';
import type { Router } from 'express';

import { authenticate } from '../../middlewares/authenticate.ts';
import { handler as trainingPlansGet } from './training-plans-get.ts';
import { handler as trainingPlansGetById } from './training-plans-get-by-id.ts';

export function registerTrainingPlansRoutes(router: Router): void {
  router.get(
    '/training-plans',
    authenticate,
    logRequest,
    logResponse,
    trainingPlansGet
  );
  router.get(
    '/training-plans/:id',
    authenticate,
    logRequest,
    logResponse,
    validateParams(trainingPlansGetByIdParamsSchema),
    trainingPlansGetById
  );
}
