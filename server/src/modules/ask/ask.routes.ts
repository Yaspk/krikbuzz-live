import { Router } from 'express';
import type { Db } from '../../db/pool.js';
import type { Llm } from '../ai/llm.js';
import { requireAuth } from '../auth/auth.service.js';
import { createRateLimiter } from '../chat/rate-limit.js';
import { ballsInLoop, latestPosition } from '../live/ball.repo.js';
import { answerQuestion } from './answer.js';
import { matchFacts } from './facts.js';

export function askRoutes(db: Db, secret: string, llm: Llm, rateLimit?: (scope: string, userId: number) => Promise<number>) {
  const router = Router();
  const limit = createRateLimiter(); // protects the model's free quota

  router.post('/:id/ask', requireAuth(secret), async (req, res) => {
    const matchId = req.params.id as string;
    const question = typeof req.body?.question === 'string' ? req.body.question.trim() : '';
    if (matchId !== 'demo') {
      res.status(404).json({ error: 'Match not found' });
      return;
    }
    if (!question || question.length > 200) {
      res.status(400).json({ error: 'Ask a question of up to 200 characters' });
      return;
    }
    const wait = rateLimit ? await rateLimit('ask', res.locals.user.id) : limit(res.locals.user.id);
    if (wait) {
      res.status(429).json({ error: `Too many questions. Try again in ${wait} seconds.` });
      return;
    }

    const { rows } = await db.query('SELECT team_a, team_b FROM matches WHERE id = $1', [matchId]);
    const { loopNo } = await latestPosition(db, matchId);
    const facts = matchFacts(await ballsInLoop(db, matchId, loopNo), [rows[0].team_a, rows[0].team_b]);
    res.json({ answer: await answerQuestion(question, facts, llm) });
  });

  return router;
}
