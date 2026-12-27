import type { ChatMessage } from '../../../../shared/chat.js';
import type { Db } from '../../db/pool.js';

const KEEP = 500; // older messages are deleted to keep the database small

export async function saveMessage(db: Db, matchId: string, userId: number, text: string) {
  const { rows } = await db.query(
    `INSERT INTO chat_messages (match_id, user_id, text) VALUES ($1, $2, $3) RETURNING id`,
    [matchId, userId, text],
  );
  const id: number = rows[0].id;
  await db.query('DELETE FROM chat_messages WHERE id <= $1', [id - KEEP]);
  const user = await db.query('SELECT name FROM users WHERE id = $1', [userId]);
  return { id, userId, name: user.rows[0].name as string, text } satisfies ChatMessage;
}

// The latest 50 messages, oldest first.
export async function recentMessages(db: Db, matchId: string): Promise<ChatMessage[]> {
  const { rows } = await db.query(
    `SELECT m.id, m.user_id AS "userId", u.name, m.text
     FROM chat_messages m JOIN users u ON u.id = m.user_id
     WHERE m.match_id = $1 ORDER BY m.id DESC LIMIT 50`,
    [matchId],
  );
  return rows.reverse();
}
