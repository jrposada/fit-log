import { workoutsDeleteParamsSchema } from '@jrposada/fit-log-shared/models/workout/workout-delete';
import { workoutsGetQuerySchema } from '@jrposada/fit-log-shared/models/workout/workout-get';
import { workoutsGetByIdParamsSchema } from '@jrposada/fit-log-shared/models/workout/workout-get-by-id';
import { workoutsPutRequestSchema } from '@jrposada/fit-log-shared/models/workout/workout-put';
import { logRequest } from '@jrposada/server-api/middlewares/log-request';
import { logResponse } from '@jrposada/server-api/middlewares/log-response';
import { validateBody } from '@jrposada/server-api/middlewares/validate-body';
import { validateParams } from '@jrposada/server-api/middlewares/validate-params';
import { validateQuery } from '@jrposada/server-api/middlewares/validate-query';
import type { Router } from 'express';

import { authenticate } from '../../middlewares/authenticate.ts';
import { handler as workoutsDelete } from './workouts-delete.ts';
import { handler as workoutsGet } from './workouts-get.ts';
import { handler as workoutsGetById } from './workouts-get-by-id.ts';
import { handler as workoutsPut } from './workouts-put.ts';

export function registerWorkoutsRoutes(router: Router): void {
  router.get(
    '/workouts',
    authenticate,
    logRequest,
    logResponse,
    validateQuery(workoutsGetQuerySchema),
    workoutsGet
  );
  router.get(
    '/workouts/:id',
    authenticate,
    logRequest,
    logResponse,
    validateParams(workoutsGetByIdParamsSchema),
    workoutsGetById
  );
  router.put(
    '/workouts',
    authenticate,
    logRequest,
    logResponse,
    validateBody(workoutsPutRequestSchema),
    workoutsPut
  );
  router.delete(
    '/workouts/:id',
    authenticate,
    logRequest,
    logResponse,
    validateParams(workoutsDeleteParamsSchema),
    workoutsDelete
  );
}
