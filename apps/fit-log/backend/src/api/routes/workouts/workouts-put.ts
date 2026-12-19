import type {
  WorkoutsPutRequest,
  WorkoutsPutResponse,
} from '@jrposada/fit-log-shared/models/workout/workout-put';
import { assert } from '@jrposada/fit-log-shared/utils/assert';
import { toRequestHandler } from '@jrposada/http-server/to-request-handler';

import { upsertWorkout } from '../../../services/workout.ts';
import { toApiWorkout, toUpsertWorkoutInput } from '../../mappers/workouts.ts';

const handler = toRequestHandler<
  WorkoutsPutResponse,
  unknown,
  unknown,
  WorkoutsPutRequest
>(async (request) => {
  assert(request.user, { msg: 'Unauthorized' });

  const workout = await upsertWorkout(toUpsertWorkoutInput(request.body));

  return {
    statusCode: 200,
    body: {
      success: true,
      data: {
        workout: toApiWorkout(workout),
      },
    },
  };
});

export { handler };
