import { Router } from 'express';
import type { Db } from '../../db/pool.js';
import { requireAdmin, requireAuth } from '../auth/auth.middleware.js';
import { findMatch } from '../matches/match.service.js';
import { ballsSince, toMessage } from './delivery.service.js';
import type { Runner } from './simulator/runner.js';

export function deliveryRoutes(db: Db, secret: string, runner: Runner) {
  const router = Router();

  router.get('/:id/balls', async (req, res) => {
    const since = Number(req.query.since ?? 0);
    if (!Number.isInteger(since) || since < 0 || since > 2147483647) {
      res.status(400).json({ error: 'since must be a whole number, 0 or more' });
      return;
    }
    if (!(await findMatch(db, req.params.id))) {
      res.status(404).json({ error: 'Match not found' });
      return;
    }
    const balls = await ballsSince(db, req.params.id, since);
    res.json({ balls: balls.map(toMessage) });
  });

  // Bowls one extra ball straight away.
  router.post('/:id/simulate', requireAuth(secret), requireAdmin, async (req, res) => {
    if (req.params.id !== 'demo') {
      res.status(404).json({ error: 'Only the demo match can be simulated' });
      return;
    }
    res.json({ ball: toMessage(await runner.step()) });
  });

  return router;
}
