# Active Session Flyover: inline current-climb logging

**Date:** 2026-09-06 · **Updated:** 2026-12-19

> **Status: partly built.** The Log-a-Try bottom sheet from the first version of
> this design was built and then removed on 2026-09-07 (commit `81c6d74`) in
> favor of logging straight from the flyover against the session's current
> climb. This doc describes that replacement.

## What it is

`ActiveTrainingSessionFlyover`
(`apps/fit-log/mobile/src/features/training-sessions/active-training-session-fly-over/active-training-session-flyover.tsx`)
is mounted globally above the tab bar. With no active session it shows a
"Start session" button. With one, it renders `TrainingSessionDetail`
(`features/training-sessions/training-session-detail/training-session-detail.tsx`)
with `isActive`:

- Header (tap to expand/collapse): sport icon, Active badge, title, location, Stop button.
- When the session has a `currentClimb` ([[active-session-flyover-current-climb-field]]): the climb's name and three quick-log buttons, Flash (`bolt`), Send (`check`) and Try (`replay`).
- Expanded: planned items log for planned sessions (`PlannedItemsLog`), duration, and climbs count for climbing sessions.

## Built

- `currentClimb` on `TrainingSession`, populated by the backend and returned with the active session.
- Flyover layout with the current climb and the three quick-log buttons.
- Stop session via `useTrainingSessionsPut().stop(session)`.

## Not built yet

- **Quick-log handlers.** `handleLogFlash`, `handleLogSend` and `handleLogTry` are empty. Each should call `useClimbHistoriesPut` (`apps/fit-log/shared-react/src/api/climb-histories/use-climb-histories-put.ts`) for `session.currentClimb` with `trainingSession: session.id` and the matching status (`flash`, `send`, or a try that adds an attempt).
- **Choosing the current climb.** Nothing in the mobile app sets `currentClimb` yet, so the quick-log row never shows. It needs an entry point, for example a "Climbing this" action on climb detail while a session is active, that resubmits the session with `currentClimb` set (see `toTrainingSessionsPutRequest` in `apps/fit-log/shared/src/common/training-sessions/`).
- **Jump to the session view on Home** from the expanded card, once [[active-session-home-dashboard]] exists.

## Decisions

| Decision | Choice | Why |
|---|---|---|
| Log from a sheet vs. inline | Inline buttons on the flyover for the current climb | The sheet added a picker, chips and outcome UI for what is usually one tap on the climb you're already on; it was removed on 2026-09-07 |
| Mutation path | Reuse `useClimbHistoriesPut` | Same endpoint the rest of the app uses for tries; no new mutation |
| Tap target for expand/collapse | The header `Pressable` | Keeps the card glanceable; the quick-log buttons sit inside it and must not also toggle expansion |

## Gotchas

- The quick-log buttons are rendered inside the header `Pressable`. Make sure their presses don't bubble into `onToggleIsExpanded`.
- A Try should add an attempt to the climb's current try rather than create a new history each tap; a Send or Flash closes it out. Check how `climb-history-try` models this before wiring.
