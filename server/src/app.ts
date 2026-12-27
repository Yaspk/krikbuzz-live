import express from 'express';
import path from 'node:path';
import type { Db } from './db/pool.js';
import { handleError } from './middleware/error.middleware.js';
import { authRoutes } from './modules/auth/auth.routes.js';
import { deliveryRoutes } from './modules/live-feed/delivery.routes.js';
import type { Runner } from './modules/live-feed/simulator/runner.js';
import { matchRoutes } from './modules/matches/match.routes.js';
import { predictionRoutes } from './modules/predictions/prediction.routes.js';

export function createApp(db: Db, jwtSecret: string, runner: Runner) {
  const app = express();
  app.use(express.json({ limit: '10kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.use('/api/auth', authRoutes(db, jwtSecret));
  app.use('/api/matches', matchRoutes(db));
  app.use('/api/matches', deliveryRoutes(db, jwtSecret, runner));
  app.use('/api/matches', predictionRoutes(db, jwtSecret));

  // Unknown API routes get a JSON 404, not the web page.
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'Not found' });
  });

  // In production the same server also serves the built React app.
  const clientDir = path.resolve(process.cwd(), 'dist/client');
  app.use(express.static(clientDir));

  app.use(handleError);
  return app;
}
