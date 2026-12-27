import type { RequestHandler } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import type { Db } from './db/pool.js';

export type AuthUser = { id: number; role: 'fan' | 'admin' };

export const hashPassword = (password: string) => bcrypt.hash(password, 10);
export const checkPassword = (password: string, hash: string) => bcrypt.compare(password, hash);

export function signToken(user: AuthUser, secret: string) {
  return jwt.sign({ role: user.role }, secret, {
    subject: String(user.id),
    expiresIn: '7d',
  });
}

export function requireAuth(secret: string): RequestHandler {
  return (req, res, next) => {
    const [scheme, token] = (req.headers.authorization ?? '').split(' ');
    try {
      if (scheme !== 'Bearer' || !token) throw new Error('No token');
      const payload = jwt.verify(token, secret, { algorithms: ['HS256'] }) as jwt.JwtPayload;
      res.locals.user = { id: Number(payload.sub), role: payload.role } satisfies AuthUser;
    } catch {
      res.status(401).json({ error: 'Please log in' });
      return;
    }
    next();
  };
}

// Use after requireAuth.
export const requireFan: RequestHandler = (_req, res, next) => {
  if (res.locals.user?.role !== 'fan') {
    res.status(403).json({ error: 'Only fans can make predictions' });
    return;
  }
  next();
};

// Use after requireAuth.
export const requireAdmin: RequestHandler = (_req, res, next) => {
  if (res.locals.user?.role !== 'admin') {
    res.status(403).json({ error: 'Admins only' });
    return;
  }
  next();
};

export async function seedAdmin(db: Db, email: string, password: string) {
  await db.query(
    `INSERT INTO users (email, name, password_hash, role)
     VALUES ($1, 'Admin', $2, 'admin')
     ON CONFLICT (email) DO UPDATE SET password_hash = $2, role = 'admin'`,
    [email.trim().toLowerCase(), await hashPassword(password)],
  );
}
