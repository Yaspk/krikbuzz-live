import { hashPassword } from '../../modules/auth/auth.service.js';
import type { Db } from '../pool.js';

export async function seedAdmin(db: Db, email: string, password: string) {
  await db.query(
    `INSERT INTO users (email, name, password_hash, role)
     VALUES ($1, 'Admin', $2, 'admin')
     ON CONFLICT (email) DO UPDATE SET password_hash = $2, role = 'admin'`,
    [email.trim().toLowerCase(), await hashPassword(password)],
  );
}
