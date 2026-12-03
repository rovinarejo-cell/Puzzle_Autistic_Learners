# Architecture

Puzzle Grove is a client-side React and TypeScript application. Vite builds the app, Tailwind CSS and local CSS provide styling, and React Router handles learner and facilitator navigation. The same Node process serves the app and a role-scoped account and activity API. The API stores data in SQLite. There is no external AI service.

| Area | Source | Role |
| --- | --- | --- |
| Navigation | `src/utils/routes.tsx`, `src/layouts/PageLayout.tsx` | Role selection, dashboards, puzzle play, and review routes |
| Accounts | `server/accounts.mjs`, `src/services/workspace.ts` | Teacher registration, teacher-created learner access, role enforcement, and scoped records |
| Puzzle library | `src/data/puzzles/`, `src/types/puzzles.ts` | Authored puzzle content and typed answer structures |
| Interaction | `src/modules/puzzle/`, `src/utils/puzzleInteraction.ts` | Choice, ordering, sorting, feedback, and optional support |
| Session history | `src/services/responseHistory.ts` | Attempts, hints, support events, outcomes, and selection records |
| Adaptation | `src/modules/adaptiveEngine.ts`, `src/modules/activitySelection.ts` | Deterministic puzzle and support recommendations |
| Facilitated play | `src/pages/FacilitatorActivityPage.tsx`, `src/hooks/useSessionUpdates.ts` | Opening setup, approval or override, and cross-tab updates |
| Progress and review | `src/modules/progress/` | Learner activity summaries, charts, and facilitator session review |

## Activity and data flow

1. A learner selects a domain, or a facilitator creates a session for a selected learner and chooses the domain and starting level.
2. The puzzle interface evaluates a submission against its authored answer. Each graded response is saved with puzzle, learner, and session IDs. The record also carries the domain, difficulty, date and time, attempt number, and hint count at submission.
3. Hints and other support use are saved as separate events. A visual hint is logged in both structures so the adaptation engine can use hint counts and the session review can identify the type of support. The reports count each hint once.
4. The next selection uses the current session and recent saved activity for the same learner and domain. Facilitated sessions pause for approval or an alternate puzzle. The log retains the recommendation and the facilitator's selection.
5. Progress calculations use the recorded events. A puzzle counts as attempted after the first submission. A multi-step puzzle counts as completed when all required steps are correct, and as correct on the first attempt when each step is correct on its first submission. A skipped puzzle can still have recorded attempts.

## Storage

The server stores account records and activity snapshots in `.puzzle-grove/accounts.sqlite`. Passwords and generated access codes are stored as salted scrypt hashes. The sign-in cookie is HTTP-only, and the server scopes record reads and writes to the authenticated learner or their assigned teacher. Activity writes check a revision number before replacing a snapshot.

The browser holds a memory cache of the signed-in account’s workspace. Display preferences and the last chosen role remain browser-local. Earlier demonstration records are not imported into authenticated workspaces. Separate browser profiles can share progress through the same server while retaining separate sign-ins.
