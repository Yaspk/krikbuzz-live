import type { Db } from '../../db/pool.js';

const DEVICES = 5; // per fan

export async function subscribe(db: Db, matchId: string, userId: number, endpoint: string) {
  const { rows } = await db.query('SELECT endpoint FROM push_subscriptions WHERE user_id = $1', [userId]);
  if (rows.length >= DEVICES && !rows.some((r) => r.endpoint === endpoint)) {
    await db.query('DELETE FROM push_subscriptions WHERE endpoint = $1', [rows[0].endpoint]);
  }
  await db.query(
    `INSERT INTO push_subscriptions (endpoint, user_id, match_id) VALUES ($1, $2, $3)
     ON CONFLICT (endpoint) DO UPDATE SET user_id = $2, match_id = $3`,
    [endpoint, userId, matchId],
  );
}

export async function unsubscribe(db: Db, endpoint: string, userId: number) {
  await db.query('DELETE FROM push_subscriptions WHERE endpoint = $1 AND user_id = $2', [endpoint, userId]);
}

export async function endpointsFor(db: Db, matchId: string): Promise<string[]> {
  const { rows } = await db.query('SELECT endpoint FROM push_subscriptions WHERE match_id = $1', [matchId]);
  return rows.map((r) => r.endpoint);
}

export async function removeEndpoint(db: Db, endpoint: string) {
  await db.query('DELETE FROM push_subscriptions WHERE endpoint = $1', [endpoint]);
}
