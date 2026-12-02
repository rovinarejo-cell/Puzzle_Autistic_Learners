# Final integration and QA report

**Run date:** 2 December 2026
**Environment:** Node.js 24.22.3, npm 11.19.1, Vite 6.4.6, Chromium 156.0.8078.79, and Playwright Python 1.62.0. The browser suite ran against the production preview on port 4173. Each workflow used local fictional data.

## Integration results

| Workflow | Result | Evidence |
| --- | --- | --- |
| Learner profile | Pass | Required fields, fictional profile creation and selection, learner dashboard, and browser refresh |
| Reasoning activities | Pass | Incorrect and correct answers, optional hint, retry, saved attempt order, and persisted response and support records |
| Four domains | Pass | Pattern choice, keyboard and drag ordering, typed classification, and both sorting rules plus the alternate-rule choice |
| Adaptive engine | Pass | Insufficient history, mixed results, successful increase, repeated errors, frequent hints, deterministic selections, domain isolation, and Levels 1 and 3 boundaries |
| Personalisation | Pass | Four recommendations, highlighted clue, optional steps and example, repeat instruction, unassisted completion, persisted text size and reduce-motion setting |
| Progress dashboard | Pass | Expected totals and chart values, per-domain history, attempt and hint counts, and end-of-session summary |
| Teacher dashboard | Pass | Selection, activity setup, rationale, approval and override, cross-tab state updates, session ending, and review of responses, support, and decisions |

Difficulty floors, ceilings, and exhaustions were checked in engine unit tests. The browser suite exercised the adaptation paths through actual puzzle submissions.

## Technical results

| Check | Result |
| --- | --- |
| Clean installation | `npm ci` installed the lockfile dependencies. npm reported an esbuild install-script notice. The build and preview succeeded without additional configuration. |
| TypeScript and unused declarations | `npm run typecheck` passed with unused-local and unused-parameter checks. All 34 TSX files were reachable from the app entry point. |
| Unit tests | **152 passed**, 0 failed, 0 skipped. Coverage included puzzle data and answer evaluation, response history, adaptation, instructional support, progress, and facilitation. |
| Production build | `npm run build` passed. Vite Preview served the built application. |
| Browser console and assets | The final Chromium run reported zero console errors, page errors, failed asset requests, or external requests. |
| Routing and layout | All exercised routes and fallback views rendered with a single main heading. Layout fit widths of 1440, 768, and 390 pixels without horizontal overflow. |
| Accessibility basics | Verified skip link, focus changes, labelled form inputs, keyboard ordering, text alternatives for puzzle glyphs, and adjustable text size and motion. |
| Browser storage | Verified profile and history persistence after refresh, two-tab facilitator updates, and canceled and confirmed resets. |
| Screenshots | Captured and inspected 10 production-preview screens. |

## Fixes made during QA

- An already-open learner tab could recreate a session after demonstration reset. Registered sessions now require an existing saved record for updates, and open tabs show an unavailable state when that record is removed. A unit test and a production browser regression cover this case.
- The production browser run found a missing favicon request. The final build serves a local favicon and passed the console and asset checks.
- Removed an unused facilitator-page type import. The route sweep found no broken routes requiring removal.

## Research scope

The implementation records responses, hint and support use, and task-level outcomes. It has no diagnostic or IQ calculations, overall reasoning score, ranking, or learner comparison. Adaptation is domain-specific and records its reasons and evidence. In facilitated mode, suggestions require the facilitator to accept a puzzle or select an alternative. The runtime uses no external AI service.

This was software QA with fictional records. The run did not include autistic children, clinical assessment, a study of educational effectiveness, or a formal accessibility audit. Browser verification was limited to Chromium.
