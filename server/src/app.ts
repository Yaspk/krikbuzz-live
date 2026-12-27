import express, { type ErrorRequestHandler } from 'express';
import path from 'node:path';
import type { Db } from './db/pool.js';
import { noLlm } from './modules/ai/llm.js';
import { chatRoutes, type ChatDeps } from './modules/chat/chat.routes.js';
import { askRoutes } from './modules/ask/ask.routes.js';
import { authRoutes } from './modules/auth/auth.routes.js';
import { matchRoutes } from './modules/matches/match.routes.js';
import { predictionRoutes } from './modules/predictions/prediction.routes.js';
import { pushRoutes } from './modules/push/push.routes.js';
import { summaryRoutes } from './modules/summary/summary.routes.js';
import type { Runner } from './modules/live/runner.js';

const handleError: ErrorRequestHandler = (err, _req, res, _next) => {
  // A valid token for a user who no longer exists (foreign key violation).
  if (err.code === '23503') {
    res.status(401).json({ error: 'Please log in' });
    return;
  }
  const status = err.status ?? 500;
  if (status >= 500) console.error(err);
  res.status(status).json({ error: status >= 500 ? 'Something went wrong' : 'Bad request' });
};

export function createApp(
  db: Db,
  jwtSecret: string,
  runner: Runner,
  chat: ChatDeps = { llm: noLlm, broadcast: () => {} },
) {
  const app = express();
  app.use(express.json({ limit: '10kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.use('/api/auth', authRoutes(db, jwtSecret));
  app.use('/api/matches', matchRoutes(db, jwtSecret, runner));
  app.use('/api/matches', predictionRoutes(db, jwtSecret));
  app.use('/api/matches', summaryRoutes(db));
  app.use('/api/matches', pushRoutes(db, jwtSecret));

  app.use('/api/matches', chatRoutes(db, jwtSecret, chat));

  app.use('/api/matches', askRoutes(db, jwtSecret, chat.llm, chat.rateLimit));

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
