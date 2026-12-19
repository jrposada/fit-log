import type { WithPopulatedRefs } from '@jrposada/backend-core/data/with-populated-refs';
import type { WithRequiredRefs } from '@jrposada/backend-core/data/with-required-refs';
import type {
  Collaborator,
  DepopulatedCollaborator,
} from '@jrposada/fit-log-shared/models/auth/with-ownership';

import type {
  CollaboratorRequiredRefs,
  ICollaborator,
} from '../../data/models/_collaborator.ts';
import { toApiUserSummary } from './user-summary.ts';

export function toApiDepopulatedCollaborator(
  model: WithRequiredRefs<ICollaborator, CollaboratorRequiredRefs>
): DepopulatedCollaborator {
  return {
    user: model.user._id.toString(),
    permission: model.permission,
  };
}

export function toApiCollaborator(
  model: WithPopulatedRefs<
    WithRequiredRefs<ICollaborator, CollaboratorRequiredRefs>,
    CollaboratorRequiredRefs
  >
): Collaborator {
  return {
    user: toApiUserSummary(model.user),
    permission: model.permission,
  };
}
