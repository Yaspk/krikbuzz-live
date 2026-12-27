import type { InningsSummary } from '../../../../shared/summary.js';
import type { Db } from '../../db/pool.js';

export async function saveSummary(db: Db, matchId: string, summary: InningsSummary) {
  await db.query(
    `INSERT INTO innings_summaries (match_id, loop_no, innings, summary) VALUES ($1, $2, $3, $4)
     ON CONFLICT (match_id, loop_no, innings) DO NOTHING`,
    [matchId, summary.loopNo, summary.innings, JSON.stringify(summary)],
  );
  // Like old balls, only this match run and the one before are kept.
  await db.query('DELETE FROM innings_summaries WHERE match_id = $1 AND loop_no < $2', [
    matchId, summary.loopNo - 1,
  ]);
}

export async function latestSummary(db: Db, matchId: string): Promise<InningsSummary | null> {
  const { rows } = await db.query(
    'SELECT summary FROM innings_summaries WHERE match_id = $1 ORDER BY loop_no DESC, innings DESC LIMIT 1',
    [matchId],
  );
  return rows[0] ? JSON.parse(rows[0].summary) : null;
}
