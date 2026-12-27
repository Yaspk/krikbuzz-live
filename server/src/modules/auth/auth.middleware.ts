import type { RequestHandler } from 'express';
import jwt from 'jsonwebtoken';
import type { AuthUser } from './auth.service.js';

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
