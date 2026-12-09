# Maxford Global API

Express 5 + PostgreSQL backend for the Maxford Global admin panel, school accounts and book reader.

## First-time setup (development)

```sh
cd backend
npm install
cp .env.example .env        # then set DEV_DB_PASSWORD and the same password in DATABASE_URL
npm run db:start            # PostgreSQL inside the project (backend/.pgdata, port 5433) — keep this terminal open
npm run db:setup            # in a second terminal: migrations + seed data (safe to run again)
npm run admin:create -- --email admin@example.com --name "Full Name"   # asks for the password
```

## Every day

```sh
cd backend && npm run db:start    # terminal 1
cd backend && npm run dev         # terminal 2: API on http://127.0.0.1:4000/api
npm run dev                       # terminal 3, project root: site on http://127.0.0.1:5175 (proxies /api)
```

Sign in at `http://127.0.0.1:5175/Maxford/app.html` with the administrator account. Schools are created by the
administrator (there is no public registration).

## Database

- `npm run db:migrate`: applies new files in `migrations/` (each runs once and is recorded).
- `npm run db:seed`: fills in series, classes, subjects and the bundled books. It is idempotent.
- `npm run db:setup`: both.
- On a server, point `DATABASE_URL` at your own PostgreSQL 14+ and skip `db:start`.

## Book pages

Bundled books read their pages from `../books/<id>/pNNN.jpg`, or from the locked `pNNN.jpg.enc` files.
To serve locked pages, set `BOOK_KEY` or `BOOK_KEY_FILE` (path to the key file) in `.env`.
**Never commit the key or `.env`.** Uploaded books and pictures are stored in the database.

## Tests

```sh
cd backend && npm test      # API tests; makes its own maxford_test_* databases (needs db:start running)
npm test                    # project root: frontend tests
```

## Production notes

- `npm run build` in the project root, then `SERVE_FRONTEND=true` so this server also serves `../dist`.
- Behind HTTPS: `COOKIE_SECURE=true`. Behind nginx or a load balancer: `TRUST_PROXY=true`.
- Set `APP_ORIGINS` to the site's real address(es); requests from other origins are refused.
- `npm start` runs the server without file watching.
