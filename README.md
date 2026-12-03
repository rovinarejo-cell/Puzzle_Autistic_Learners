# Puzzle Grove

Puzzle Grove is a research prototype for exploring task-specific reasoning through four areas: Pattern Recognition, Sequencing, Classification, and Cognitive Flexibility. It includes explainable adaptation, optional support, learner activity summaries, and facilitator review.

Use fictional records. Software QA has not validated this prototype with autistic children or established educational effectiveness.

## Install and run

Install Node.js 24, then open a terminal in the project folder.

```sh
npm ci
npm run dev
```

Open http://localhost:3000. Keep the terminal running. The same command starts the React app and the Node account and progress API.

To check the compiled app locally, run:

```sh
npm run build
npm run preview -- --host 127.0.0.1 --port 4173 --strictPort
```

Open http://localhost:4173. A static-only deployment cannot serve the account API. Vite Preview is intended for local verification. A deployment for remote users needs a running Node server, HTTPS, and a persistent database volume.

## Demonstrate teacher and learner roles

1. Choose **Continue as teacher → Register as a teacher**. Use a fictional display name, an email or username, and a password of at least 12 characters.
2. Choose **Create learner account** in the teacher dashboard. Enter a fictional learner profile and assign a username. Copy the generated access code while it is displayed. If you lose it, choose **Generate new access code** on the learner’s existing profile. The old code and learner sign-ins expire, and their progress stays.
3. In a different browser profile, open the same app address and choose **Continue as learner**. Use the assigned username and access code. Separate browser profiles let both roles stay signed in on one computer.
4. Play a puzzle and finish the session. Return to the teacher browser and choose **Review activity** for that learner. Recorded responses and support usage appear there.
5. To demonstrate facilitator control, use **Set up activity**, choose a domain and starting level, accept or override the suggestion, and give the signed-in learner the activity link. The facilitator can approve subsequent suggestions or end the session.

Teachers can view and edit their assigned learners. Learners can play, view their own progress, and change activity preferences. Teacher previews are available in the puzzle library.

## Data

Accounts and new activity records are stored in `.puzzle-grove/accounts.sqlite` on the server. That directory is ignored by Git. Browser-local preferences remain scoped to the browser. Earlier passwordless demo profiles and histories remain in their original browser storage. They are not imported into new accounts automatically.

Devices can share results when they connect to the same server instance. The default instructions above run the server on your computer and do not publish it on the internet.

## Verify and inspect

```sh
npm run typecheck
npm test
npm run build
```

With a local preview running and Python Playwright and Chromium installed:

```sh
python tests/browser_qa.py --base-url http://127.0.0.1:4173 --chromium /usr/bin/chromium
```

- [Architecture and storage](docs/architecture.md)
- [Puzzle data](docs/puzzle-data.md)
- [Adaptive rules](docs/adaptive-rules.md)
- [Earlier integration report](docs/test-report.md)
- [Earlier prototype screenshots](docs/screenshots.md)
