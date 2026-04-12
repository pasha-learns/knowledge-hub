# Knowledge Hub

Nest API for users, articles, categories, and comments. Data is still in memory.

Needs Node 24.10+ (`package.json` has the engines field).

Copy `.env.example` to `.env`, then `npm ci` (or `npm install`). Start with `npm start` — port comes from `PORT` in `.env`, default 4000.

Swagger: `http://localhost:4000/doc` while the server is running.

Tests expect the app up in another terminal: `npm test`. For auth-related suites use `TEST_MODE=auth` on both the server and Jest (`npm run test:auth`, etc.).

## Docker

Same drill with `.env` — Compose needs the Postgres vars too. Then:

```bash
docker compose up --build
```

App on 4000, `GET /` and `GET /health` for checks. DB on 5432 with whatever you put in `POSTGRES_*`. Swagger same as above.

Adminer only if you want it:

```bash
docker compose --profile debug up --build
```

Then open `http://localhost:8080`, server host is `db`.

**Docker Hub** — after `docker compose build` the service image is usually `knowledge-hub-app:latest`.

```bash
docker tag knowledge-hub-app:latest mikhailaupavel/knowledge-hub:latest
docker push mikhailaupavel/knowledge-hub:latest
```

`docker pull mikhailaupavel/knowledge-hub:latest` if you’re grabbing it instead of building.
