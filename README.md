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

## Test logins

| Role | Email | Password |
|---|---|---|
| Fan | `demo@krikbuzz.test` | `fan-demo-2026` |

You can also sign up with any email. The admin password is not published in this repository.

## Feature status

| Feature | Status | Automated tests |
|---|---|---|
| M1 Sign up, log in, fan and admin roles | Done | yes |
| M2 Ball-by-ball storage and scoreboard | Done | yes |
| M3 Live feed with reconnect replay | Done | yes |
| M4 Over predictions and leaderboard | Done | yes |
| M5 Chat with rate limit and moderation | Done | yes |
| M6 AI commentary and Ask the match | Done | yes |
| M7 Mobile UI with loading, empty and error states | Done | no, checked by hand |
| G1 Fan-out across instances with Redis | Built, the live site runs one instance without Redis | yes, needs `REDIS_TEST_URL` |
| G2 AI innings summary with highlights | Done | yes |
| Wicket push notifications | Built, depends on browser support | yes, delivery not tested automatically |
| Offline scorecard (PWA) | Done | no |
| Voice "Ask the match" | Built, needs browser speech recognition | no |

## AI usage log

**AI used to build the project**

| Tool | Used for |
|---|---|
| ChatGPT | Planning prompts at the start |
| Claude (Anthropic) | Step-by-step code, UI redesign, tests, debugging, review and these documents |

**AI inside the product:** Groq `openai/gpt-oss-20b`, used for commentary templates, choosing
highlights, choosing facts for Ask the match and chat moderation. See `ARCHITECTURE.md` for the limits
placed on it. Automated tests use a fake model, so they do not call Groq.
