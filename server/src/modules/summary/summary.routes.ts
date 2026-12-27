import { Router } from 'express';
import type { Db } from '../../db/pool.js';
import { latestSummary } from './summary.repo.js';

export function summaryRoutes(db: Db) {
  const router = Router();

  // The last innings that finished, for fans who join or reconnect later.
  router.get('/:id/summary', async (req, res) => {
    if (req.params.id !== 'demo') {
      res.status(404).json({ error: 'Match not found' });
      return;
    }
    res.json({ summary: await latestSummary(db, req.params.id) });
  });

  return router;
}
