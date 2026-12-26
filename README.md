# Mini Morning Brief

A watchlist and a factual daily brief built from end-of-day market data: close, day change,
volume ratio, previous 20-day high and low, and rule-based flags. No advice, targets or predictions.

**Live app:** _add your Vercel URL_

## Stack

Next.js, React, TypeScript, Tailwind CSS · Express, Zod · PostgreSQL, Prisma · Vitest · Docker Compose

```
Browser ── Next.js (apps/web) ──HTTPS/JSON──> Express (apps/api) ──Prisma──> PostgreSQL
                                                        ▲
                             CSV import (apps/api/src/import)
```

| Path | Contents |
|---|---|
| `apps/api/src/brief` | Rules (`engine.ts`), sentence template, database-to-brief service |
| `apps/api/src/import` | CSV validation (`parse.ts`), saving (`save.ts`), script (`run.ts`) |
| `apps/api/src/http` | Routes, input schemas, error handling |
| `apps/api/prisma` | Schema and migrations |
| `apps/web` | Pages, components, API client |
| `data/market_data.csv` | Sample data |

## Run with Docker

```bash
docker compose up --build
```

Starts PostgreSQL, applies migrations, imports the CSV and serves the web app on
http://localhost:3000 and the API on http://localhost:4000. `docker compose down -v` resets the data.

## Run without Docker

Needs Node 22 and PostgreSQL with an empty database called `morning_brief`.

```bash
npm ci
cp apps/api/.env.example apps/api/.env     # edit the connection strings if needed
cp apps/web/.env.example apps/web/.env.local
npm run db:migrate
npm run db:import
npm run dev:api      # terminal 1
npm run dev:web      # terminal 2
```

| Variable | Used by | Meaning |
|---|---|---|
| `DATABASE_URL` | API, import | PostgreSQL connection (pooled in production) |
| `DIRECT_URL` | migrations | Direct PostgreSQL connection; falls back to `DATABASE_URL` |
| `CORS_ORIGINS` | API | Comma-separated web origins |
| `PORT` | API | Defaults to 4000 |
| `NEXT_PUBLIC_API_URL` | web | API base URL, read at build time |

## Database

- `Instrument(symbol PK, name, sector)`
- `DailyPrice(symbol, date, open, high, low, close, volume)`, primary key `(symbol, date)`, index on `date`
- `WatchlistItem(symbol PK → Instrument, createdAt)`

## Bad and repeated rows

The sample has 445 data rows: 441 are imported.

| Line | Problem | Result |
|---|---|---|
| 145 | Missing volume | Rejected (line 176 holds the valid row for that day) |
| 153 | Exact copy of line 7 | Skipped as duplicate |
| 322 | Date `2026-13-01` | Rejected |
| 395 | Negative close, high below low | Rejected |

- A row is validated before duplicates are compared, so a broken row cannot block a good one.
- Identical rows: the first is kept.
- Valid rows that disagree for the same stock and day: all are rejected, as neither can be trusted.
- A broken line (for example an unclosed quote) is rejected alone.
- The first valid row sets a stock's name and sector; rows that differ are rejected.
- A changed row on re-import never overwrites the stored one; it is reported.
- Running the import again inserts nothing. Missing days are never filled in.

## Brief rules

"Previous 20 days" are that stock's 20 trading days before the brief date.

| Flag | Level | Rule |
|---|---|---|
| Large move | Critical | absolute day change ≥ 5% |
| Notable move | Caution | ≥ 2% and < 5% |
| Volume spike | Caution | volume ≥ 2 × previous 20-day average |
| New 20-day high / low | Info | close strictly above / below the previous 20 closes |

- Fewer than 21 trading days: "Not enough history", no flags.
- No row for a stock on the date: shown as unavailable and listed last. No earlier day is substituted.
- Order: highest level, then absolute day change, then symbol.
- Prices are compared as integer paise with cross-multiplication, so exact thresholds are exact.
  Rounding happens only for display, so a change just under 2% can display as 2.00% without a flag.

## API

| Request | Success | Errors |
|---|---|---|
| `GET /instruments` | 200 | |
| `GET /watchlist` | 200 | |
| `POST /watchlist` `{"symbol":"ALPHAENG"}` | 201 | 400 invalid, 404 unknown, 409 already added |
| `DELETE /watchlist/:symbol` | 204 | 400 invalid, 404 not in list |
| `GET /brief?date=YYYY-MM-DD` | 200 (latest date by default) | 400 invalid date, 404 no data |
| `GET /health` | 200 | |

Errors look like `{"error":{"code":"UNKNOWN_SYMBOL","message":"Unknown symbol: NOPE"}}`.

## Checks

```bash
npm test && npm run lint && npm run typecheck && npm run build
```

## Deployment (Neon + two Vercel projects)

1. Create a Neon project. Copy the **pooled** and **direct** connection strings.
2. From your machine, put them in `apps/api/.env` as `DATABASE_URL` and `DIRECT_URL`, then run
   `npm run db:migrate && npm run db:import`.
3. Push the repository to GitHub.
4. Vercel project 1: Root Directory `apps/api`. Set `DATABASE_URL` (pooled) and `CORS_ORIGINS`.
5. Vercel project 2: Root Directory `apps/web`. Set `NEXT_PUBLIC_API_URL` to the API's `https://` URL.
6. Set `CORS_ORIGINS` in project 1 to the web URL (no trailing slash) and redeploy it.
7. Check `<api-url>/health` and `<api-url>/brief`, then add stocks in the web app.

## Decisions and trade-offs

- **Express over NestJS:** five endpoints do not need a framework with modules and injection.
- **Node.js import:** shares validation and types with the API.
- **No repository layer:** services call Prisma directly; rules stay pure and tested without a database.
- **Brief computed on request:** simple and always current; reads at most 21 rows per watched stock.

## Limitations and next steps

- One shared watchlist with no sign-in, so anyone with the live link can change it.
- No rate limiting.
- API tests cover rejected requests only; database and UI behaviour are checked by hand.
- `npm audit` reports advisories in Prisma's command-line dependencies; review before wider use.

## Time spent

_Add your actual hours._
