import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

export type AuthUser = { id: number; role: 'fan' | 'admin' };

export const hashPassword = (password: string) => bcrypt.hash(password, 10);
export const checkPassword = (password: string, hash: string) => bcrypt.compare(password, hash);

export function signToken(user: AuthUser, secret: string) {
  return jwt.sign({ role: user.role }, secret, {
    subject: String(user.id),
    expiresIn: '7d',
  });
}
