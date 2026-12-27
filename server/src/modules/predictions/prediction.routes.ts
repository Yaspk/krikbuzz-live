import { Router } from 'express';
import { requireAuth } from '../auth/auth.service.js';
import { ballsInLoop, latestPosition } from '../live/ball.repo.js';
import type { Db } from '../../db/pool.js';
import { leaderboard, myPredictions, savePrediction } from './prediction.repo.js';
import { BUCKETS, openOver } from '../../../../shared/prediction.js';

export function predictionRoutes(db: Db, secret: string) {
  const router = Router();

  router.param('id', (_req, res, next, id) => {
    if (id !== 'demo') res.status(404).json({ error: 'Match not found' });
    else next();
  });

  router.post('/:id/predictions', requireAuth(secret), async (req, res) => {
    const { innings, over, bucket } = req.body ?? {};
    if (!Number.isInteger(innings) || !Number.isInteger(over) || !BUCKETS.includes(bucket)) {
      res.status(400).json({ error: 'Send innings, over and a bucket of 0-5, 6-10 or 11+' });
      return;
    }

    const matchId = req.params.id as string;
    const { loopNo } = await latestPosition(db, matchId);
    const open = openOver(await ballsInLoop(db, matchId, loopNo));
    // The server decides what is open. The browser's clock is never trusted.
    if (innings !== open.innings || over !== open.over) {
      res.status(409).json({ error: 'That over is not open for predictions', open });
      return;
    }

    const target = { loopNo: open.nextMatch ? loopNo + 1 : loopNo, innings, over };
    const outcome = await savePrediction(db, matchId, target, res.locals.user.id, bucket);
    if (outcome === 'saved') {
      res.status(201).json({ prediction: { innings, over, bucket } });
    } else {
      const error = outcome === 'duplicate'
        ? 'You already predicted this over'
        : 'That over has already started';
      res.status(409).json({ error });
    }
  });

  // The logged-in fan's last few predictions.
  router.get('/:id/predictions', requireAuth(secret), async (req, res) => {
    const predictions = await myPredictions(db, req.params.id as string, res.locals.user.id);
    res.json({ predictions });
  });

  router.get('/:id/leaderboard', async (req, res) => {
    res.json({ leaderboard: await leaderboard(db, req.params.id as string) });
  });

  return router;
}
