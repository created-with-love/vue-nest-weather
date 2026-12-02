# Skyline — Vue 3 + NestJS weather app

[![CI](https://github.com/created-with-love/vue-nest-weather/actions/workflows/ci.yml/badge.svg)](https://github.com/created-with-love/vue-nest-weather/actions/workflows/ci.yml)

**Live demo: https://vue-nest-weather.vercel.app**

Search any city and get current conditions, a 24-hour chart, a 7-day forecast and air quality. Signed-in users keep favorite cities, recent searches and °C/°F preference in their profile.

Weather data comes from [Open-Meteo](https://open-meteo.com) — free, no API key. The NestJS backend proxies and caches it, so the browser never talks to the provider directly.

## Screenshots

![City page on desktop: current weather, 24-hour chart, 7-day forecast, air quality and details](docs/screenshots/desktop-city.png)

![City search with autocomplete](docs/screenshots/desktop-search.png)

<p align="center">
  <img src="docs/screenshots/mobile-city-dark.png" width="280" alt="City page on a phone, dark theme">
  &nbsp;
  <img src="docs/screenshots/mobile-forecast-dark.png" width="280" alt="7-day forecast and air quality on a phone, dark theme">
</p>

## Stack

| | |
|---|---|
| **Frontend** (`apps/web`) | Vue 3.5 (`<script setup>`, TypeScript), Vite, Vue Router, Pinia, Chart.js via vue-chartjs, Vitest + Vue Test Utils |
| **Backend** (`apps/api`) | NestJS 12 (ESM), Prisma 7, PostgreSQL 17, class-validator, @nestjs/throttler, Vitest + Supertest |
| **Tooling** | pnpm workspaces, oxlint + ESLint, Prettier, GitHub Actions |

## Features

- City autocomplete with debounce, request cancellation and full keyboard support (ARIA combobox); Cyrillic queries search in Ukrainian
- "My location" via the Geolocation API
- Current weather, hourly strip + temperature / chance-of-rain chart, 7-day forecast with a shared temperature scale, air quality (European AQI), wind, pressure, UV, sunrise/sunset
- The city lives in the URL (`/weather?lat=…&lon=…&name=…`), so pages are shareable and survive reloads
- Accounts with email + password (scrypt, httpOnly session cookie); favorites with optimistic updates; recent cities (server-side for users, `localStorage` for guests); °C/°F synced to the profile
- Light and dark themes, responsive down to 320 px, skeleton loading states

## Getting started

Requirements: Node 22.18+ (or 24), pnpm, Docker.

```bash
pnpm install
cp .env.example .env
docker compose up -d                          # PostgreSQL on localhost:5434
pnpm --filter api exec prisma migrate deploy
pnpm dev                                      # API on :3100, web on :5173
```

Open http://localhost:5173. In development Vite proxies `/api` to the NestJS server, so the session cookie is same-origin and no CORS setup is needed.

## Scripts

| Command | What it does |
|---|---|
| `pnpm dev` | Run API and web in watch mode |
| `pnpm test` | Unit tests for both apps |
| `pnpm e2e` | API end-to-end tests (needs the database; Open-Meteo is mocked) |
| `pnpm build` | Production build of both apps |
| `pnpm --filter web type-check` | `vue-tsc` type check |

## Deployment

Everything runs on free tiers:

| Piece | Host | Notes |
|---|---|---|
| Frontend | Vercel (Hobby) | Root directory `apps/web`; [`vercel.json`](apps/web/vercel.json) rewrites `/api/*` to the API (same-origin cookies), SPA fallback, CSP and security headers |
| API | Render (free) | Blueprint in [`render.yaml`](render.yaml); migrations run during the build |
| Database | Neon (free) | Frankfurt region, next to Render; use the **direct** (non-pooled) connection string |

The free Render instance sleeps when idle, so the first request after a pause can take up to a minute. The UI shows a "waking up the server" notice for any request slower than 4 seconds.

## API

All routes are under `/api`.

| Method | Route | Auth | Description |
|---|---|---|---|
| GET | `/places/search?q=&lang=` | — | City search (geocoding) |
| GET | `/weather?lat=&lon=` | — | Current + 24h + 7 days + air quality |
| POST | `/auth/register`, `/auth/login` | — | Email + password, sets `sid` cookie |
| POST | `/auth/logout` | — | Ends the session |
| GET | `/auth/me` | — | Current user or `null` |
| PATCH | `/auth/settings` | ✓ | `{ units: "metric" \| "imperial" }` |
| GET / POST | `/favorites` | ✓ | List / add (idempotent, max 12) |
| DELETE | `/favorites/:id` | ✓ | Remove |
| GET / POST / DELETE | `/recent` | ✓ | Recently viewed cities (last 8) |
| GET | `/health`, `/health/db` | — | Liveness / DB check |

Architecture overview (in Ukrainian): [ARCHITECTURE.md](ARCHITECTURE.md) — technologies and why they were chosen, request flow, entry points.

## Attribution

Weather data by [Open-Meteo.com](https://open-meteo.com/), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The free Open-Meteo API is for non-commercial use.

## License

[MIT](LICENSE)
