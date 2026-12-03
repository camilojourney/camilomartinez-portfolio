# Camilo Martinez Portfolio - Features & Components

## Core Features
| Feature | Description | Tech |
|---------|-------------|------|
| **Fitness Data Ingestion** | Sync WHOOP sleep/recovery + Strava workouts | OAuth2 APIs, Celery tasks |
| **AI Analytics** | RAG-powered insights (OpenAI-compatible chat + pgvector embeddings) | Provider chain, vector search on docs/schema |
| **Dashboards** | Interactive charts (sleep trends, workout maps) | Recharts, SVG map |
| **AI Coach** | Streaming chat for personalized advice | Server-Sent Events, Suspense |
| **Rate-Limited Queries** | 5 AI queries/day (Redis-enforced) | Custom middleware |
| **Health Checks** | System/integration status | FastAPI endpoints |

## UI Components Catalog
### Primitives (shadcn/ui)
| Component | Usage |
|-----------|-------|
| Button, Card, Dialog | Forms, modals |
| Table, Chart | Data display |
| Map (SVG) | Astoria run routes |

### Domain Components
```
components/
├── charts/
│   ├── SleepTrendChart.tsx     # Line chart w/ date-fns
│   └── WorkoutSummary.tsx      # Bar chart (Recharts)
├── features/
│   ├── WhoopCard.tsx           # Recovery/sleep snapshot
│   ├── StravaTimeline.tsx      # Activity feed
│   └── AIChatBubble.tsx        # Streaming responses
└── layout/
    ├── Navbar.tsx              # Responsive nav
    └── DashboardShell.tsx      # Sidebar + main
```

## Key Libraries & Hooks
| Library | Purpose |
|---------|---------|
| `framer-motion` | Page transitions, animations |
| `@radix-ui/react-slot` | Composite primitives |
| `date-fns-tz` | Timezone-aware formatting |
| `next-mdx-remote` | Blog/projects (MDX) |
| `next-auth` | Auth sessions |

**State Management**:
- Server: Actions + `cache/revalidate`.
- Client: Zustand (microstores per feature), React Query (API caching).

## Integrations
- WHOOP: NextAuth sign-in (`/api/auth/[...nextauth]`), limited to the owner.
- Strava: connected by the owner through `/api/auth/strava/authorize` and `/api/auth/strava/callback`; the weekly sync runs as `POST /api/cron/strava-monday-sync`, which requires `CRON_SECRET`.

*Generated: 2026-02-07*
