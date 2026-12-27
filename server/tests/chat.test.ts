import request from 'supertest';
import { afterEach, expect, it, vi } from 'vitest';
import { createLlm, type Llm } from '../src/modules/ai/llm.js';
import { createRateLimiter } from '../src/modules/chat/rate-limit.js';
import { testApp } from './helpers.js';

afterEach(() => vi.unstubAllGlobals());

async function setup(llm?: Llm) {
  const { app } = await testApp(llm);
  const signup = await request(app)
    .post('/api/auth/signup')
    .send({ email: 'fan@example.com', password: 'password123', name: 'Asha' });
  const say = (text: string) =>
    request(app)
      .post('/api/matches/demo/chat')
      .set('Authorization', `Bearer ${signup.body.token}`)
      .send({ text });
  const history = async () => (await request(app).get('/api/matches/demo/chat')).body.messages;
  return { app, say, history };
}

it('saves a message and returns it in the history', async () => {
  const { say, history } = await setup();
  expect((await say('What a shot!')).status).toBe(201);
  expect(await history()).toMatchObject([{ name: 'Asha', text: 'What a shot!' }]);
});

it('needs a login', async () => {
  const { app } = await setup();
  expect((await request(app).post('/api/matches/demo/chat').send({ text: 'hi' })).status).toBe(401);
});

it('blocks listed abuse with 422, even without a model', async () => {
  const { say, history } = await setup();
  expect((await say('you idiot')).status).toBe(422);
  expect(await history()).toEqual([]);
});

it('blocks what the model calls abusive', async () => {
  const { say } = await setup(async () => 'ABUSIVE');
  expect((await say('a subtle insult')).status).toBe(422);
});

it('rejects the 6th message inside 10 seconds', async () => {
  const { say } = await setup();
  for (let i = 0; i < 5; i++) expect((await say(`message ${i}`)).status).toBe(201);
  const res = await say('one too many');
  expect(res.status).toBe(429);
  expect(res.headers['retry-after']).toBeDefined();
});

it('allows messages again once the window has passed', () => {
  const limit = createRateLimiter();
  for (let i = 0; i < 5; i++) expect(limit(1, 1000)).toBe(0);
  expect(limit(1, 5000)).toBe(6);
  expect(limit(2, 5000)).toBe(0); // other fans are not affected
  expect(limit(1, 11_000)).toBe(0);
});

it('returns null when the model call fails', async () => {
  vi.stubGlobal('fetch', async () => new Response('busy', { status: 429 }));
  expect(await createLlm('key', 'model')('system', 'user')).toBeNull();
});
