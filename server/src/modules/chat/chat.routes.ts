import { Router } from 'express';
import type { Db } from '../../db/pool.js';
import type { Llm } from '../ai/llm.js';
import { requireAuth } from '../auth/auth.service.js';
import { recentMessages, saveMessage } from './chat.repo.js';
import { isAbusive } from './moderation.js';
import { createRateLimiter } from './rate-limit.js';

export type ChatDeps = {
  llm: Llm;
  broadcast: (matchId: string, message: object) => void;
  rateLimit?: (scope: string, userId: number) => Promise<number>;
};

export function chatRoutes(db: Db, secret: string, { llm, broadcast, rateLimit }: ChatDeps) {
  const router = Router();
  const limit = createRateLimiter();

  router.param('id', (_req, res, next, id) => {
    if (id !== 'demo') res.status(404).json({ error: 'Match not found' });
    else next();
  });

  router.get('/:id/chat', async (req, res) => {
    res.json({ messages: await recentMessages(db, req.params.id as string) });
  });

  router.post('/:id/chat', requireAuth(secret), async (req, res) => {
    const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
    if (!text || text.length > 300) {
      res.status(400).json({ error: 'Write a message of up to 300 characters' });
      return;
    }

    // Checked before moderation, so spam cannot use up the model's quota.
    const wait = rateLimit ? await rateLimit('chat', res.locals.user.id) : limit(res.locals.user.id);
    if (wait) {
      res.set('Retry-After', String(wait));
      res.status(429).json({ error: `Too many messages. Try again in ${wait} seconds.` });
      return;
    }

    if (await isAbusive(text, llm)) {
      res.status(422).json({ error: 'Message blocked by moderation' });
      return;
    }

    const matchId = req.params.id as string;
    const message = await saveMessage(db, matchId, res.locals.user.id, text);
    broadcast(matchId, { type: 'chat', message });
    res.status(201).json({ message });
  });

  return router;
}
