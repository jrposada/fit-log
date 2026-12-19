# Active Session Dashboard on Home

**Date:** 2026-09-06 · **Updated:** 2026-12-19

> **Status: not built.** Home still always shows feed stats and recent
> sessions. The "Log a Climb" CTA in the first version opened the Log-a-Try
> sheet, which was removed on 2026-09-07; logging now happens from the flyover
> against the session's current climb ([[active-session-flyover]]).

## What to build

Instead of a new screen, `home-screen.tsx` (`apps/fit-log/mobile/src/navigation/stacks/main/routes/tabs/routes/home/home-screen.tsx`) conditionally renders the session dashboard in place of its normal idle content whenever there's an active session, matching the Stitch "Active Session - Live Logging" mock. This mirrors the pattern the flyover already uses (`ActiveTrainingSessionFlyover` branches on `activeSession` truthy/falsy) — Home does the same at a larger scale.

Read `useTrainingSessionsActive()` in `home-screen.tsx` (it doesn't today) and branch:

- **No active session (today's behavior, unchanged):** hero stat cards (total sessions, streak, total time) from `useFeedStats()`, "Recent sessions" section from `useTrainingSessions({ limit: 10 })`.
- **Active session:** replace that content with the session dashboard:
  - Header: location/gym name, session duration (the same duration the flyover shows), "End Session" action (reuse `useTrainingSessionsPut().stop(session)`, as the flyover does).
  - Stats row: Climbs / Sends / Flashes / Rate%, derived client-side from `session.climbHistories` — no new backend aggregation. Climbs = `climbHistories.length`; Sends = count of histories with `status === 'send'`; Flashes = `status === 'flash'`; Rate = (Sends + Flashes) / total tries logged.
  - Current climb with the same Flash / Send / Try quick-log actions as the flyover ([[active-session-flyover]]), sharing one hook.
  - Scrollable "Attempts this session" list — one row per try: climb name/grade, wall, relative time (from `tries[].date`), outcome badge, try count.

The bottom spacer for the flyover (`useTabBarOverlayHeight`) stays either way.

## Decisions

| Decision | Choice | Why |
|---|---|---|
| Conditional render inside `home-screen.tsx` vs. a new pushed screen | Conditional render on Home | Home is already the tab-bar landing screen and already reserves layout space for the flyover; a session dashboard is exactly "what Home is about" while a session is running. Avoids a new stack screen, a new nav registration, and a tab-vs-stack navigation split |
| Flyover's "open dashboard" action | Switch to the Home tab (`navigation.navigate('Home')` or equivalent tab jump), not a stack push | The dashboard now lives on the Home tab, not a dedicated route — see [[active-session-flyover]] |
| Stats/list computed client-side from `session.climbHistories` | Yes, no separate fetch | The active-session query already embeds every history and its tries |

## Gotchas

- `home-screen.tsx` currently has no active-session awareness at all (still true on 2026-12-19: no `useTrainingSessionsActive` call) — this is a genuinely new branch in that file, not a tweak to an existing conditional.
- If the user is already on the Home tab when they tap the flyover, "switch to Home tab" is a no-op navigation — make sure that doesn't produce a jarring re-render or double-toggle with the flyover's own expand/collapse tap.
- `session.climbHistories[].climb` is an id only. The attempts list needs climb name/grade/wall; `currentClimb` is populated but other climbs are not, so resolve them once and share the lookup.
- Losing "Recent sessions" while a session is active is intentional (focus on the current session), but confirm there's no other flow that expects `home-screen.tsx` to always show recent sessions (e.g. deep links landing on Home mid-session).
