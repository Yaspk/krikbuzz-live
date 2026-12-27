import express from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { seedAdmin } from '../../src/db/seeds/seed-admin.js';
import { requireAdmin, requireAuth } from '../../src/modules/auth/auth.middleware.js';
import { signToken } from '../../src/modules/auth/auth.service.js';
import { SECRET, testApp } from '../helpers.js';

const fan = { email: 'fan@example.com', password: 'password123', name: 'Asha' };

describe('contract', () => {
  it('GET /api/health returns ok', async () => {
    const { app } = await testApp();
    const res = await request(app).get('/api/health');
    expect(res.body).toEqual({ status: 'ok' });
  });

  it('signs up as a fan even if the body asks for admin', async () => {
    const { app } = await testApp();
    const res = await request(app).post('/api/auth/signup').send({ ...fan, role: 'admin' });
    expect(res.status).toBe(201);
    expect(res.body.token).toBeTypeOf('string');
    expect(res.body.user.role).toBe('fan');
    expect(res.body.user.password_hash).toBeUndefined();
  });

  it('rejects a duplicate email and a wrong password', async () => {
    const { app } = await testApp();
    await request(app).post('/api/auth/signup').send(fan);
    expect((await request(app).post('/api/auth/signup').send(fan)).status).toBe(409);
    const bad = await request(app).post('/api/auth/login').send({ ...fan, password: 'nope12345' });
    expect(bad.status).toBe(401);
  });

  it('logs in and reads the current user with the token', async () => {
    const { app } = await testApp();
    await request(app).post('/api/auth/signup').send(fan);
    const login = await request(app).post('/api/auth/login').send(fan);
    const me = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${login.body.token}`);
    expect(me.body.user.email).toBe(fan.email);
  });

  it('logs in the seeded admin', async () => {
    const { app, db } = await testApp();
    await seedAdmin(db, 'admin@example.com', 'admin-password');
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@example.com', password: 'admin-password' });
    expect(res.body.user.role).toBe('admin');
  });
});

describe('role checks', () => {
  const app = express();
  app.get('/admin', requireAuth(SECRET), requireAdmin, (_req, res) => {
    res.json({ ok: true });
  });
  const call = (role: 'fan' | 'admin') =>
    request(app).get('/admin').set('Authorization', `Bearer ${signToken({ id: 1, role }, SECRET)}`);

  it('returns 401, 403 and 200', async () => {
    expect((await request(app).get('/admin')).status).toBe(401);
    expect((await call('fan')).status).toBe(403);
    expect((await call('admin')).status).toBe(200);
  });
});
