import { logRequest } from '@jrposada/backend-core/api/middlewares/log-request';
import { logResponse } from '@jrposada/backend-core/api/middlewares/log-response';
import { validateBody } from '@jrposada/backend-core/api/middlewares/validate-body';
import { planEnrollmentsPutRequestSchema } from '@jrposada/fit-log-shared/models/plan-enrollments/plan-enrollments-put';
import type { Router } from 'express';

import { authenticate } from '../../middlewares/authenticate.ts';
import { handler as planEnrollmentsGetActive } from './plan-enrollments-get-active.ts';
import { handler as planEnrollmentsPut } from './plan-enrollments-put.ts';

export function registerPlanEnrollmentsRoutes(router: Router): void {
  router.get(
    '/plan-enrollments/active',
    authenticate,
    logRequest,
    logResponse,
    planEnrollmentsGetActive
  );
  router.put(
    '/plan-enrollments',
    authenticate,
    logRequest,
    logResponse,
    validateBody(planEnrollmentsPutRequestSchema),
    planEnrollmentsPut
  );
}
