import { summarise, type Delivery } from '../../../../shared/scorecard.js';
import type { Db } from '../../db/pool.js';
import type { Llm } from '../ai/llm.js';
import { inningsHighlights, inningsResult } from './highlights.js';
import { pickHighlights } from './pick.js';
import { saveSummary } from './summary.repo.js';

// Runs once when an innings ends, so the model is called once for all fans.
export function createSummariser(db: Db, llm: Llm, broadcast: (matchId: string, message: object) => void) {
  async function add(matchId: string, loopNo: number, loopBalls: Delivery[]) {
    const innings = loopBalls.at(-1)!.innings;
    const balls = loopBalls.filter((b) => b.innings === innings);
    const { rows } = await db.query('SELECT team_a, team_b FROM matches WHERE id = $1', [matchId]);
    const teams: [string, string] = [rows[0].team_a, rows[0].team_b];
    const { runs, wickets, overs } = summarise(balls);

    const summary = {
      loopNo,
      innings,
      team: teams[innings - 1],
      score: `${runs}/${wickets} (${overs} overs)`,
      result: inningsResult(loopBalls, innings, teams),
      highlights: await pickHighlights(inningsHighlights(balls), llm),
    };
    await saveSummary(db, matchId, summary);
    broadcast(matchId, { type: 'summary', summary });
  }

  return { add };
}
