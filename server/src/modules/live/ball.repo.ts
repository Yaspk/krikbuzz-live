import type { Ball } from '../../../../shared/scorecard.js';
import type { Db } from '../../db/pool.js';

// Renames database columns to the names the API uses.
const COLUMNS = `seq, innings, over_no AS "over", ball_no AS "ball", striker, bowler,
  runs_bat AS "runsBat", extras, extra_type AS "extraType", wicket, commentary`;

export async function ballsSince(db: Db, matchId: string, since: number): Promise<Ball[]> {
  const { rows } = await db.query(
    `SELECT ${COLUMNS} FROM balls WHERE match_id = $1 AND seq > $2 ORDER BY seq`,
    [matchId, since],
  );
  return rows;
}

// Bounded replay pages keep reconnecting sockets from loading an entire match
// into memory in one query. The caller advances the cursor using the last seq.
export async function ballsSincePage(
  db: Db, matchId: string, since: number, limit = 500,
): Promise<Ball[]> {
  const { rows } = await db.query(
    `SELECT ${COLUMNS} FROM balls WHERE match_id = $1 AND seq > $2 ORDER BY seq LIMIT $3`,
    [matchId, since, limit],
  );
  return rows;
}

export async function latestPosition(db: Db, matchId: string) {
  const { rows } = await db.query(
    'SELECT seq, loop_no AS "loopNo" FROM balls WHERE match_id = $1 ORDER BY seq DESC LIMIT 1',
    [matchId],
  );
  return (rows[0] ?? { seq: 0, loopNo: 1 }) as { seq: number; loopNo: number };
}

export async function ballsInLoop(db: Db, matchId: string, loopNo: number): Promise<Ball[]> {
  const { rows } = await db.query(
    `SELECT ${COLUMNS} FROM balls WHERE match_id = $1 AND loop_no = $2 ORDER BY seq`,
    [matchId, loopNo],
  );
  return rows;
}

export async function insertBall(db: Db, matchId: string, loopNo: number, b: Ball) {
  await db.query(
    `INSERT INTO balls (match_id, seq, loop_no, innings, over_no, ball_no, striker, bowler,
       runs_bat, extras, extra_type, wicket)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)`,
    [matchId, b.seq, loopNo, b.innings, b.over, b.ball, b.striker, b.bowler,
      b.runsBat, b.extras, b.extraType, b.wicket],
  );
}

// The simulator never stops. Keep about 14 hours of balls for long reconnects,
// so the table and the largest replay stay bounded.
export const KEPT_BALLS = 20_000;

export async function deleteOldBalls(db: Db, matchId: string, latestSeq: number) {
  await db.query('DELETE FROM balls WHERE match_id = $1 AND seq <= $2', [matchId, latestSeq - KEPT_BALLS]);
}

// The seq just before this match run began: a new viewer replays from here.
export async function loopStartSeq(db: Db, matchId: string, loopNo: number): Promise<number> {
  const { rows } = await db.query(
    'SELECT seq FROM balls WHERE match_id = $1 AND loop_no = $2 ORDER BY seq LIMIT 1',
    [matchId, loopNo],
  );
  return rows[0] ? rows[0].seq - 1 : 0;
}
