# Knowledge Hub

Small Nest API for users, articles, categories, and comments (in memory for now).

**Requirements:** Node 24.10+ (see `package.json` engines).

**Setup:** copy `.env.example` to `.env`, then `npm ci` (or `npm install`).

**Run:** `npm start` — listens on `PORT` from `.env` (default 4000).

**API docs:** with the app running, open `http://localhost:4000/doc`.

**Tests:** start the app, then in another terminal run `npm test`. Auth-related suites need the server started with `TEST_MODE=auth` and the same env for Jest (`npm run test:auth`, etc.).
