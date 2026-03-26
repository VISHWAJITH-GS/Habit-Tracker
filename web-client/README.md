# Habit Tracker Web Client

This web app is powered by:
- React + TypeScript + Vite
- MongoDB-backed REST API (in `../api-server`)

## Environment

Create `web-client/.env`:

```env
VITE_GEMINI_API_KEY=<optional>
VITE_API_BASE_URL=http://localhost:4000
```

## Development

From workspace root:

```bash
npm run dev:api
npm run dev:web
```

Or run each project directly:

```bash
cd api-server && npm run dev
cd web-client && npm run dev
```

## Production Build

```bash
npm run build:web
```

## Features Using Live MongoDB Data

- Month heatmap is computed from actual task completion status.
- Day view shows real pending/completed tasks for today.
- Stats view shows aggregated values from API (`/api/stats/:userId`).

## Verification / Smoke Tests

With API running:

```bash
npm run test:smoke
```

This validates:
- API health
- task create
- range query
- stats aggregation
