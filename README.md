# Staff Platform Prep

A local web app for preparing for **Staff Software Engineer, Platform Engineering** interviews. It runs on your machine, for one user, with no login.

| Area | What it does |
|---|---|
| **Flashcards** | 160 cards in 8 decks (Kubernetes, Terraform/IaC, CI/CD, observability/SRE, networking, distributed systems, cloud, platform as product), scheduled with SM-2 spaced repetition |
| **Stories** | STAR story bank tagged with 8 Staff competencies, a coverage matrix, and AI feedback on each story |
| **System design** | 12 platform scenarios with a 45-minute timer, hints, Markdown notes and an AI review |
| **Coding** | 18 platform-flavored problems in Go and Python, with visible tests (Run) and hidden tests (Submit), run in a Docker sandbox |
| **Code review** | 6 realistic PRs with planted bugs; you comment on lines and get graded |
| **Mock interview** | Claude as a Staff-level interviewer (system design, behavioral, deep-dive, coding), with streaming replies and a rubric grade |

## Setup

Requirements: Node.js 22, Go 1.25+, Python 3, and optionally Docker Desktop. Run these from the project folder:

```bash
npm install                 # also generates the Prisma client
npx prisma migrate dev      # creates prisma/dev.db
npm run db:seed             # loads content/ into the database (safe to re-run)
npm run dev                 # http://localhost:3000
```

If you installed Node with Homebrew (`brew install node@22`), add it to your PATH first. That formula isn't linked automatically:

```bash
echo 'export PATH="/opt/homebrew/opt/node@22/bin:$PATH"' >> ~/.zshrc
```

## Your first 30 minutes

Open **Home**. The **Getting started** checklist walks you through each part once, and every step ticks off on its own:

1. **Review 10 flashcards** (5 min). Rate each card honestly: Again, Hard, Good or Easy.
2. **Write your first STAR story** (10 min). Pick your biggest cross-team project, then click **Get AI feedback**.
3. **Practice a system design problem.** Start the timer, fill in the notes template, then click **Save and get AI review**.
4. **Solve a coding problem.** The warm-up *Merge maintenance windows* teaches you **Run tests** and **Submit**.
5. **Try a code review.** Comment on the lines you'd flag, then submit.
6. **Finish a mock interview.** A behavioral mock is the easiest start. Click **End & grade** when you're done.

After that, follow **Today's plan** on Home. It suggests up to four things based on your progress: due flashcards, the competency with the fewest stories, your next coding problem, and a mock interview if you haven't done one recently. Every page also has a **How this works** box, which you can hide once you know it.

## How the app talks to Claude

The badge in the header shows which backend is active. Every AI call uses **Claude Opus 5.5**.

1. **Claude API** is used when the SDK finds a working credential: either `ANTHROPIC_API_KEY` in `.env.local`, or a login from `ant auth login`. Usage is billed to your Console account. Set a monthly spend limit at platform.claude.com.
2. **Claude CLI** is used otherwise. It runs `claude -p` with tools, MCP servers and slash commands switched off, using your Claude subscription. Mock interviews then count against your subscription's usage limits.

If an API credential is present but rejected, the app falls back to the CLI and shows a notice. A mock session stays on the backend it started on. API requests opt into Anthropic's server-side refusal fallback (`fallbacks: "default"`): if Opus declines a request, the API retries it on a fallback model.

Everything except AI feedback and mock interviews works without any AI backend.

## Code runner

**Run tests** runs your code against the visible tests. **Submit** adds the hidden tests. Hidden tests show only their name and pass/fail.

- **Docker (recommended).** Each run starts a fresh container with no network, 512 MB of memory, 1 CPU, a 128-process limit and a read-only filesystem. It's stopped after 10s for Python or 30s for Go (`go test -race`). Build the images once, with Docker Desktop running:

  ```bash
  npm run runner:build
  ```

- **Local fallback.** When Docker isn't running, the runner uses `go test` and `pytest` on your machine with the same timeouts but no isolation. The UI says when this happens. For Python, it uses a virtualenv with pytest:

  ```bash
  npm run runner:local-python   # creates ~/.cache/interview-prep-app/venv
  ```

Set `RUNNER_MODE=local` to skip Docker even when it's running.

## Content

All content is plain files in `content/`, and you can edit any of them. It was written by Claude, so **review the flashcards for accuracy**, especially version-specific details.

- `content/flashcards/*.json`, `content/scenarios.json`, `content/competencies.json`: re-run `npm run db:seed` after editing. Review history is kept.
- `content/problems/<slug>/`: `problem.md`, `meta.json`, and `go/` and `python/` folders with `solution.*` (starter), visible tests, hidden tests and `reference.*`.
- `content/reviews/*.json` is generated by `scripts/gen_reviews.py`. Edit the diffs there; the `#!issue-id` markers record the planted-issue line numbers. Then run `python3 scripts/gen_reviews.py content/reviews`.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start the app |
| `npm test` | Unit and runner tests (Vitest) |
| `npm run verify:problems` | Every reference solution must pass all its tests, and every starter must fail, in both languages |
| `npm run typecheck`, `npm run lint`, `npm run build` | Static checks and production build |
| `npm run db:studio` | Browse the database in Prisma Studio |

## Notes

- The code editor (Monaco) loads its files from a CDN the first time, so the coding pages need internet access once.
- Your data lives in `prisma/dev.db`. Back it up if you care about your history.
