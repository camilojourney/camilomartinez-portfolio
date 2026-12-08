# Architecture — camilomartinez-portfolio

> Guided tour of the actual codebase. WHY things are built, not just WHAT.
> **Last Updated:** 2026-11-30

---

## System Overview

```
┌─────────────────────────────────────────────────────────────┐
│                        VERCEL (Frontend)                      │
│                                                               │
│   Next.js 14 App Router                                       │
│   ├── Portfolio pages (static)                                │
│   ├── WHOOP dashboard (dynamic, auth-gated)                   │
│   ├── Astoria Conquest map (Strava data)                      │
│   ├── Site assistant (Groq, weekly spend cap)                 │
│   └── API routes (/api/*) — cron, auth, data proxy            │
│                      │                                        │
│              Vercel Postgres                                   │
│              (tokens + fitness data)                          │
└──────────────────────┬────────────────────────────────────────┘
                       │ HTTP (internal service calls)
┌──────────────────────▼────────────────────────────────────────┐
│                     RENDER (Backend)                           │
│                                                               │
│   FastAPI (Python) — port 8000                                │
│   ├── Alembic migrations (19 revisions)                       │
│   ├── SQLAlchemy models (WHOOP, Strava, AI)                   │
│   ├── Services: Strava sync, token refresh                    │
│   └── Middleware: rate limiting, logging                      │
└──────────────────────┬────────────────────────────────────────┘
                       │ OAuth + REST
        ┌──────────────┴──────────────┐
        │                             │
   WHOOP API                     Strava API
   (HRV, sleep,                  (runs, rides,
   recovery, strain)              GPS tracks)
```

---

## Frontend (`src/`)

### Pages (`src/app/`)

Next.js App Router. All public pages live under `src/app/(main)/`.

**Route groups:**
- `(main)/` — Public-facing portfolio site
  - `page.tsx` — Home page
  - `about/` - About page, with a button that opens the site assistant
  - `apps/` - Individual app pages. There is no index page at `/apps`.
    - `fitness-dashboard/` — Analytics charts
    - `accountability-partner/` - Weekly habits board
    - `astoria-conquest/` - Finished street-coverage experiment, built from its final data files
    - `focus-time/` - Focus Time details and download
  - `projects/` - Work page and one page per project
  - `blog/` - MDX blog. It has no posts yet.
  - `contact/`, `connect/`, `bookshelf/`, `privacy-policy/`, `terms-of-service/`
  - `signin/` - Owner-only WHOOP sign-in. No page links to it and it is kept out of search results.
- `auth/error/` - Where a refused or failed sign-in lands
- `api/` — Next.js API routes (see below)

Old addresses (`/tools`, `/live-data`, `/whoop-dashboard`, `/projects/accountability-partner`) forward to their replacements in `src/proxy.ts`.

**Key constraint:** Server Components by default. Only add `"use client"` when interactivity requires it (event handlers, browser APIs, hooks).

### API Routes (`src/app/api/`)

| Route group | Purpose |
|-------------|---------|
| `auth/[...nextauth]` | NextAuth session management |
| `auth/strava/` | Strava OAuth flow (authorize → callback), owner only |
| `strava/sync/historical` | Historical Strava sync trigger |
| `cron/` | Scheduled jobs, see below for what calls them |
| `chat/` | Site assistant: POST asks one question (streamed), GET reports the visitor's remaining questions |
| `astoria/` | Serve the three final Astoria data files. Nothing calls them: the page reads the files when the site is built. |
| `whoop-collector-v2` | Manual WHOOP history collection |
| `health/` | Health check endpoint |

**Cron jobs** (`daily-data-fetch` is called by `.github/workflows/cron-daily-data-fetch.yml` and `strava-monday-sync` by `.github/workflows/cron-strava-monday-sync.yml`; the other cron routes have no scheduled caller in this repository):
- `daily-data-fetch` — WHOOP data pull. Resumes from the newest stored recovery, so a missed run is refilled by the next one, then rewrites the weekly habits (`weekly_habits_summary`). Recovery: [docs/playbooks/whoop-sync.md](docs/playbooks/whoop-sync.md)
- `strava-monday-sync` — Weekly Strava activity sync
- `refresh-views` — Materialize database views

### Components (`src/components/`)

```
components/
├── ui/            ← UI primitives (button.tsx, TechFlowModal)
├── shared/        ← Layout components used across pages
│   ├── site-header.tsx    - Shared navigation
│   ├── page-shell.tsx     - Header and measured content column
│   ├── theme-toggle.tsx   - Appearance control
│   └── footer.tsx         - Rendered once by the root layout
├── features/      ← Feature-specific components
│   ├── whoop/     - WHOOP dashboard charts (Recharts); the habits board draws its own SVG
│   ├── astoria-conquest/ - The experiment's map (SVG), run cards and charts (Recharts)
│   ├── blog/      — MDX rendering
│   ├── connect/   - Contact card, its popup and its moving background
│   ├── not-found/ - The evaluation report on the 404 page
│   └── auth/      - Auth provider
└── projects/      - Work shelves and the one layout every project page uses
```

### Library (`src/lib/`)

```
lib/
├── auth.ts                   ← NextAuth config. Only the owner's account can sign in.
├── astoria/                  ← Loader for the final Astoria experiment data
├── db/
│   ├── db.ts                 ← Vercel Postgres connection
│   ├── whoop-database.ts     ← WHOOP data queries
│   ├── strava-database.ts    ← Strava data queries
│   ├── rate-limiting.ts      ← Per-user rate limits
│   └── query-history.ts      ← Chat query logging
├── services/
│   ├── strava-token-service.ts  ← Token storage/refresh
│   ├── strava-sync.ts           ← Activity ingestion
│   └── token-refresh-service.ts ← Generic refresh logic
├── security/owner.ts         ← Who the owner is (ADMIN_EMAILS, ADMIN_USER_IDS)
├── security/route-auth.ts    ← Cron secret + owner session guards
├── chat/                     ← Site assistant: knowledge, limits, ledger, weekly figures
└── [whoop-client, strava-client].ts ← API client wrappers
```

---

## Backend (`backend/`)

FastAPI Python service deployed on Render. Handles data that requires server-side computation or long-running DB queries that don't fit Next.js API route limits.

```
backend/app/
├── main.py           ← FastAPI app, middleware registration
├── config/
│   ├── database.py   ← SQLAlchemy engine + session
│   ├── settings.py   ← Pydantic settings (from env)
│   └── redis.py      ← Redis connection (rate limiting)
├── models/
│   ├── user.py       ← User + OAuth token tables
│   ├── strava.py     ← Strava activity tables
│   └── ai_query.py   ← AI trainer tables
└── middleware/
    ├── rate_limiting.py
    └── logging.py
```

**Alembic migrations** — 19 revisions in `backend/alembic/versions/`. Always run via `alembic upgrade head`. Never edit applied migrations.

---

## Data Flow

### WHOOP Data Pipeline

```
GitHub Actions (cron-daily-data-fetch.yml, daily at 19:17 UTC)
  → /api/cron/daily-data-fetch
    → WHOOP API (HRV, sleep, recovery, strain)
      → Vercel Postgres
        → the fitness dashboard and the habits board read Postgres on the server (Recharts and SVG)
```

### Strava / Astoria Pipeline

```
GitHub Actions (cron-strava-monday-sync.yml)
  → /api/cron/strava-monday-sync
    → Strava API (activities)
      → Vercel Postgres
```

Astoria Conquest is a finished experiment (September to December 2025). Its three data files in
`public/data/astoria-conquest/` are final and nothing updates them. `src/lib/astoria/experiment.ts`
reads them when the site is built, and the page draws its own SVG map, with no map service.

### Site assistant

```
Visitor's question
  → ChatWidget (mounted once in the root layout; the About page opens the same one)
    → /api/chat
      → src/lib/chat/assistant.ts, the only place a model client is created
        1. identify the visitor (signed cookie); an approved FAQ question is answered
           word for word here, with no model call (spec 008, CHAT-1)
        2. admit the call in the Postgres ledger: weekly cap and visitor allowances
        3. call Groq once, with the prompt built from profile.ts and board.json
        4. settle what the call cost
    → on any failure, the recruiter fallback and a mailto link
```

The cap is 2 US dollars a week and holds without trusting the provider: each call first sets
aside the most that model can bill. The assistant has its own key (`CHAT_GROQ_API_KEY`) and its
own database login, which can read one view of approved weekly figures and no health table.
[Spec 008](specs/008-public-chat.md) is the full description. The
[local evaluation playbook](docs/playbooks/chat-evaluation.md) is separate from the deployed
assistant and reuses its real route and ledger; the grading proxy is never used by site visitors.

---

## OAuth Token Lifecycle

**Critical path** — both WHOOP and Strava tokens expire and must refresh automatically.

| Service | TTL | Refresh trigger |
|---------|-----|-----------------|
| Strava | ~6 hours | `strava-token-service.ts` checks expiry before each API call |
| WHOOP | varies | `token-refresh-service.ts` refreshes before the daily fetch and the manual collection |

**Storage:** Tokens stored in Vercel Postgres user table, never in `NEXT_PUBLIC_*` env vars or client bundle.

**Fail behavior:** If refresh fails, the dashboard shows a "reconnect" state — never serves stale data silently.

---

## Deployment

| Layer | Platform | Config file |
|-------|----------|-------------|
| Frontend | Vercel (git-based) | `vercel.json` |
| Backend | Render (Docker) | `render.yaml`, `backend/Dockerfile` |
| Database | Vercel Postgres | env var `DATABASE_URL` |
| Redis | Render managed | env var `REDIS_URL` |

**Frontend env vars** - see `.env.example`. The `NEXT_PUBLIC_` prefix is intentionally absent from all secrets. The site assistant needs `CHAT_GROQ_API_KEY`, `CHAT_GROQ_MODEL`, `CHAT_DATABASE_URL` and `CHAT_VISITOR_SECRET`; with any missing it shows its fallback and calls no model.

---

## What NOT to Change Without Discussion

1. **Token refresh logic** - `src/lib/services/strava-token-service.ts` and `src/lib/services/token-refresh-service.ts`. Breakage means silent data gaps.
2. **Alembic migration chain** — Never edit applied migrations. Always add new revisions.
3. **`ALLOW_PUBLIC_DASHBOARD_DATA`** - Defaults to `false`. Enabling it exposes real fitness data publicly and lets the site assistant quote the approved weekly figures. The private fitness charts get their written study findings from the server-side `DASHBOARD_STUDY_FINDINGS` setting, never from the repository.
4. **Cron secret validation** — `src/lib/security/route-auth.ts` protects all cron routes. Removing it exposes endpoints to public triggering.
5. **`src/app/layout.tsx`** — Root layout wraps everything. Changes here affect all pages.
6. **Owner lock** - `src/lib/security/owner.ts` decides who may sign in with WHOOP or connect Strava. Loosening it lets a stranger's account be saved and synced.
