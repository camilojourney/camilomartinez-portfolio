# Camilo Martinez Portfolio - Site Structure & Architecture

## Overview

The portfolio uses a Next.js App Router frontend on Vercel and a FastAPI Python backend on Render. It includes static portfolio pages and data-intensive fitness dashboards.

See [ARCHITECTURE.md](../ARCHITECTURE.md) for the current system overview, directory structure, frontend rendering conventions, backend and deployment.

## Data Flow

The WHOOP and Strava pipelines are documented in [ARCHITECTURE.md](../ARCHITECTURE.md). See [spec 008](008-public-chat.md) for the site assistant's request flow and usage limits.

## Security & Middleware

See the backend and OAuth token lifecycle sections of [ARCHITECTURE.md](../ARCHITECTURE.md) for middleware, authentication and data access constraints. The site assistant's separate access and accounting rules are documented in [spec 008](008-public-chat.md).
