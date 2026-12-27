import { Router } from 'express';
import type { Db } from '../../db/pool.js';
import { currentScore, findMatch } from './match.service.js';

export function matchRoutes(db: Db) {
  const router = Router();

  router.get('/', async (_req, res) => {
    const { rows } = await db.query('SELECT id FROM matches ORDER BY id');
    const matches = await Promise.all(
      rows.map(async ({ id }) => ({
        ...(await findMatch(db, id)),
        status: 'live',
        score: await currentScore(db, id),
      })),
    );
    res.json({ matches });
  });

  return router;
}
