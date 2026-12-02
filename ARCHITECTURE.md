# Архітектура Skyline

Коротко: **Vue SPA** показує погоду, **NestJS API** бере дані з Open-Meteo, кешує їх і зберігає дані користувачів у **PostgreSQL**.

## Як проходить запит

```
Браузер ──/api/*──▶ Vercel (rewrite) ──▶ Render: NestJS ──▶ Open-Meteo (погода, геокодинг, якість повітря)
   ▲                  у dev: Vite proxy        │
   └── статика SPA                              └──▶ Neon: PostgreSQL (користувачі, сесії, улюблені, історія)
```

1. Користувач відкриває місто → Vue робить `GET /api/weather?lat=…&lon=…` на **свій же домен**.
2. Vercel (у dev — Vite) перенаправляє запит на NestJS. Для браузера це один origin, тому cookie сесії працює без CORS.
3. NestJS валідує параметри, шукає прогноз у кеші; якщо немає — паралельно запитує Open-Meteo (прогноз + якість повітря), нормалізує відповідь і віддає один JSON.
4. Vue рендерить картки й графік; °C/°F конвертуються на клієнті без нових запитів.

## Технології: що, навіщо і як

### Фронтенд — `apps/web`

| Технологія | Навіщо | Як використовується |
|---|---|---|
| **Vue 3.5** + `<script setup>` + TypeScript | Реактивний UI з мінімумом коду, типобезпека | Компоненти в `src/components`, сторінки в `src/views`; реактивна деструктуризація props, `useTemplateRef`, `useId` |
| **Vite** | Миттєвий dev-сервер (нативний ESM) і швидка збірка | `vite.config.ts`: alias `@`, proxy `/api → :3100`, Chart.js винесено в окремий чанк |
| **Vue Router** | Сторінки й URL як джерело стану | Місто кодується в query (`/weather?lat=&lon=&name=`) — сторінку можна оновити чи поширити; lazy-роути; гард перевіряє сесію |
| **Pinia** (setup stores) | Глобальний стан, спільний для сторінок | `auth` — користувач; `settings` — °C/°F (localStorage + профіль); `places` — улюблені й історія з оптимістичними оновленнями |
| **Composables** | Повторно використовувана логіка з побічними ефектами | `useCitySearch` (debounce 300 мс + `AbortController` проти race conditions), `useWeather`, `useGeolocation` |
| **Chart.js** / vue-chartjs | Графік температури й імовірності опадів | Мішаний графік (лінія + стовпці) у `HourlyChart.vue`, кольори з CSS-змінних (світла/темна тема) |
| **Vitest** + Vue Test Utils | Тести на тому ж конвеєрі, що й Vite | Утиліти, composables (fake timers), компоненти, стори |

### Бекенд — `apps/api`

| Технологія | Навіщо | Як використовується |
|---|---|---|
| **NestJS 12** (ESM) | Модульна структура, DI, guards/pipes з коробки | Модулі `weather`, `auth`, `places`, `health`; глобальний префікс `/api` |
| **Prisma 7** + `@prisma/adapter-pg` | Типобезпечний доступ до БД і міграції | Схема в `prisma/schema.prisma`, клієнт генерується в `src/generated`, міграції застосовуються під час білду |
| **PostgreSQL** (Neon) | Надійне зберігання користувачів і їхніх даних | Унікальність улюблених за `(userId, lat, lon)`; координати округлені до 4 знаків |
| **class-validator** + `ValidationPipe` | Валідація вхідних даних | DTO для query/body; невідомі поля відхиляються (`forbidNonWhitelisted`) |
| **@nestjs/throttler** | Захист від зловживань і від вичерпання лімітів Open-Meteo | 300 запитів/хв загалом, 60/хв на погоду, 5–10/хв на вхід і реєстрацію |
| **Власний `TtlCache`** | Менше запитів до Open-Meteo, стійкість до його збоїв | TTL + LRU, дедуплікація паралельних запитів, stale-if-error (див. нижче) |
| **scrypt** (`node:crypto`) | Хешування паролів без нативних залежностей | Сесія = випадковий токен у httpOnly-cookie, у БД лише його sha256 |
| **Vitest** + Supertest | Unit- і e2e-тести | e2e на справжній PostgreSQL із замоканим `fetch` до Open-Meteo |

### Інфраструктура

| Що | Де | Навіщо |
|---|---|---|
| Фронт | **Vercel** (`apps/web/vercel.json`) | CDN для статики; rewrite `/api/*` на Render; SPA fallback; CSP і заголовки безпеки |
| API | **Render** (`render.yaml`) | Node-сервер; міграції під час білду; безкоштовний інстанс «засинає» — UI показує тост, якщо запит довший за 4 с |
| БД | **Neon** | Безкоштовний PostgreSQL у Франкфурті, поруч із Render |
| CI | **GitHub Actions** (`.github/workflows/ci.yml`) | Типи, лінт, тести обох застосунків і e2e на PostgreSQL на кожен пуш |
| Локально | `docker-compose.yml`, pnpm workspaces | Postgres на порту 5434; `pnpm dev` запускає обидва застосунки |

## Як працює кеш погоди

`apps/api/src/weather/ttl-cache.ts`, використовується у `WeatherService`:

- **TTL + LRU**: прогноз — 10 хв, якість повітря — 30 хв, пошук міст — 24 год; найдавніші записи витісняються.
- **Дедуплікація**: якщо 20 людей одночасно відкрили одне місто, до Open-Meteo піде один запит — решта чекають той самий `Promise`.
- **Stale-if-error**: якщо Open-Meteo недоступний, повертається останнє відоме значення (до години після закінчення TTL).
- Ключ — координати, округлені до ~11 м. Якість повітря необов'язкова: якщо цей запит упав, прогноз повертається з `airQuality: null`.

## Точки входу

| Що | Файл |
|---|---|
| Старт фронтенду | `apps/web/index.html` → `apps/web/src/main.ts` (Pinia, Router, `App.vue`) |
| Маршрути й гард сесії | `apps/web/src/router/index.ts` |
| Усі HTTP-запити фронту | `apps/web/src/api/client.ts` (обгортка над `fetch`), `apps/web/src/api/endpoints.ts` |
| Головна / сторінка міста / вхід | `apps/web/src/views/HomeView.vue`, `WeatherView.vue`, `AuthView.vue` |
| Старт API | `apps/api/src/main.ts` → `src/setup-app.ts` (префікс `/api`, cookies, валідація) |
| Реєстрація модулів | `apps/api/src/app.module.ts` |
| Погода | `apps/api/src/weather/weather.controller.ts` → `weather.service.ts` → `open-meteo.client.ts` + `weather.mapper.ts` |
| Вхід і сесії | `apps/api/src/auth/` (`auth.controller.ts`, `auth.guard.ts`) |
| Улюблені й історія | `apps/api/src/places/` |
| Схема БД і міграції | `apps/api/prisma/schema.prisma`, `apps/api/prisma/migrations/` |
| Деплой | `render.yaml`, `apps/web/vercel.json` |

## Неочевидні рішення

- **Бекенд віддає лише метричні одиниці.** Конвертація °C/°F — у `apps/web/src/lib/units.ts`, тож перемикання одиниць не робить нових запитів.
- **Час не проходить через `new Date()`.** Open-Meteo віддає локальний час міста без часового поясу (`2026-12-02T13:00`); браузер зсунув би його на свій пояс. `lib/time.ts` читає години прямо з рядка.
- **Гість і користувач.** Історію гостя стор `places` зберігає в localStorage, а користувача — на бекенді; компоненти різниці не бачать.
- **Без open redirect.** Після входу повертаємо лише на внутрішні шляхи (`/…`, але не `//…`).
- **`apps/web/vitest.setup.ts`.** Node 25+ має власний глобальний `localStorage`, який у тестах перекриває jsdom; setup повертає реалізацію jsdom.
