import { Router } from 'express';
import type { Db } from '../../db/pool.js';
import { requireAuth } from './auth.middleware.js';
import { checkPassword, hashPassword, signToken } from './auth.service.js';

// Reads a string field, so numbers or objects in the body cannot cause crashes.
const text = (value: unknown) => (typeof value === 'string' ? value.trim() : '');

export function authRoutes(db: Db, secret: string) {
  const router = Router();

  router.post('/signup', async (req, res) => {
    const email = text(req.body?.email).toLowerCase();
    const name = text(req.body?.name);
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    // bcrypt only reads the first 72 bytes of a password.
    const passwordOk = password.length >= 8 && Buffer.byteLength(password) <= 72;
    if (!/^\S+@\S+\.\S+$/.test(email) || !name || name.length > 40 || !passwordOk) {
      res.status(400).json({ error: 'Enter a valid email, a name and a password of 8 to 72 characters' });
      return;
    }

    // The role is never read from the request. The database default is 'fan'.
    try {
      const { rows } = await db.query(
        `INSERT INTO users (email, name, password_hash) VALUES ($1, $2, $3)
         RETURNING id, email, name, role`,
        [email, name, await hashPassword(password)],
      );
      res.status(201).json({ token: signToken(rows[0], secret), user: rows[0] });
    } catch (err) {
      // 23505 is Postgres's code for a broken UNIQUE rule.
      if ((err as { code?: string }).code !== '23505') throw err;
      res.status(409).json({ error: 'That email is already registered' });
    }
  });

  router.post('/login', async (req, res) => {
    const email = text(req.body?.email).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    const { rows } = await db.query('SELECT * FROM users WHERE email = $1', [email]);
    const found = rows[0];
    if (!found || !(await checkPassword(password, found.password_hash))) {
      res.status(401).json({ error: 'Wrong email or password' });
      return;
    }

    const user = { id: found.id, email: found.email, name: found.name, role: found.role };
    res.json({ token: signToken(user, secret), user });
  });

  router.get('/me', requireAuth(secret), async (_req, res) => {
    const { rows } = await db.query('SELECT id, email, name, role FROM users WHERE id = $1', [
      res.locals.user.id,
    ]);
    if (!rows[0]) {
      res.status(401).json({ error: 'Please log in' });
      return;
    }
    res.json({ user: rows[0] });
  });

  return router;
}
