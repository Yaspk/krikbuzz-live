import { Router } from 'express';
import { requireAuth, requireFan } from '../auth.js';
import { ballsInLoop, latestPosition } from '../db/balls.js';
import type { Db } from '../db/pool.js';
import { insertPrediction, leaderboard, myPredictions, settlePredictions } from '../db/predictions.js';
import { BUCKETS, openOver } from '../domain/predictions.js';

export function predictionRoutes(db: Db, secret: string) {
  const router = Router();
  router.use('/:id/predictions', requireAuth(secret), async (req, res, next) => {
    const { rows } = await db.query('SELECT id FROM matches WHERE id = $1', [req.params.id]);
    if (!rows[0]) {
      res.status(404).json({ error: 'Match not found' });
      return;
    }
    res.locals.matchId = rows[0].id;
    next();
  });

  async function currentOpenOver(matchId: string) {
    const { loopNo } = await latestPosition(db, matchId);
    return openOver(await ballsInLoop(db, matchId, loopNo), loopNo);
  }

  router.get('/:id/predictions', async (_req, res) => {
    const { matchId, user } = res.locals;
    // Also score here, in case the server restarted just after an over ended.
    await settlePredictions(db, matchId);
    const { innings, over } = await currentOpenOver(matchId);
    res.json({
      open: { innings, over },
      mine: await myPredictions(db, matchId, user.id),
      leaderboard: await leaderboard(db, matchId, user.id),
    });
  });

  router.post('/:id/predictions', requireFan, async (req, res) => {
    const { matchId, user } = res.locals;
    const { innings, over, bucket } = req.body ?? {};
    if (!Number.isInteger(bucket) || bucket < 0 || bucket >= BUCKETS.length) {
      res.status(400).json({ error: 'Pick a runs bucket' });
      return;
    }

    // The server decides which over is open. The request only has to agree with it.
    const open = await currentOpenOver(matchId);
    if (innings !== open.innings || over !== open.over) {
      res.status(409).json({ error: 'That over is locked' });
      return;
    }
    if (!(await insertPrediction(db, matchId, user.id, open, bucket))) {
      res.status(409).json({ error: 'You already predicted this over, or it has just started' });
      return;
    }
    res.status(201).json({ prediction: { innings, over, bucket } });
  });

  return router;
}
