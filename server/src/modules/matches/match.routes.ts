import { Router } from 'express';
import { requireAdmin, requireAuth } from '../auth/auth.service.js';
import { ballsInLoop, ballsSince, latestPosition, loopStartSeq } from '../live/ball.repo.js';
import type { Db } from '../../db/pool.js';
import { summarise, type Ball } from '../../../../shared/scorecard.js';
import type { Runner } from '../live/runner.js';

export const toMessage = (ball: Ball) => ({ type: 'ball' as const, ...ball });

export function matchRoutes(db: Db, secret: string, runner: Runner) {
  const router = Router();

  async function findMatch(id: string) {
    const { rows } = await db.query(
      'SELECT id, team_a AS "teamA", team_b AS "teamB" FROM matches WHERE id = $1',
      [id],
    );
    return rows[0];
  }

  async function currentScore(matchId: string) {
    const { loopNo } = await latestPosition(db, matchId);
    const balls = await ballsInLoop(db, matchId, loopNo);
    const innings = balls.at(-1)?.innings ?? 1;
    const { runs, wickets, overs, runRate } = summarise(balls.filter((b) => b.innings === innings));
    const target = innings === 2 ? summarise(balls.filter((b) => b.innings === 1)).runs + 1 : null;
    const replayFrom = await loopStartSeq(db, matchId, loopNo);
    return { innings, runs, wickets, overs, runRate, target, replayFrom };
  }

  router.get('/', async (_req, res) => {
    const { rows } = await db.query('SELECT id FROM matches ORDER BY id');
    const matches = await Promise.all(
      rows.map(async ({ id }) => ({
        ...(await findMatch(id)),
        status: 'live',
        score: await currentScore(id),
      })),
    );
    res.json({ matches });
  });

  router.get('/:id/balls', async (req, res) => {
    const since = Number(req.query.since ?? 0);
    if (!Number.isInteger(since) || since < 0 || since > 2147483647) {
      res.status(400).json({ error: 'since must be a whole number, 0 or more' });
      return;
    }
    if (!(await findMatch(req.params.id))) {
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
