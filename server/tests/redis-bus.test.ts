import { afterAll, describe, expect, it } from 'vitest';
import { createRedisServices } from '../src/modules/live/redis-bus.js';

const url = process.env.REDIS_TEST_URL;
const services: Awaited<ReturnType<typeof createRedisServices>>[] = [];
afterAll(async () => Promise.all(services.map((service) => service.close())));

describe.skipIf(!url)('Redis integration (set REDIS_TEST_URL to run)', () => {
  it('fans events out between independent server instances', async () => {
    const a = await createRedisServices(url!);
    const b = await createRedisServices(url!);
    services.push(a, b);
    const received = new Promise<any>((resolve) => { void b.subscribe(resolve); });
    await a.publish({ kind: 'broadcast', matchId: 'demo', payload: { type: 'probe', value: 42 } });
    await expect(received).resolves.toMatchObject({ kind: 'broadcast', matchId: 'demo', payload: { value: 42 } });
  });

  it('shares an atomic rate limit between independent server instances', async () => {
    const a = await createRedisServices(url!);
    const b = await createRedisServices(url!);
    services.push(a, b);
    const scope = `integration-${Date.now()}`;
    expect(await a.rateLimit(scope, 987654, 2, 10_000)).toBe(0);
    expect(await b.rateLimit(scope, 987654, 2, 10_000)).toBe(0);
    expect(await a.rateLimit(scope, 987654, 2, 10_000)).toBeGreaterThan(0);
  });
});
