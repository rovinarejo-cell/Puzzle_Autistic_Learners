# Puzzle Grove

Puzzle Grove is a standalone research prototype for exploring task-specific reasoning through interactive puzzles. It includes four reasoning domains, an explainable adaptive engine, optional instructional support, a learner progress view, and a facilitator interface.

Use fictional profiles and data for demonstrations. This software verification does not establish educational effectiveness or validation with autistic children. The prototype contains no diagnosis, IQ calculation, learner ranking, or clinical placement logic.

## Install and launch

Use Node.js 24 and npm. These commands run from the repository root.

```sh
npm ci
npm run dev
```

Open http://localhost:3000 in your browser. The deployment is self-contained after dependencies are installed. There is no backend, account setup, API key, or external AI service.

To run the production build locally:

```sh
npm run build
npm run preview -- --host 0.0.0.0 --port 4173 --strictPort
```

Open http://localhost:4173. Browser storage is scoped by origin. Use the same hostname and port throughout a demonstration to retain your work. Vite Preview serves the build for local verification. A static deployment must route application paths back to `index.html`.

## Local sign-in and progress sharing

Learners and facilitators use separate registration and sign-in screens under **Choose a role**. Sign in as the learner before starting a puzzle so attempts are saved under that profile. The facilitator can then open **Review activity** on the same profile, including in a second tab. Guest practice belongs to the guest session and is not assigned to a learner later.

Use the same browser profile and app address for both roles. This is a passwordless local demonstration with no server authentication or cross-device sync.

## Demonstrate the prototype

1. Open **Choose a role → Continue as teacher**, then register or choose the local facilitator profile. Select **Orbit** or **Fern**, or create a fictional profile. Choose **Open learner dashboard**, then refresh to verify that the selection persists.
2. Choose **Browse reasoning areas → Pattern Recognition**. With a fresh profile, open the hint in **Shape partners**. Select **Square**, check the answer, retry, then select **Circle**. You can also open **Show steps** or **Show example**. End the session to review recorded responses and support.
3. Choose **View your progress** to review counts, the four charts, and activity history. Progress totals count each attempted puzzle once per session. Each checked answer, including a checked rule step, counts as one response.
4. From a fresh fictional profile in a new Pattern Recognition session, solve the first four puzzles with **Circle**, **Blue**, **Shell**, and **4 dots**, with few or no hints. The fifth is **Pairs of colour**, Level 2. Open **Why this puzzle?** to see the rule and supporting evidence. Try another domain to see its separate history.
5. On the teacher dashboard, select a learner and choose **Set up activity**. Set a domain and starting level, review the opening suggestion, and accept it or choose another puzzle. Open the learner activity in a new tab in the same browser. Solve or skip the current puzzle in the learner tab, then return to the facilitator tab to accept or override the next suggestion. End the session from the facilitator tab.
6. Choose **Review activity** beside the learner or open **Review adaptation history**. Look for submitted responses, support usage, and the reason for each selection. Use **Reset demonstration data** when you want to restore the original sample profiles and clear demonstration and guest sessions.

## Verify and inspect

```sh
npm run typecheck
npm test
npm run build
```

The optional browser suite needs Python 3, the Playwright Python package, and Chromium. With the production preview running, execute:

```sh
python -m pip install playwright
python tests/browser_qa.py --base-url http://127.0.0.1:4173 --chromium /usr/bin/chromium
```

Use `--chromium` to point to the Chromium executable on your machine. Add `--screenshots docs/screenshots` to capture the screens during a passing run.

- [Architecture and storage](docs/architecture.md)
- [Puzzle data format](docs/puzzle-data.md)
- [Adaptive rules and decision history](docs/adaptive-rules.md)
- [Final test report](docs/test-report.md)
- [Screenshots](docs/screenshots.md)

## Known limitations

- The app runs locally with separate learner and facilitator screens and no authentication. Facilitated play shares LocalStorage between tabs in the same browser profile and origin. Data is unavailable on other devices or origins and can be lost if browser storage is cleared.
- Independent play opens a new session after refresh. Saved activity remains in history. Facilitated play can reopen the same session using its learner activity link.
- The fixed catalog has 61 authored puzzles. An ordinary session caps at five activities. If the recommended level has no unvisited candidate, independent play ends the session. A facilitator can select another unvisited puzzle from the same domain.
- Adaptive and support thresholds are prototype heuristics. The project has undergone technical QA using fictional records. No study with autistic children or clinical validation was performed.
