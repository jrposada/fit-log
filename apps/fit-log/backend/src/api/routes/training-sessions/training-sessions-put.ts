import { toRequestHandler } from '@jrposada/backend-core/api/to-request-handler';
import type {
  TrainingSessionsPutRequest,
  TrainingSessionsPutResponse,
} from '@jrposada/fit-log-shared/models/training-sessions/training-sessions-put';
import { assert } from '@jrposada/fit-log-shared/utils/assert';

import { upsertTrainingSession } from '../../../services/training-session.ts';
import {
  toApiTrainingSession,
  toUpsertTrainingSessionInput,
} from '../../mappers/training-sessions.ts';

const handler = toRequestHandler<
  TrainingSessionsPutResponse,
  unknown,
  unknown,
  TrainingSessionsPutRequest
>(async (request) => {
  assert(request.user, { msg: 'Unauthorized' });

  const session = await upsertTrainingSession(
    request.user,
    toUpsertTrainingSessionInput(request.body)
  );

  return {
    statusCode: 200,
    body: {
      success: true,
      data: {
        trainingSession: toApiTrainingSession(session),
      },
    },
  };
});

export { handler };
