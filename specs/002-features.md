# 002 - Current Features

## Core Features

### 1. Fitness Data Ingestion
**How it Works**:
- OAuth flows via `/api/integrations` (Strava/WHOOP).
- Scripts: `scripts/data/get-workout-data.js`, `load-astoria-streets.js`.
- Decodes polylines (@mapbox/polyline, Turf.js).
- Stores: Postgres tables (workouts, sleep, geo).

**Endpoints**:
- `POST /api/integrations/strava/webhook`
- `GET /api/analytics/workouts`

### 2. Dashboards & Visualizations
**Pages** (`src/app/`):
- `/whoop-dashboard` redirects to `/apps/fitness-dashboard`. Always shown: the daily strain calendar with its three figures, and Training analytics (monthly hours by sport, the yearly split and monthly training days), which reach the browser as monthly totals, never as single workouts. Shown only with explicit dashboard data sharing enabled (`ALLOW_PUBLIC_DASHBOARD_DATA=true`), and not read from the database otherwise: Weekly Average Strain vs. Recent Pace, Strain vs. Recovery/HRV/Sleep, Daily strain bands and Hard-day spacing. Those sections pair a day's strain with recovery, HRV, sleep score and REM from the linked non-nap sleep ending the next local morning, by day or by Monday-start week. Zero strain and recovery of exactly 0 or 5 are excluded, missing readings never create dots and gaps never count as next-day matches. Every figure is computed on the server on each request. The written study findings beside those charts (takeaways, conclusions, methods lines) are private text that is never kept in the repository: the server reads them from `DASHBOARD_STUDY_FINDINGS` only when sharing is enabled, and without them the charts show with no written findings. The plots describe associations, not effects.
- `/ai-trainer`: AI recommendations.
- `/(main)`: Landing/portfolio views.
- Maps: Leaflet + Turf for Astoria conquest (walkability).

**Tech**:
- Framer Motion (animations).
- MDX for project docs.

### 3. AI Insights
**Routers** (`/api/ai`):
- OpenAI-compatible chat integration for analytics.
- RAG over schema/docs (pgvector embeddings).
- Rate-limited (Redis, 5/day free).

**Examples**:
- Sleep optimization.
- Training load balancing.

### 4. Authentication & Security
- NextAuth v5 (providers: credentials/OAuth).
- Backend: JWT (python-jose), bcrypt.
- Middleware: Rate limits, CORS.

### 5. Admin & Tools
- `/api/ai-admin`: Human-in-loop.
- `/api/tools`: Utilities (e.g., map generation).
- Health: `/health`, `/`.

### 6. Geo-Spatial (Astoria Conquest)
- OSMnx + geopandas for street networks.
- Scripts: `map:setup`, `map:update`.
- Turf.js for bbox, convex hull, etc.

## Feature Matrix

| Feature | Status | Dependencies | Tests |
|---------|--------|--------------|-------|
| Data Ingestion | ✅ Live | Strava/WHOOP API | `test:strava` |
| Dashboards | ✅ Live | Recharts/Leaflet | Manual |
| AI Insights | ✅ Beta | OpenAI-compatible chat provider | `test:whoop` |
| Auth | ✅ Live | NextAuth | - |
| Maps | ✅ MVP | Turf/OSMnx | `db:setup` |
| Rate Limiting | ✅ Enforced | Redis | - |

## Acceptance Criteria
- [ ] All pages render without errors.
- [ ] Data flows: Wearable → DB → Viz.
- [ ] AI generates coherent insights.
- [ ] Maps interactive (zoom/pan).
