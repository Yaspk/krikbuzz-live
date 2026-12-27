import { BUCKETS, overResult, pointsFor, type Bucket, type Leader } from '../../../../shared/prediction.js';
import type { Delivery } from '../../../../shared/scorecard.js';
export type { Leader };
import type { Db } from '../../db/pool.js';

type Target = { loopNo: number; innings: number; over: number };

export async function savePrediction(
  db: Db, matchId: string, t: Target, userId: number, bucket: Bucket,
): Promise<'saved' | 'duplicate' | 'locked'> {
  try {
    // One statement: it inserts only if no ball of that over is stored.
    const { rowCount } = await db.query(
      `INSERT INTO predictions (match_id, loop_no, innings, over_no, user_id, bucket)
       SELECT $1::text, $2::int, $3::int, $4::int, $5::int, $6::text
       WHERE NOT EXISTS (
         SELECT 1 FROM balls
         WHERE match_id = $1 AND loop_no = $2 AND innings = $3 AND over_no = $4
       )`,
      [matchId, t.loopNo, t.innings, t.over, userId, bucket],
    );
    return rowCount ? 'saved' : 'locked';
  } catch (err) {
    if ((err as { code?: string }).code === '23505') return 'duplicate';
    throw err;
  }
}

// Scores every waiting prediction whose over is finished. Safe to run twice.
export async function settle(db: Db, matchId: string, loopNo: number, loopBalls: Delivery[]) {
  const { rows } = await db.query(
    `SELECT DISTINCT innings, over_no AS "over" FROM predictions
     WHERE match_id = $1 AND loop_no = $2 AND points IS NULL`,
    [matchId, loopNo],
  );

  let scored = false;
  for (const { innings, over } of rows) {
    const result = overResult(loopBalls, innings, over);
    if (!result) continue;
    for (const bucket of BUCKETS) {
      const points = result.bowled ? pointsFor(bucket, result.bucket) : 0;
      await db.query(
        `UPDATE predictions SET points = $1, actual_runs = $7
         WHERE match_id = $2 AND loop_no = $3 AND innings = $4 AND over_no = $5
           AND bucket = $6 AND points IS NULL`,
        [points, matchId, loopNo, innings, over, bucket, result.bowled ? result.runs : null],
      );
    }
    scored = true;
  }
  return scored;
}

export async function leaderboard(db: Db, matchId: string): Promise<Leader[]> {
  const { rows } = await db.query(
    `SELECT u.id AS "userId", u.name, SUM(COALESCE(p.points, 0)) AS points,
       SUM(CASE WHEN p.points = 10 THEN 1 ELSE 0 END) AS exact
     FROM predictions p JOIN users u ON u.id = p.user_id
     WHERE p.match_id = $1
     GROUP BY u.id, u.name
     ORDER BY points DESC, exact DESC, u.name
     LIMIT 20`,
    [matchId],
  );
  // Postgres returns SUM as text, so turn it back into a number.
  return rows.map((r) => ({
    userId: r.userId, name: r.name, points: Number(r.points), exact: Number(r.exact),
  }));
}

export async function myPredictions(db: Db, matchId: string, userId: number) {
  const { rows } = await db.query(
    `SELECT loop_no AS "loopNo", innings, over_no AS "over", bucket, points,
       actual_runs AS "actualRuns" FROM predictions
     WHERE match_id = $1 AND user_id = $2
     ORDER BY loop_no DESC, innings DESC, over_no DESC
     LIMIT 5`,
    [matchId, userId],
  );
  return rows;
}
