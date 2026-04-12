# Knowledge Hub

Nest API for users, articles, categories, comments, and tags. Data is in Postgres via Prisma.

Use Node 24.10+ (`package.json` engines).

## Run locally

```bash
cp .env.example .env
npm ci
npx prisma migrate deploy
npx prisma db seed
npm start
```

`.env.example` uses **`127.0.0.1:5433`** for `DATABASE_URL` so Prisma and the app on your machine hit the Compose Postgres port. The DB container still listens on 5432 internally; we map it to **5433** on the host so it does not collide with another Postgres on 5432.

When you use `docker compose up`, the `app` service overrides `DATABASE_URL` to **`db:5432`** (see `docker-compose.yml`), so the container does not use the host URL from `.env`.

After a fresh volume, run `migrate deploy` and `seed` from the host once the DB is up.

- API: http://localhost:4000  
- Swagger: http://localhost:4000/doc  
- Health: `GET /` or `GET /health`

**Tests:** Postgres must be running with migrations applied. For auth-related suites, set `TEST_MODE=auth` on the server and in Jest (`npm run test:auth`, etc.).

Other Prisma commands: `npm run prisma:studio`, `npm run prisma:migrate`, `npx prisma migrate reset` (wipes the DB and re-applies migrations + seed).

## Docker

```bash
docker compose up --build
```

**Adminer** (optional):

```bash
docker compose --profile debug up --build
```

Then open http://localhost:8080 and use server `db`.

## Docker Hub

Image name after build is usually `knowledge-hub-app:latest`.

```bash
docker tag knowledge-hub-app:latest mikhailaupavel/knowledge-hub:latest
docker push mikhailaupavel/knowledge-hub:latest
```

Pull with `docker pull mikhailaupavel/knowledge-hub:latest` if you are not building locally.
