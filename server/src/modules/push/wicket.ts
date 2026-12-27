import { summarise } from '../../../../shared/scorecard.js';
import type { Db } from '../../db/pool.js';
import { ballsInLoop } from '../live/ball.repo.js';

// The words of the notification, written from the stored balls.
export async function latestWicket(db: Db, matchId: string) {
  const { rows } = await db.query(
    `SELECT seq, loop_no AS "loopNo" FROM balls
     WHERE match_id = $1 AND wicket ORDER BY seq DESC LIMIT 1`,
    [matchId],
  );
  if (!rows[0]) return null;
  const balls = await ballsInLoop(db, matchId, rows[0].loopNo);
  const out = balls.find((b) => b.seq === rows[0].seq)!;
  const score = summarise(balls.filter((b) => b.innings === out.innings && b.seq <= out.seq));
  const teams = await db.query('SELECT team_a, team_b FROM matches WHERE id = $1', [matchId]);
  const team: string = out.innings === 1 ? teams.rows[0].team_a : teams.rows[0].team_b;

  return {
    seq: out.seq,
    title: `Wicket! ${out.striker} is out`,
    body: `${team} ${score.runs}/${score.wickets} (${score.overs} overs). Bowled by ${out.bowler}.`,
  };
}
