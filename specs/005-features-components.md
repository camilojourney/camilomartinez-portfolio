# Camilo Martinez Portfolio - Features & Components

## Core Features

The portfolio syncs WHOOP sleep and recovery data and Strava workouts, presents fitness analytics charts and an Astoria run map, and provides system health checks. See [ARCHITECTURE.md](../ARCHITECTURE.md) for the current features, data pipelines and API routes.

The site assistant, including streaming responses and usage limits, is described in [spec 008](008-public-chat.md).

## UI Components and Libraries

See the frontend section of [ARCHITECTURE.md](../ARCHITECTURE.md) for component organization and rendering conventions. Frontend dependencies are declared in [package.json](../package.json).

## Integrations
- WHOOP: NextAuth sign-in (`/api/auth/[...nextauth]`), limited to the owner.
- Strava: connected by the owner through `/api/auth/strava/authorize` and `/api/auth/strava/callback`; the weekly sync runs as `POST /api/cron/strava-monday-sync`, which requires `CRON_SECRET`.
