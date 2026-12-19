import { logRequest } from '@jrposada/backend-core/api/middlewares/log-request';
import { logResponse } from '@jrposada/backend-core/api/middlewares/log-response';
import { validateBody } from '@jrposada/backend-core/api/middlewares/validate-body';
import { validateParams } from '@jrposada/backend-core/api/middlewares/validate-params';
import { validateQuery } from '@jrposada/backend-core/api/middlewares/validate-query';
import { trainingSessionsDeleteParamsSchema } from '@jrposada/fit-log-shared/models/training-sessions/training-sessions-delete';
import { trainingSessionsGetQuerySchema } from '@jrposada/fit-log-shared/models/training-sessions/training-sessions-get';
import { trainingSessionsGetByIdParamsSchema } from '@jrposada/fit-log-shared/models/training-sessions/training-sessions-get-by-id';
import { trainingSessionsPutRequestSchema } from '@jrposada/fit-log-shared/models/training-sessions/training-sessions-put';
import type { Router } from 'express';

import { authenticate } from '../../middlewares/authenticate.ts';
import { handler as trainingSessionsDelete } from './training-sessions-delete.ts';
import { handler as trainingSessionsGet } from './training-sessions-get.ts';
import { handler as trainingSessionsGetById } from './training-sessions-get-by-id.ts';
import { handler as trainingSessionsPut } from './training-sessions-put.ts';

export function registerTrainingSessionsRoutes(router: Router): void {
  router.get(
    '/training-sessions',
    authenticate,
    logRequest,
    logResponse,
    validateQuery(trainingSessionsGetQuerySchema),
    trainingSessionsGet
  );
  router.get(
    '/training-sessions/:id',
    authenticate,
    logRequest,
    logResponse,
    validateParams(trainingSessionsGetByIdParamsSchema),
    trainingSessionsGetById
  );
  router.put(
    '/training-sessions',
    authenticate,
    logRequest,
    logResponse,
    validateBody(trainingSessionsPutRequestSchema),
    trainingSessionsPut
  );
  router.delete(
    '/training-sessions/:id',
    authenticate,
    logRequest,
    logResponse,
    validateParams(trainingSessionsDeleteParamsSchema),
    trainingSessionsDelete
  );
}
