import type { Db } from '../../db/pool.js';
import { ballsInLoop, latestPosition } from '../live-feed/delivery.service.js';
import { summarise } from '../live-feed/scoreboard.service.js';

export async function findMatch(db: Db, id: string) {
  const { rows } = await db.query(
    'SELECT id, team_a AS "teamA", team_b AS "teamB" FROM matches WHERE id = $1',
    [id],
  );
  return rows[0];
}

export async function currentScore(db: Db, matchId: string) {
  const { loopNo } = await latestPosition(db, matchId);
  const balls = await ballsInLoop(db, matchId, loopNo);
  const innings = balls.at(-1)?.innings ?? 1;
  const { runs, wickets, overs, runRate } = summarise(balls.filter((b) => b.innings === innings));
  const target = innings === 2 ? summarise(balls.filter((b) => b.innings === 1)).runs + 1 : null;
  return { innings, runs, wickets, overs, runRate, target };
}
