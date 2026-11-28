# Getting started (local development)

How to run Artsheaven on your machine: the storefront (TanStack Start + Vite),
the API (NestJS + Prisma), and the backing services (Postgres, Redis, Mailpit).

## What runs where

| Piece | Where it runs | URL |
|---|---|---|
| Storefront | `npm run dev` in repo root | http://localhost:8080 |
| API | `npm run start:dev` in `apps/api` | http://localhost:4000/api/v1 |
| API health | — | http://localhost:4000/api/v1/health |
| Postgres 16 | Docker (`artsheaven-db`) | `localhost:5432` (user/pass/db: `artsheaven`) |
| Redis 7 | Docker (`artsheaven-redis`) | `localhost:6379` |
| Mailpit (dev inbox) | Docker (`artsheaven-mailpit`) | http://localhost:8025 |

Seeded admin login: `admin@artsheaven.local` / `ChangeMe123!` (dev only).

## Prerequisites

- Node.js 20+ and npm
- Docker Desktop, running

---

## Daily start (already set up)

Open three terminals from the repo root.

**1. Backing services**

```sh
docker compose -f infrastructure/docker-compose.yml up -d db redis mailpit
```

**2. API**

```sh
cd apps/api
npm run start:dev
```

Ready when you see `Nest application successfully started`.

**3. Storefront**

```sh
npm run dev
```

Open http://localhost:8080.

> Port 8080 must be free. If Vite prints `Port 8080 is in use, trying another one...`,
> an old dev server is still running. Close it instead of using the new port, because the API
> only allows CORS from `http://localhost:8080` and `http://localhost:5173`
> (`APP_URL` in `apps/api/.env`).

After pulling new commits, also run:

```sh
npm install                       # root, if package.json changed
cd apps/api && npm install        # if apps/api/package.json changed
npx prisma generate               # in apps/api, if prisma/schema.prisma changed
npx prisma migrate deploy         # in apps/api, if new migrations arrived
```

---

## First-time setup (fresh clone)

```sh
# 1. Install dependencies
npm install
cd apps/api && npm install && cd ../..

# 2. Environment files (never commit these)
cp .env.example .env.local                    # storefront
cp apps/api/.env.example apps/api/.env        # API
#   PowerShell: Copy-Item .env.example .env.local
#               Copy-Item apps/api/.env.example apps/api/.env

# 3. Start Postgres, Redis, Mailpit
docker compose -f infrastructure/docker-compose.yml up -d db redis mailpit

# 4. Database: generate the client, apply migrations, seed demo data
cd apps/api
npx prisma generate
npx prisma migrate deploy
npm run prisma:seed           # idempotent; safe to re-run
```

Then follow **Daily start** steps 2 and 3.

---

## Stopping

- Stop the API and storefront with `Ctrl+C` in their terminals.
- Stop the containers (data is kept in Docker volumes):

  ```sh
  docker compose -f infrastructure/docker-compose.yml stop
  ```

- Wipe the database and Redis completely (you will need to migrate and seed again):

  ```sh
  docker compose -f infrastructure/docker-compose.yml down -v
  ```

## Alternative: run the API in Docker too

Builds the API image and runs it with `db`, `redis` and `mailpit`. Migrations
apply automatically on start. Code changes need a rebuild, so this is better for
smoke tests than for active backend work.

```sh
docker compose -f infrastructure/docker-compose.yml up -d --build
```

Seed once from your machine: `cd apps/api && npm run prisma:seed`.

## Optional background processes

These are only needed when you work on queued emails or cron jobs. Run each in
its own terminal from `apps/api`:

```sh
npm run worker      # BullMQ consumers (emails, reservation release)
npm run scheduler   # cron jobs; run only ONE instance
```

## Tests and checks

```sh
npm run lint && npm test              # storefront
cd apps/api && npm test               # API unit tests
cd apps/api && npm run test:e2e       # API e2e (needs db + redis running)
```

## Troubleshooting

| Symptom | Fix |
|---|---|
| `Can't reach database server at localhost:5432` | Docker isn't running, or the `db` container is down. Run `docker ps`, then repeat step 1. |
| Browser shows CORS errors calling the API | The storefront isn't on port 8080 or 5173. See the port note above. |
| `@prisma/client did not initialize yet` | Run `npx prisma generate` in `apps/api`. |
| Emails never show up in Mailpit when the API runs locally | The compose file publishes only Mailpit's web UI (`8025`), not SMTP `1025`. Add `- "1025:1025"` under `mailpit.ports` in `infrastructure/docker-compose.yml`, or run the API in Docker. |
| Port already in use (5432, 6379, 4000) | Another Postgres/Redis/API is running. Stop it, or find it with `Get-NetTCPConnection -LocalPort <port>` (PowerShell). |

See also: [guide.md](guide.md) (architecture and deployment),
[database.md](database.md), [api.md](api.md), [testing.md](testing.md).
