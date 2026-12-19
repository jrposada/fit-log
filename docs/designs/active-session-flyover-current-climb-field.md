# Training Session: currentClimb field

**Date:** 2026-09-06 · **Updated:** 2026-12-19

> **Status: built** (commits `9f34a20`, `81c6d74`). Shipped as `currentClimb`
> (a populated climb reference), not the `currentClimbId` string this doc first
> proposed. The mobile app does not set it yet; see
> [[active-session-flyover]].

## What it is

An optional reference on `TrainingSession` to the climb the active session's
flyover quick-log buttons act on ([[active-session-flyover]]). There is no
dedicated endpoint: the session is upserted whole through the generic
training-session PUT.

| Layer | File | Shape |
|---|---|---|
| Shared type | `apps/fit-log/shared/src/models/training-sessions/training-session.ts` | `currentClimb?:` depopulated `Climb` (with `image`, `location`, `sector`, `model3d` as ids) |
| Shared PUT contract | `apps/fit-log/shared/src/models/training-sessions/training-sessions-put.ts` | `currentClimb?: string` (climb id), `z.string().nonempty().optional()` |
| Request mapper | `apps/fit-log/shared/src/common/training-sessions/to-training-sessions-put-request.ts` | Maps `session.currentClimb?.id` into the request |
| Mongoose model | `apps/fit-log/backend/src/data/models/training-session.ts` | `currentClimb: ObjectId` ref `Climb`, optional |
| Service | `apps/fit-log/backend/src/services/training-session.ts` | Populates `currentClimb`; `withValidCurrentClimb` drops it if the climb's required refs are missing |
| API mapper | `apps/fit-log/backend/src/api/mappers/training-sessions.ts` | Returns it depopulated with `toApiDepopulatedClimb` |

## Decisions

| Decision | Choice | Why |
|---|---|---|
| Reuse generic PUT instead of a new endpoint | Yes | The session is already a full-document upsert with a shared request mapper |
| Reference a climb, not a ClimbHistory | Climb | `session.climbHistories[].climb` is how a climb is found within the session; the current climb may have no history yet |
| Populate on read | Yes | The flyover needs the climb's name without a second lookup |
| Optional | Yes | New and ended sessions have no current climb |

## Gotchas

- Every writer must send the full session payload; build it with `toTrainingSessionsPutRequest`, not a partial patch.
- `currentClimb` can point at a climb with no `ClimbHistory` in the session yet. Consumers must handle "current climb has zero tries".
