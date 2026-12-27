import type { Db } from '../../db/pool.js';
import type { Ball } from './scoreboard.service.js';

// The shape of a ball as sent to browsers.
export const toMessage = (ball: Ball) => ({ type: 'ball' as const, ...ball });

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

export async function deleteOldLoops(db: Db, matchId: string, currentLoop: number) {
  await db.query('DELETE FROM balls WHERE match_id = $1 AND loop_no < $2', [matchId, currentLoop - 1]);
}
