import type { Db } from '../../db/pool.js';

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
