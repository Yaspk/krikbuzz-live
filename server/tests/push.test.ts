import { createPublicKey, verify } from 'node:crypto';
import request from 'supertest';
import { expect, it } from 'vitest';
import { isPushEndpoint } from '../src/modules/push/endpoint.js';
import { createNotifier } from '../src/modules/push/notifier.js';
import { loadKeys, vapidHeader } from '../src/modules/push/vapid.js';
import { testApp } from './helpers.js';

const endpoint = 'https://fcm.googleapis.com/fcm/send/abc';

async function setup() {
  const { app, db } = await testApp();
  const signup = await request(app)
    .post('/api/auth/signup')
    .send({ email: 'fan@example.com', password: 'password123', name: 'Asha' });
  const subscribe = (value: string) =>
    request(app)
      .post('/api/matches/demo/push/subscribe')
      .set('Authorization', `Bearer ${signup.body.token}`)
      .send({ endpoint: value });
  return { app, db, subscribe };
}

it('only accepts real push services', () => {
  expect(isPushEndpoint(endpoint)).toBe(true);
  for (const bad of ['http://fcm.googleapis.com/x', 'https://localhost/x', 'https://evilfcm.googleapis.com.attacker.io/x', 5]) {
    expect(isPushEndpoint(bad)).toBe(false);
  }
});

it('signs a token the push service can verify, and keeps one key', async () => {
  const { db } = await testApp();
  const keys = await loadKeys(db);
  expect((await loadKeys(db)).publicKey).toBe(keys.publicKey);
  const [header, claims, signature] = vapidHeader(endpoint, keys, 'mailto:a@b.co').slice(8).split(',')[0].split('.');
  const key = createPublicKey({ key: { ...keys.privateJwk, d: undefined }, format: 'jwk' });
  expect(verify('sha256', Buffer.from(`${header}.${claims}`), { key, dsaEncoding: 'ieee-p1363' }, Buffer.from(signature, 'base64url'))).toBe(true);
});

it('pushes to subscribers and forgets dead ones', async () => {
  const { db, subscribe } = await setup();
  expect((await subscribe('https://example.com/x')).status).toBe(400);
  expect((await subscribe(endpoint)).status).toBe(201);
  const calls: string[] = [];
  const notifier = createNotifier(db, 'mailto:a@b.co', async (url) => {
    calls.push(String(url));
    return new Response(null, { status: 410 });
  });
  await notifier.wicket('demo');
  await notifier.wicket('demo');
  expect(calls).toEqual([endpoint]);
});
