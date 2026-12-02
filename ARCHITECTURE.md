# Архітектура

## Загальна схема

```
Браузер ──/api──▶ Vite proxy (dev) / rewrite хостингу (prod) ──▶ NestJS ──▶ Open-Meteo
                                                                  │
                                                                  └──▶ PostgreSQL (користувачі, сесії, улюблені, історія)
```

- Браузер ходить лише на свій origin (`/api`): cookie-сесія без CORS і без `SameSite=None`.
- Бекенд — єдина точка доступу до Open-Meteo: кешування, нормалізація відповіді, rate limiting, приховані деталі провайдера (його можна замінити, не чіпаючи фронт).

## Бекенд (`apps/api`)

| Модуль | Відповідальність |
|---|---|
| `weather/` | `OpenMeteoClient` (HTTP, таймаут 8 с, 502 при збої), `weather.mapper` (snake_case-серії → camelCase-об'єкти), `WeatherService` (кеш), `WeatherController` |
| `auth/` | Реєстрація/вхід (scrypt), сесії в БД (у cookie — випадковий токен, у БД — його sha256), `AuthGuard`, `@CurrentUser()` |
| `places/` | Улюблені (ідемпотентне додавання, ліміт 12) і нещодавні міста (upsert + обрізання до 8 в одній транзакції) |
| `health/` | `/health` без БД (для keep-alive) і `/health/db` |

### Кешування (`weather/ttl-cache.ts`)

Власний in-memory `TtlCache` замість `@nestjs/cache-manager`, бо потрібні три речі одразу:

1. **TTL + LRU** — прогноз 10 хв, якість повітря 30 хв, геокодинг 24 год; не більше N записів.
2. **Дедуплікація запитів** — 20 паралельних запитів на одне місто дають один запит до Open-Meteo (спільний `Promise` в `inFlight`).
3. **Stale-if-error** — якщо Open-Meteo впав, віддаємо прострочене значення (до години).

Ключ — координати, округлені до 4 знаків (~11 м), тому «той самий» Київ з різних джерел потрапляє в один запис. Те саме округлення використовується для унікальності улюблених у БД (`@@unique([userId, latitude, longitude])`).

Якість повітря — другорядні дані: якщо цей запит падає, прогноз усе одно повертається з `airQuality: null`.

### Валідація і безпека

- `ValidationPipe` з `whitelist` + `forbidNonWhitelisted` + `transform` (рядки з query → числа).
- Rate limiting: 300 запитів/хв загалом, 60/хв на погоду, 5–10/хв на auth.
- Однакова помилка й однаковий час відповіді для неіснуючого email і неправильного пароля (фіктивний scrypt).
- `httpOnly` + `SameSite=Lax` cookie; `secure` у production.

## Фронтенд (`apps/web`)

| Шар | Файли | Що робить |
|---|---|---|
| API | `api/client.ts`, `api/endpoints.ts`, `api/types.ts` | Обгортка над `fetch`, `ApiError`, типи контракту |
| Composables | `useCitySearch`, `useWeather`, `useGeolocation` | Debounce, `AbortController` проти race conditions, скасування при `onScopeDispose` |
| Stores (Pinia, setup stores) | `auth`, `settings`, `places` | Сесія; одиниці (localStorage + профіль); улюблені з оптимістичним видаленням і відкатом |
| Lib | `units`, `time`, `weather-codes`, `aqi`, `place` | Чисті функції — легко тестуються |
| Views | `HomeView`, `WeatherView`, `AuthView` | Lazy-роути (окремі чанки), Chart.js в окремому чанку |

Рішення, які варто знати:

- **Місто в URL**, а не в сторі: сторінку можна оновити й поділитися посиланням.
- **Бекенд віддає лише метрику**, конвертація °C/°F — на фронті (`lib/units.ts`). Перемикання одиниць не робить нових запитів.
- **Час без часових поясів браузера.** Open-Meteo з `timezone=auto` віддає локальний час міста без зсуву (`2026-12-02T13:00`). Його не можна пропускати через `new Date()` — браузер застосує свій пояс. Тому `lib/time.ts` читає години з рядка.
- **Гість vs користувач.** Нещодавні міста гостя — у `localStorage`, користувача — на бекенді; стор приховує цю різницю від компонентів.
- **Open redirect.** Після входу повертаємо лише на внутрішні шляхи (`/…`, але не `//…`).

## Тести

| Де | Що |
|---|---|
| `apps/api/src/**/*.spec.ts` | `TtlCache` (TTL, дедуплікація, stale-if-error, LRU), мапер, хешування паролів |
| `apps/api/test/app.e2e-spec.ts` | Реальна PostgreSQL + замоканий `fetch`: пошук, кеш, 400/502, реєстрація/вхід, ізоляція улюблених між користувачами, обрізання історії, налаштування |
| `apps/web/src/**/__tests__` | Утиліти, `useCitySearch` (debounce, abort, помилки) з fake timers, `SearchBox` (клавіатура, миша, порожній стан), стор `places` (localStorage, відкат оптимістичного оновлення) |

`apps/web/vitest.setup.ts`: Node 25+ має власний глобальний `localStorage`, який перекриває jsdom; setup повертає реалізацію jsdom.
