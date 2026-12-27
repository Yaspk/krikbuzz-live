# Krikbuzz Live

A mobile-first live cricket match centre: ball-by-ball feed over WebSockets, over predictions with a
leaderboard, moderated fan chat, AI commentary, "Ask the match", innings highlights, wicket alerts,
an offline scorecard and voice questions. A simulator plays the `demo` match forever.

## Setup

Needs Node 22 or newer and a Postgres database (Supabase works).

```bash
npm ci
cp .env.example .env    # then fill in the values
```

For Supabase, use the session pooler connection string and save the project's CA certificate
(Database settings, SSL) as `certs/supabase-ca.crt`. Tables are created when the server starts.

## Environment variables

| Name | Required | Purpose |
|---|---|---|
| `DATABASE_URL` | yes | Postgres connection string |
| `JWT_SECRET` | yes | Signs login tokens, at least 32 characters |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | for admin | Admin account created at startup |
| `GROQ_API_KEY` | no | Turns on the AI. Without it, simple fallbacks are used |
| `GROQ_MODEL` | no | Default `openai/gpt-oss-20b` |
| `REDIS_URL` | no | Fan-out and rate limits across several instances |
| `SIMULATOR` | no | `off` stops this instance bowling balls |
| `VAPID_SUBJECT` | no | Contact address for push services, default `mailto:ADMIN_EMAIL` |
| `PORT` | no | Default 3000 |

Never commit `.env`.

## Run locally

```bash
npm run dev:server   # terminal 1
npm run dev:client   # terminal 2, open the address it prints
```

If the live site uses the same database, set `SIMULATOR=off` locally so only one server bowls.

## Admin account

Set `ADMIN_EMAIL` and `ADMIN_PASSWORD`, then start the server. The account is created (or its password
updated) at startup. Admins can call `POST /api/matches/demo/simulate` with their token to bowl a ball.

## Tests

```bash
npm test
npm run build
node scripts/load-test.mjs ws://localhost:3000   # 50 WebSocket clients for 30 seconds
```

Redis tests run only when `REDIS_TEST_URL` is set.

## Deploy (Render)

One web service from this repo:

- Build: `npm ci --include=dev && npm run build`
- Start: `npm start`
- Health check path: `/api/health`
- Environment: the variables above, plus `NODE_VERSION=22`

The free plan sleeps when idle, so point an uptime monitor at `/api/health`.
