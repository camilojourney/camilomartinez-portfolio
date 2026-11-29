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
- `/whoop-dashboard` redirects to `/apps/fitness-dashboard`. The weekly scatter compares average or summed daily strain with average recovery for each Monday-start week in the available WHOOP records. Only dates with both measures count, excluding days with zero strain or recovery of exactly 0 or 5. Partial weeks report their observed day count. With explicit dashboard data sharing enabled, the second panel compares weekly HRV (RMSSD, milliseconds) from linked non-nap sleeps with same-cycle strain, by local wake date. Missing or disabled history shows no values. Daily HRV and pulse remain server-side. The weekly strain target is a personal goal, not a recovery optimum.
- The fitness dashboard's **Week in context** compares the latest recorded week through its last recovery date with the same weekdays in the preceding four calendar weeks. It shows average morning recovery, summed strain, logged training days, hours asleep and red mornings. Rest-week flags use load above 110% of usual or two consecutive below-usual recovery periods. These are descriptive comparisons, not prescriptions.
- Morning history, when connected, supports seven-day vs trailing 30-day HRV/resting heart rate, and a Sunday check for three consecutive declines in the 30-day HRV mean with green weekly recovery. Missing history or incomplete windows cannot trigger an affirmative flag.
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
