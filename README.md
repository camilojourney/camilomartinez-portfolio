# camilomartinez-portfolio

My personal site and fitness analytics app (WHOOP + Strava), deployed on Vercel.

- Frontend: Next.js
- Backend: FastAPI

## Docs

- [`docs/README.md`](docs/README.md): Navigation and runbooks
- [`docs/playbooks/development.md`](docs/playbooks/development.md): Local setup and development
- [`docs/playbooks/project-visuals.md`](docs/playbooks/project-visuals.md): Local project screenshot comparisons (Playwright and Iris)
- [`ARCHITECTURE.md`](ARCHITECTURE.md): Frontend and backend architecture
- [`docs/ux-system.md`](docs/ux-system.md): Visual design and styling reference

## Quick Start

Frontend:

```bash
pnpm install
pnpm dev
```

Backend:

```bash
cd backend
uv sync
uv run uvicorn app.main:app --reload --port 8000
```


## Appearance and Navigation

Use the sun/moon button in the header to switch between light and dark themes.
Your choice is saved in this browser. Without a saved choice, the site uses your
OS color preference; if browser storage is unavailable, it starts in light mode.
The Work, About, Blog, and Contact links stay visible on mobile, on a separate
header row rather than behind a hamburger menu.

The name in the header always leads home. On every page except the home page an
arrow sits in front of it to say so. Project pages keep one quiet link back to
the projects, and no separate link to the home page.

## Blog and Topics

Posts are the `.mdx` files in `src/app/(main)/blog/posts`. A post names its
topics on one line of its front matter:

```
topics: 'AI, Philosophy'
```

The blog offers one filter per topic, each with its own page at
`/blog/topic/<topic>`, and a post with two topics shows under both. A new topic
needs no setup: write it on a post and its filter appears. Two spellings that
make the same link (`AI`, `ai`) are one topic. The note that says what the
blog is for lives in `src/components/features/blog/blog-index.tsx`.

## Entangled Stage Path

The home page's stage path draws each of the five stuck points as a Bloch sphere,
joined by a travelling wave. The five spheres share one state: each shows it
turned 73 degrees round from the sphere before it, and every second one upside
down, so no two vectors point the same way and they all move together. This
browser-only illustration has no live WHOOP feed.

- Left alone, the shared state turns slowly and nods widely, so every vector
  circles its sphere.
- The sphere closest to the mouse follows it: its vector points straight at the
  mouse, and the tip sits under a mouse inside the sphere. The other four move
  with it. Past six sphere radii from every sphere, they go back to turning on
  their own.
- Picking or hovering a stuck point swells the wave on both sides of it.
- Each stretch of wave between two spheres answers the mouse like a string under
  a finger. The point under the mouse stays still, so the waves get short and
  quick near a sphere and long and slow in the middle. The closer the mouse, the
  harder it vibrates, and it bends toward the mouse. The stretches beside it pick
  up a little of the motion. It reacts from up to 245px away. In a narrow
  window the path runs down the page with the text right beside it, so there the
  wave keeps to its lane and ignores the mouse.

With `prefers-reduced-motion`, the wave and the vectors hold still, the wave
ignores the mouse, and a sphere following the mouse jumps to it instead of
easing. The owner set every number on a tuning page; they are named constants in
`src/lib/signal-path.ts` (the wave) and `src/lib/quantum-bloch.ts` (the
spheres), which also hold the geometry.

## Workflow: Explore → Plan → Execute → Review

Opus in VS Code plans and launches autonomous CLI agents in the background — the user never leaves the conversation. Agents run via `env -u CLAUDECODE claude --dangerously-skip-permissions --model [model] -p '...'` with output redirected to files. Multiple cycles ensure quality: Sonnet implements, Opus reviews. See `.claude/rules/workflow.md` for full details.

## Environment Variables

This repo ships with safe placeholders in `.env.example`. Secrets should be configured in Vercel env vars (and locally via `.env.local`), never committed.

### Site assistant

One floating assistant answers on every page, and the About page opens the same one.
[Spec 008](specs/008-public-chat.md) describes it in full.

- **What it knows** is written in two files: `src/data/profile.ts` (owner-approved Job Tracker
  profile, 28 normal questions and answers) and `src/data/board.json` (the six projects).
  Edit either and the assistant answers from it after the next deploy. Nothing is generated.
- **Answer evaluation** uses the [local evaluation playbook](docs/playbooks/chat-evaluation.md).
  Review the draft cases, approve a bounded run, grade the answers, and approve any fixes.
- **What it can cost** is capped at 2 US dollars a week. Every model call is admitted by a ledger
  in Postgres first, and a visitor gets 10 questions a day and 30 a week. `/chat-usage` shows the
  owner the week's spending and alerts.
- **Settings**: `CHAT_GROQ_API_KEY`, `CHAT_GROQ_MODEL`, `CHAT_DATABASE_URL` and
  `CHAT_VISITOR_SECRET`, described in `.env.example`. With any of them missing the widget says
  so, gives the roles he is open to and offers a direct email link. It makes no model call.
- **Tests**: `pnpm test:run` covers it. The ledger tests in
  `src/lib/chat/__tests__/ledger.db.test.ts` run only when `CHAT_TEST_DATABASE_URL` names a local
  Postgres; the file's header shows how to start one.
