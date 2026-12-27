# Phase 2 — Redis Pub/Sub and distributed rate limiting

## What changed

- Adds an optional Redis service using the `redis` Node client.
- Publishes live ball and non-ball broadcasts to `krikbuzz:live:v1` and fans them out to WebSocket clients connected to other app instances.
- Tags events with an instance ID so an instance does not process its own Pub/Sub echo twice.
- Uses an atomic Redis Lua sliding-window limiter for chat and Ask requests. Chat and Ask use separate namespaces; each defaults to 5 requests per 10 seconds per user.
- Keeps the in-memory single-instance implementation when `REDIS_URL` is unset (useful for local tests/development).
- If `REDIS_URL` is set but Redis cannot connect, startup fails rather than silently running with inconsistent distributed state.

## Install the new dependency

From the repository root:

```powershell
npm install redis@^5.8.3
```

This updates both `package.json` and `package-lock.json`. Then:

```powershell
npm ci
npm test
npm run build
```

## Optional Redis integration tests

Set `REDIS_TEST_URL` to a Redis test instance URL in your local PowerShell session (do not commit it or paste it into chat), then run:

```powershell
$env:REDIS_TEST_URL = "redis://..."
npm test -- server/tests/redis-bus.test.ts
Remove-Item Env:REDIS_TEST_URL
```

The integration tests verify cross-instance Pub/Sub and shared atomic rate limiting. Without `REDIS_TEST_URL`, these two integration tests are skipped.

## Render rollout (do not do this until local tests/build pass)

1. Commit and push the Phase 2 code.
2. Wait for Render deployment to finish with a successful build.
3. In the Render web service, add `REDIS_URL` using the Redis service's **Internal URL**. Do not put the URL in source control.
4. Deploy/restart the web service.
5. Confirm logs contain `Redis Pub/Sub and distributed rate limiting enabled` and no Redis connection errors.
6. Confirm `/api/health`, live score updates, chat, and Ask still work.

## Scaling note

Redis Pub/Sub fans out messages; it is not durable storage. PostgreSQL remains the source of truth for ball replay. Before running more than one web instance with the demo simulator enabled, make sure only one process is producing simulator balls. For a multi-instance production deployment, run the simulator as a single dedicated worker or set `SIMULATOR=off` on web instances and operate a separate single worker.
