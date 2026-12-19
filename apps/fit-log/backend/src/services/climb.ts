import type { EntityAttributes } from '@jrposada/backend-core/data/entity-attributes';
import type { WithRequiredRefs } from '@jrposada/backend-core/data/with-required-refs';
import ResourceNotFound from '@jrposada/backend-core/errors/not-found-error';
import type { CollaboratorPermission } from '@jrposada/fit-log-shared/models/auth/with-ownership';
import type { MergeType } from 'mongoose';
import { Types } from 'mongoose';

import { deletableBy } from '../auth/deletable-filter.ts';
import type {
  PopulatedOwnership,
  WithPopulatedOwnership,
} from '../auth/ownership-populate.ts';
import { OWNERSHIP_POPULATE } from '../auth/ownership-populate.ts';
import { removeCollaborator } from '../data/infrastructure/remove-collaborator.ts';
import { upsertCollaborator } from '../data/infrastructure/upsert-collaborator.ts';
import { upsertOwnedDocument } from '../data/infrastructure/upsert-owned-document.ts';
import type {
  WithOwnership,
  WithRequiredOwnership,
} from '../data/models/_collaborator.ts';
import type { ClimbRequiredRefs, IClimb } from '../data/models/climb.ts';
import { Climb } from '../data/models/climb.ts';
import type { ClimbHistoryStatus } from '../data/models/climb-history.ts';
import { ClimbHistory } from '../data/models/climb-history.ts';
import type { IImage } from '../data/models/image.ts';
import type { ILocation } from '../data/models/location.ts';
import type { IModel3d } from '../data/models/model-3d.ts';
import type { ISector } from '../data/models/sector.ts';
import type { IUser } from '../data/models/user.ts';

function hasRequiredRefs(
  model: IClimb
): model is WithRequiredOwnership<WithRequiredRefs<IClimb, ClimbRequiredRefs>> {
  return model.location != null && model.sector != null;
}

/** Fully populated climb, as returned to API mappers. */
type ValidClimb = MergeType<
  WithPopulatedOwnership<IClimb>,
  {
    image: WithRequiredOwnership<IImage> | null;
    location: WithRequiredOwnership<ILocation>;
    sector: WithRequiredOwnership<
      MergeType<
        ISector,
        {
          images: WithRequiredOwnership<IImage>[];
          models3d: WithRequiredOwnership<IModel3d>[];
        }
      >
    >;
    model3d: WithRequiredOwnership<IModel3d> | null;
  }
>;

type ClimbStatusInfo = {
  status: ClimbHistoryStatus;
  isProject: boolean;
  attempts?: number;
  lastTriedDate?: string;
};

type FindClimbsOptions = {
  limit?: number;
  locationId?: string;
  ownerId?: string;
  grade?: string[];
  search?: string;
};

function findClimbsQuery(options: FindClimbsOptions) {
  const { limit, locationId, ownerId, grade, search } = options;

  const query = Climb.find({
    ...(locationId ? { location: locationId } : {}),
    ...(ownerId ? { owner: ownerId } : {}),
    ...(grade && grade.length > 0 ? { grade: { $in: grade } } : {}),
    ...(search && search.trim()
      ? {
          $or: [
            { name: { $regex: search, $options: 'i' } },
            { description: { $regex: search, $options: 'i' } },
            { grade: { $regex: search, $options: 'i' } },
          ],
        }
      : {}),
  })
    .populate<PopulatedOwnership>([...OWNERSHIP_POPULATE])
    .populate<{
      image: WithRequiredOwnership<IImage> | null;
      location: WithRequiredOwnership<ILocation>;
      model3d: WithRequiredOwnership<IModel3d> | null;
    }>(['image', 'location', 'model3d'])
    .populate<{
      sector: WithRequiredOwnership<
        MergeType<
          ISector,
          {
            images: WithRequiredOwnership<IImage>[];
            models3d: WithRequiredOwnership<IModel3d>[];
          }
        >
      >;
    }>({
      path: 'sector',
      populate: ['images', 'models3d'],
    });

  if (limit) {
    query.limit(limit);
  }

  return query;
}

const DEFAULT_LIMIT = 20;

/** Keyset cursor for the climbs list, in decoded (plain JSON) form. */
type ClimbsCursor = { createdAt: string; id: string };

type GetClimbsOptions = FindClimbsOptions & {
  cursor?: ClimbsCursor | null;
};

/** Gets climbs across all owners, filtered by the given criteria. */
async function getClimbs(
  options: GetClimbsOptions
): Promise<{ climbs: ValidClimb[]; nextCursor: ClimbsCursor | null }> {
  const { limit, cursor, locationId, grade, search } = options;

  const andClauses: Record<string, unknown>[] = [];
  if (search && search.trim()) {
    andClauses.push({
      $or: [
        { name: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { grade: { $regex: search, $options: 'i' } },
      ],
    });
  }
  if (cursor) {
    const cursorDate = new Date(cursor.createdAt);
    const cursorId = new Types.ObjectId(cursor.id);
    andClauses.push({
      $or: [
        { createdAt: { $lt: cursorDate } },
        { createdAt: cursorDate, _id: { $lt: cursorId } },
      ],
    });
  }

  const pageSize = limit ?? DEFAULT_LIMIT;

  const climbs = await Climb.find({
    ...(locationId ? { location: locationId } : {}),
    ...(grade && grade.length > 0 ? { grade: { $in: grade } } : {}),
    ...(andClauses.length > 0 ? { $and: andClauses } : {}),
  })
    .sort({ createdAt: -1, _id: -1 })
    .limit(pageSize + 1)
    .populate<PopulatedOwnership>([...OWNERSHIP_POPULATE])
    .populate<{
      image: WithRequiredOwnership<IImage> | null;
      location: WithRequiredOwnership<ILocation>;
      model3d: WithRequiredOwnership<IModel3d> | null;
    }>(['image', 'location', 'model3d'])
    .populate<{
      sector: WithRequiredOwnership<
        MergeType<
          ISector,
          {
            images: WithRequiredOwnership<IImage>[];
            models3d: WithRequiredOwnership<IModel3d>[];
          }
        >
      >;
    }>({
      path: 'sector',
      populate: ['images', 'models3d'],
    });

  const hasMore = climbs.length > pageSize;
  const pageClimbs = hasMore ? climbs.slice(0, pageSize) : climbs;

  const last = pageClimbs[pageClimbs.length - 1];
  const nextCursor =
    hasMore && last
      ? { createdAt: last.createdAt.toISOString(), id: last._id.toString() }
      : null;

  return { climbs: pageClimbs, nextCursor };
}

async function getClimbById(id: string): Promise<ValidClimb> {
  const climb = await Climb.findById(id)
    .populate<PopulatedOwnership>([...OWNERSHIP_POPULATE])
    .populate<{
      image: WithRequiredOwnership<IImage> | null;
      location: WithRequiredOwnership<ILocation>;
      model3d: WithRequiredOwnership<IModel3d> | null;
    }>(['image', 'location', 'model3d'])
    .populate<{
      sector: WithRequiredOwnership<
        MergeType<
          ISector,
          {
            images: WithRequiredOwnership<IImage>[];
            models3d: WithRequiredOwnership<IModel3d>[];
          }
        >
      >;
    }>({
      path: 'sector',
      populate: ['images', 'models3d'],
    });

  if (!climb) {
    throw new ResourceNotFound(`Climb with id ${id} not found`);
  }

  return climb;
}

/**
 * Searches climbs across all owners, annotated with the requesting user's
 * own try/project status per climb (via a separate, unscoped status lookup).
 */
async function searchClimbs(options: FindClimbsOptions): Promise<{
  climbs: ValidClimb[];
  statusByClimbId: Map<string, ClimbStatusInfo>;
}> {
  const climbs = await findClimbsQuery(options);
  const climbIds = climbs.map((c) => c._id);

  const histories = await ClimbHistory.find({
    climb: { $in: climbIds },
  });

  const statusByClimbId = new Map<string, ClimbStatusInfo>(
    histories.flatMap((h) => {
      if (h.climb == null) return [];

      const totalAttempts = h.tries.reduce(
        (sum, t) => sum + (t.attempts ?? 0),
        0
      );
      const lastTry = h.tries[h.tries.length - 1];

      return [
        [
          h.climb.toString(),
          {
            status: h.status,
            isProject: h.isProject,
            attempts: totalAttempts || undefined,
            lastTriedDate: lastTry?.date
              ? lastTry.date.toISOString()
              : undefined,
          },
        ] as const,
      ];
    })
  );

  return { climbs, statusByClimbId };
}

/**
 * `source`/`sourceId` are provenance fields set internally (e.g. by an
 * import pipeline), never by the PUT endpoint — excluded here alongside the
 * ownership fields, which are likewise never client-supplied (collaborators
 * are managed via their own endpoints; see `upsertOwnedDocument`).
 */
type UpsertClimbInput = Omit<
  EntityAttributes<WithRequiredRefs<IClimb, ClimbRequiredRefs>>,
  keyof WithOwnership | 'source' | 'sourceId'
> & { id?: string };

async function upsertClimb(
  user: IUser,
  input: UpsertClimbInput
): Promise<ValidClimb> {
  const { id, ...data } = input;

  const climb = await upsertOwnedDocument(Climb, id, user, data)
    .populate<PopulatedOwnership>([...OWNERSHIP_POPULATE])
    .populate<{
      image: WithRequiredOwnership<IImage> | null;
      location: WithRequiredOwnership<ILocation>;
      model3d: WithRequiredOwnership<IModel3d> | null;
    }>(['image', 'location', 'model3d'])
    .populate<{
      sector: WithRequiredOwnership<
        MergeType<
          ISector,
          {
            images: WithRequiredOwnership<IImage>[];
            models3d: WithRequiredOwnership<IModel3d>[];
          }
        >
      >;
    }>({
      path: 'sector',
      populate: ['images', 'models3d'],
    });

  if (!climb) {
    throw new ResourceNotFound(`Climb ${id ?? ''} not found or not editable`);
  }

  return climb;
}

async function addClimbCollaborator(
  user: IUser,
  id: string,
  granteeId: string,
  permission: CollaboratorPermission
): Promise<ValidClimb> {
  const climb = await upsertCollaborator(Climb, id, granteeId, permission, user)
    .populate<PopulatedOwnership>([...OWNERSHIP_POPULATE])
    .populate<{
      image: WithRequiredOwnership<IImage> | null;
      location: WithRequiredOwnership<ILocation>;
      model3d: WithRequiredOwnership<IModel3d> | null;
    }>(['image', 'location', 'model3d'])
    .populate<{
      sector: WithRequiredOwnership<
        MergeType<
          ISector,
          {
            images: WithRequiredOwnership<IImage>[];
            models3d: WithRequiredOwnership<IModel3d>[];
          }
        >
      >;
    }>({
      path: 'sector',
      populate: ['images', 'models3d'],
    });

  if (!climb) {
    throw new ResourceNotFound(`Climb ${id} not found or not editable`);
  }

  return climb;
}

async function removeClimbCollaborator(
  user: IUser,
  id: string,
  granteeId: string
): Promise<ValidClimb> {
  const climb = await removeCollaborator(Climb, id, granteeId, user)
    .populate<PopulatedOwnership>([...OWNERSHIP_POPULATE])
    .populate<{
      image: WithRequiredOwnership<IImage> | null;
      location: WithRequiredOwnership<ILocation>;
      model3d: WithRequiredOwnership<IModel3d> | null;
    }>(['image', 'location', 'model3d'])
    .populate<{
      sector: WithRequiredOwnership<
        MergeType<
          ISector,
          {
            images: WithRequiredOwnership<IImage>[];
            models3d: WithRequiredOwnership<IModel3d>[];
          }
        >
      >;
    }>({
      path: 'sector',
      populate: ['images', 'models3d'],
    });

  if (!climb) {
    throw new ResourceNotFound(`Climb ${id} not found or not editable`);
  }

  return climb;
}

async function deleteClimb(user: IUser, id: string): Promise<void> {
  const result = await Climb.deleteOne({ _id: id, ...deletableBy(user) });

  if (result.deletedCount === 0) {
    throw new ResourceNotFound(`Climb ${id} not found or not deletable`);
  }
}

export {
  addClimbCollaborator,
  deleteClimb,
  getClimbById,
  getClimbs,
  hasRequiredRefs,
  removeClimbCollaborator,
  searchClimbs,
  upsertClimb,
};
export type { ClimbsCursor, ClimbStatusInfo, UpsertClimbInput, ValidClimb };
