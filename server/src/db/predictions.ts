import { overResult, pointsFor, type Over } from '../domain/predictions.js';
import { ballsInLoop, latestPosition } from './balls.js';
import type { Db } from './pool.js';

// Scores every prediction whose over has finished. Safe to run more than once.
export async function settlePredictions(db: Db, matchId: string) {
  const { rows } = await db.query(
    `SELECT loop_no AS "loopNo", innings, over_no AS "over", bucket, user_id AS "userId"
     FROM predictions WHERE match_id = $1 AND points IS NULL`,
    [matchId],
  );
  if (rows.length === 0) return;

  const current = (await latestPosition(db, matchId)).loopNo;
  const loops = new Map<number, Awaited<ReturnType<typeof ballsInLoop>>>();

  for (const p of rows) {
    if (!loops.has(p.loopNo)) loops.set(p.loopNo, await ballsInLoop(db, matchId, p.loopNo));
    // Once a newer match loop has begun, every over of the old one is finished.
    let result = overResult(loops.get(p.loopNo)!, p.innings, p.over);
    if (!result && p.loopNo < current) result = { runs: null };
    if (!result) continue;

    const points = result.runs === null ? 0 : pointsFor(p.bucket, result.runs);
    await db.query(
      `UPDATE predictions SET runs = $1, points = $2
       WHERE user_id = $3 AND match_id = $4 AND loop_no = $5 AND innings = $6 AND over_no = $7
         AND points IS NULL`,
      [result.runs, points, p.userId, matchId, p.loopNo, p.innings, p.over],
    );
  }
}

// Returns false if the fan already has a prediction for this over,
// or if a ball of the over has been bowled in the meantime.
export async function insertPrediction(db: Db, matchId: string, userId: number, o: Over, bucket: number) {
  // The lock check and the insert are one statement, so a ball cannot slip in between.
  const { rowCount } = await db.query(
    `INSERT INTO predictions (user_id, match_id, loop_no, innings, over_no, bucket)
     SELECT $1::int, $2::text, $3::int, $4::int, $5::int, $6::int
     WHERE NOT EXISTS (
       SELECT 1 FROM balls WHERE match_id = $2 AND loop_no = $3 AND innings = $4 AND over_no = $5)
     ON CONFLICT DO NOTHING`,
    [userId, matchId, o.loopNo, o.innings, o.over, bucket],
  );
  return rowCount === 1;
}

export async function myPredictions(db: Db, matchId: string, userId: number) {
  const { rows } = await db.query(
    `SELECT innings, over_no AS "over", bucket, runs, points FROM predictions
     WHERE match_id = $1 AND user_id = $2
     ORDER BY loop_no DESC, innings DESC, over_no DESC LIMIT 30`,
    [matchId, userId],
  );
  return rows;
}

export async function leaderboard(db: Db, matchId: string, userId: number) {
  const { rows } = await db.query(
    `SELECT u.id, u.name, SUM(p.points)::int AS points, COUNT(*)::int AS overs
     FROM predictions p JOIN users u ON u.id = p.user_id
     WHERE p.match_id = $1 AND p.points IS NOT NULL
     GROUP BY u.id, u.name`,
    [matchId],
  );
  rows.sort((a, b) => b.points - a.points || a.name.localeCompare(b.name));

  // Equal points share a rank: 1, 2, 2, 4.
  let rank = 0;
  const ranked = rows.map((r, i) => {
    if (i === 0 || r.points < rows[i - 1].points) rank = i + 1;
    return { rank, name: r.name as string, points: r.points as number, overs: r.overs as number, you: r.id === userId };
  });
  // The top 10, plus your own row if you are further down.
  return ranked.filter((r, i) => i < 10 || r.you);
}
