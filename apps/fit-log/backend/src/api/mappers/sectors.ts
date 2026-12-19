import type { WithDepopulatedRefs } from '@jrposada/backend-core/data/with-depopulated-refs';
import type { WithPopulatedRefs } from '@jrposada/backend-core/data/with-populated-refs';
import type { WithRequiredRefs } from '@jrposada/backend-core/data/with-required-refs';
import type { WithDepopulatedOwnership } from '@jrposada/fit-log-shared/models/auth/with-ownership';
import type { Sector } from '@jrposada/fit-log-shared/models/sectors/sector';
import type { SectorsPutRequest } from '@jrposada/fit-log-shared/models/sectors/sectors-put';
import { Types } from 'mongoose';

import type { WithRequiredOwnership } from '../../data/models/_collaborator.ts';
import type { IImage } from '../../data/models/image.ts';
import type { IModel3d } from '../../data/models/model-3d.ts';
import type {
  ISector,
  SectorPopulatedRefs,
  SectorRequiredRefs,
} from '../../data/models/sector.ts';
import { hasRequiredRefs } from '../../services/climb.ts';
import type { UpsertSectorInput, ValidSector } from '../../services/sector.ts';
import { toApiDepopulatedClimb } from './climbs.ts';
import {
  toApiCollaborator,
  toApiDepopulatedCollaborator,
} from './collaborators.ts';
import { toApiDepopulatedImage } from './images.ts';
import { toApiDepopulatedModel3d } from './model-3ds.ts';
import { toApiUserSummary } from './user-summary.ts';

function toApiDepopulatedSector(
  model: WithPopulatedRefs<
    WithRequiredRefs<WithRequiredOwnership<ISector>, SectorRequiredRefs>,
    'images' | 'models3d',
    {
      images: WithRequiredOwnership<IImage>[];
      models3d: WithRequiredOwnership<IModel3d>[];
    }
  >
): WithDepopulatedRefs<
  WithDepopulatedOwnership<Sector>,
  Exclude<keyof SectorPopulatedRefs, 'images' | 'models3d'>
> {
  return {
    /* Data */
    id: model._id.toString(),
    name: model.name,
    description: model.description,
    isPrimary: model.isPrimary,
    latitude: model.latitude,
    longitude: model.longitude,
    googleMapsId: model.googleMapsId,

    /* Ownership */
    owner: model.owner._id.toString(),
    collaborators: model.collaborators.map(toApiDepopulatedCollaborator),

    /* References */
    climbs: model.climbs.map((climb) => climb._id.toString()),
    images: model.images.map(toApiDepopulatedImage),
    models3d: model.models3d.map(toApiDepopulatedModel3d),

    /* Timestamps */
    createdAt: model.createdAt.toISOString(),
    updatedAt: model.updatedAt.toISOString(),
  };
}

function toApiSector(model: ValidSector): Sector {
  return {
    /* Data */
    id: model._id.toString(),
    name: model.name,
    description: model.description,
    isPrimary: model.isPrimary,
    latitude: model.latitude,
    longitude: model.longitude,
    googleMapsId: model.googleMapsId,

    /* Ownership */
    owner: toApiUserSummary(model.owner),
    collaborators: model.collaborators.map(toApiCollaborator),

    /* References */
    climbs: model.climbs.flatMap((c) =>
      hasRequiredRefs(c) ? [toApiDepopulatedClimb(c)] : []
    ),
    images: model.images.map(toApiDepopulatedImage),
    models3d: model.models3d.map(toApiDepopulatedModel3d),

    /* Timestamps */
    createdAt: model.createdAt.toISOString(),
    updatedAt: model.updatedAt.toISOString(),
  };
}

function toUpsertSectorInput(request: SectorsPutRequest): UpsertSectorInput {
  return {
    /* Data */
    id: request.id,
    name: request.name,
    description: request.description,
    isPrimary: request.isPrimary,
    latitude: request.latitude,
    longitude: request.longitude,
    googleMapsId: request.googleMapsId,

    /* References */
    images: request.images.map((imageId) => new Types.ObjectId(imageId)),
    models3d: request.models3d.map((id) => new Types.ObjectId(id)),
    climbs: request.climbs.map((climbId) => new Types.ObjectId(climbId)),
  };
}

export { toApiDepopulatedSector, toApiSector, toUpsertSectorInput };
