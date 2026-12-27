import { randomUUID } from 'node:crypto';
import { createClient } from 'redis';
import { createRateLimiter } from '../chat/rate-limit.js';
import type { LiveBus, LiveEvent } from './hub.js';

const CHANNEL = 'krikbuzz:live:v1';
const RATE_LIMIT_SCRIPT = `
local key = KEYS[1]
local now = tonumber(ARGV[1])
local window = tonumber(ARGV[2])
local max = tonumber(ARGV[3])
redis.call('ZREMRANGEBYSCORE', key, '-inf', now - window)
local count = redis.call('ZCARD', key)
if count >= max then
  local oldest = redis.call('ZRANGE', key, 0, 0, 'WITHSCORES')
  local retry = window
  if oldest[2] then retry = math.max(1, tonumber(oldest[2]) + window - now) end
  redis.call('PEXPIRE', key, window)
  return math.ceil(retry / 1000)
end
redis.call('ZADD', key, now, tostring(now) .. ':' .. tostring(redis.call('INCR', key .. ':seq')))
redis.call('PEXPIRE', key, window)
redis.call('PEXPIRE', key .. ':seq', window)
return 0
`;

export type RedisServices = LiveBus & {
  rateLimit(scope: string, userId: number, max?: number, windowMs?: number): Promise<number>;
  close(): Promise<void>;
};

export async function createRedisServices(url: string): Promise<RedisServices> {
  // Fail at once while Redis is down, instead of holding requests until it returns.
  const publisher = createClient({ url, disableOfflineQueue: true });
  const subscriber = publisher.duplicate();
  publisher.on('error', (err) => console.error('redis publisher', err.message));
  subscriber.on('error', (err) => console.error('redis subscriber', err.message));
  await Promise.all([publisher.connect(), subscriber.connect()]);

  const instanceId = randomUUID();
  const local = new Map<string, ReturnType<typeof createRateLimiter>>();
  const service: RedisServices = {
    async publish(event) {
      await publisher.publish(CHANNEL, JSON.stringify({ ...event, origin: instanceId }));
    },
    async subscribe(handler) {
      await subscriber.subscribe(CHANNEL, (raw) => {
        try {
          const event = JSON.parse(raw) as LiveEvent & { origin?: string };
          if (event.origin !== instanceId && (event.kind === 'ball' || event.kind === 'broadcast')) handler(event);
        } catch (err) {
          console.error('invalid redis live event', err);
        }
      });
    },
    async rateLimit(scope, userId, max = 5, windowMs = 10_000) {
      try {
        const result = await publisher.eval(RATE_LIMIT_SCRIPT, {
          keys: [`krikbuzz:ratelimit:${scope}:${userId}`],
          arguments: [String(Date.now()), String(windowMs), String(max)],
        });
        return Number(result);
      } catch (err) {
        // Redis is down: each instance keeps limiting on its own.
        console.error('redis rate limit', (err as Error).message);
        const limit = local.get(scope) ?? createRateLimiter(max, windowMs);
        local.set(scope, limit);
        return limit(userId);
      }
    },
    async close() {
      await Promise.all([publisher.quit(), subscriber.quit()]);
    },
  };
  return service;
}
