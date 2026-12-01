# Architecture — camilomartinez-portfolio

> Guided tour of the actual codebase. WHY things are built, not just WHAT.
> **Last Updated:** 2026-11-19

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
│   ├── AI Chatbot (OpenAI-compatible streaming)                │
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
  - `about/` — About page with AI chatbot
  - `apps/` — Live data apps index + individual app pages
    - `whoop-app/` — WHOOP fitness dashboard (auth-gated)
    - `astoria-conquest/` — Strava map challenge
    - `fitness-dashboard/` — Analytics charts
  - `projects/` — Portfolio project showcases
  - `blog/` — MDX blog posts
  - `live-data/` — Real-time fitness data view
  - `signin/` — NextAuth sign-in page
- `api/` — Next.js API routes (see below)
- `ai-trainer/` — AI self-improvement trainer (experimental)
- `whoop-dashboard/` — Alternative WHOOP dashboard view

**Key constraint:** Server Components by default. Only add `"use client"` when interactivity requires it (event handlers, browser APIs, hooks).

### API Routes (`src/app/api/`)

| Route group | Purpose |
|-------------|---------|
| `auth/[...nextauth]` | NextAuth session management |
| `auth/whoop/refresh` | WHOOP OAuth token refresh |
| `auth/strava/` | Strava OAuth flow (authorize → callback) |
| `strava/sync/` | Historical and weekly Strava sync triggers |
| `cron/` | Scheduled jobs, see below for what calls them |
| `chat/` | AI chatbot (streaming, feedback, evaluation) |
| `astoria/` | Strava GPS data → map overlay computation |
| `actions/` | Manual data fetch triggers |
| `health/` | Health check endpoint |

**Cron jobs** (`daily-data-fetch` is called by `.github/workflows/cron-daily-data-fetch.yml` and `strava-monday-sync` by `.github/workflows/cron-strava-monday-sync.yml`; the other cron routes have no scheduled caller in this repository):
- `daily-data-fetch` — WHOOP data pull. Resumes from the newest stored recovery, so a missed run is refilled by the next one, then rewrites the weekly habits (`weekly_habits_summary`). Recovery: [docs/playbooks/whoop-sync.md](docs/playbooks/whoop-sync.md)
- `strava-monday-sync` — Weekly Strava activity sync
- `strava-weekly-sync` — Full weekly sync
- `astoria-update` — Recompute Astoria street coverage
- `refresh-views` — Materialize database views
- `evaluate-chats` — Score chatbot conversations

### Components (`src/components/`)

```
components/
├── ui/            ← UI primitives (button.tsx, Card, TechFlowModal)
├── shared/        ← Layout components used across pages
│   ├── site-header.tsx    - Shared navigation
│   ├── page-shell.tsx     - Header and measured content column
│   ├── theme-toggle.tsx   - Appearance control
│   └── footer.tsx         - Rendered once by the root layout
├── features/      ← Feature-specific components
│   ├── whoop/     - WHOOP dashboard charts (Recharts); the habits board draws its own SVG
│   ├── astoria-conquest/ — Map components (Leaflet)
│   ├── blog/      — MDX rendering
│   ├── auth/      — Auth buttons + provider
│   └── Chatbot.tsx / GlobalChatbot.tsx
└── projects/      - Project index and shared case-study primitives
```

### Library (`src/lib/`)

```
lib/
├── auth.ts / auth-server.ts  ← NextAuth config + server helpers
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
├── security/route-auth.ts    ← Cron secret + session guards
├── openai.ts                 ← Chat provider resolver + client factory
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
        → /api/whoop/data (read endpoint)
          → WHOOP Dashboard components (Recharts)
```

### Strava / Astoria Pipeline

```
Manual trigger (no scheduled caller in this repository)
  → /api/strava/sync/weekly
    → Strava API (activities with GPS)
      → Vercel Postgres (strava_runs table)
        → /api/astoria/covered-streets
          → AstoriaMap component (Leaflet)
```

### AI Chatbot

```
User message
  → ChatWidget
    → /api/chat (streaming)
    → resolve chat provider (proxy → Groq → OpenAI)
      → authoritative recruiter facts from src/data/recruiter.ts
      → OpenAI-compatible chat completions API
    → on API failure, render the grounded recruiter fallback and mailto link
```

`src/data/recruiter.ts` owns current target roles, location, and work modes;
its email comes from the public contact and profile links in `src/lib/site.ts`.
The chat system prompt treats recruiter facts as authoritative over older
knowledge-base content.

---

## OAuth Token Lifecycle

**Critical path** — both WHOOP and Strava tokens expire and must refresh automatically.

| Service | TTL | Refresh trigger |
|---------|-----|-----------------|
| Strava | ~6 hours | `strava-token-service.ts` checks expiry before each API call |
| WHOOP | varies | `/api/auth/whoop/refresh` called by cron + on-demand |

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

**Frontend env vars** - see `.env.example`. The `NEXT_PUBLIC_` prefix is intentionally absent from all secrets. The chat route checks `AI_PROXY_API_KEY` first for existing OpenAI-compatible proxy deployments, then `GROQ_API_KEY` with the default `llama-3.3-70b-versatile` model, then `OPENAI_API_KEY` with the default `gpt-4.1-mini` model.

---

## What NOT to Change Without Discussion

1. **Token refresh logic** — `src/lib/services/strava-token-service.ts` and `/api/auth/whoop/refresh`. Breakage means silent data gaps.
2. **Alembic migration chain** — Never edit applied migrations. Always add new revisions.
3. **`ALLOW_PUBLIC_DASHBOARD_DATA`** - Defaults to `false`. Health data is personal. Changing this exposes real fitness data publicly. The written study findings shown with the private fitness charts are private too: they come from the server-side `DASHBOARD_STUDY_FINDINGS` setting, never from the repository.
4. **Cron secret validation** — `src/lib/security/route-auth.ts` protects all cron routes. Removing it exposes endpoints to public triggering.
5. **`src/app/layout.tsx`** — Root layout wraps everything. Changes here affect all pages.
