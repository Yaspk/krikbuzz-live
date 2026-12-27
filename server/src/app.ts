import express from 'express';
import path from 'node:path';

export function createApp() {
  const app = express();
  app.use(express.json({ limit: '10kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  // Unknown API routes get a JSON 404, not the web page.
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'Not found' });
  });

  // In production the same server also serves the built React app.
  const clientDir = path.resolve(process.cwd(), 'dist/client');
  app.use(express.static(clientDir));

  return app;
}
