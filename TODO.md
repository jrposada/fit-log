# TODO

Open work for fit-log (`apps/fit-log/`). Last reviewed 2026-12-19.

## Training sessions

- [ ] **Quick-log buttons on the active session card** — The session flyover (`mobile/src/features/training-sessions/training-session-detail/training-session-detail.tsx`) shows the session's `currentClimb` with Flash / Send / Try buttons, but `handleLogFlash`, `handleLogSend` and `handleLogTry` are empty. Wire them to `useClimbHistoriesPut` with `trainingSession: session.id`.
- [ ] **Set the current climb** — `TrainingSession.currentClimb` exists end to end (shared type, PUT contract, Mongoose model, mapper), but nothing in the mobile app sets it yet, so the quick-log row never appears. Needs a way to pick or switch the current climb during a session (e.g. from climb detail while a session is active). See `docs/designs/active-session-flyover.md`.
- [ ] **Active-session view on Home** — Home always shows feed stats and recent sessions. Showing the running session there instead (stats, attempts list) was designed but not built; see `docs/designs/active-session-home-dashboard.md`.
- [ ] **Climb detail logging** — The "Log Send" action in `climb-detail-screen.tsx` and the quick action in `climb-card.tsx` still have their `climbHistoriesPut.mutate` calls commented out.

## Climbing

- [ ] **Activity list virtualization (FlashList)** — The Activity tab renders the feed inside `Screen`'s `ScrollView` with a "Load more" button, so every loaded card mounts at once. An earlier FlashList attempt (on the old Logbook tab) worked but needed `Screen` to drop its `ScrollView` and felt over-engineered. Revisit with a simpler approach (keep `Screen`'s scroll and accept an always-visible filter, add a small `ListScreen` variant, or move sticky behavior into a wrapper).
- [ ] **Mobile sharing UI** — The backend exposes `PUT/DELETE /<resource>/:id/collaborators/:userId` for climbs, locations, sectors, images and 3D models. There is no UI yet, so owners can't grant access. Build a "Manage collaborators" screen per resource (list members, search users, pick `edit` / `delete`, revoke).

## App

- [ ] **Profile / settings** — A Profile screen exists but only shows the version and a logout button. Name, email and preferences are not editable. See `docs/designs/moonboard-profile-screen.md`.

## Backend

- [ ] **Common pagination layer** — Each paginated GET handler has its own `decodeCursor` (base64url + JSON parse + shape check) and matching encode/keyset logic: `api/routes/{climbs,climb-histories,locations,training-sessions,workouts,feed}/*-get.ts`. Extract a shared cursor codec and `items`/`nextCursor` helper with per-endpoint schema validation.
- [ ] **Retire the Workout API?** — `workouts` (model, service, routes, mapper) predates training plans and has no mobile UI. Decide whether to remove it or fold it into training plans.

## Moonboard

- [ ] **Moonboard sync** — Blocked on discovering the current MoonBoard mobile API. See `docs/designs/moonboard-backend.md`.

## Done

Kept short so the list above stays about open work.

- Home stats use real data (`useFeedStats`) instead of hardcoded mocks.
- Training plans and planned sessions (Oct 2026): plan catalog and seed, enrollment, today card, plan overview, planned gym and climbing sessions with per-set item logging. Replaces the old "Workout Plans" and "Sessions / Workout logging" items, and the Strength / Endurance / Flexibility / Training Stats / Personal Records placeholder cards, which are gone with the old Training screen.
- Backend split into `api/` (routes, mappers, middlewares) and `services/`; handlers no longer call Mongoose directly.
- Active session: `currentClimb` field and inline current-climb tracking (Sep 2026), replacing the Log-a-Try sheet.
