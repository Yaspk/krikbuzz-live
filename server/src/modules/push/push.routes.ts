import { Router } from 'express';
import type { Db } from '../../db/pool.js';
import { requireAuth } from '../auth/auth.service.js';
import { isPushEndpoint } from './endpoint.js';
import { subscribe, unsubscribe } from './push.repo.js';
import { loadKeys } from './vapid.js';
import { latestWicket } from './wicket.js';

export function pushRoutes(db: Db, secret: string) {
  const router = Router();

  router.param('id', (_req, res, next, id) => {
    if (id !== 'demo') res.status(404).json({ error: 'Match not found' });
    else next();
  });

  router.get('/:id/push/key', async (_req, res) => {
    res.json({ publicKey: (await loadKeys(db)).publicKey });
  });

  router.post('/:id/push/subscribe', requireAuth(secret), async (req, res) => {
    const endpoint = req.body?.endpoint;
    if (!isPushEndpoint(endpoint)) {
      res.status(400).json({ error: 'This browser’s push service is not supported' });
      return;
    }
    await subscribe(db, req.params.id as string, res.locals.user.id, endpoint);
    res.status(201).json({ subscribed: true });
  });

  router.post('/:id/push/unsubscribe', requireAuth(secret), async (req, res) => {
    await unsubscribe(db, String(req.body?.endpoint ?? ''), res.locals.user.id);
    res.json({ subscribed: false });
  });

  router.get('/:id/wicket', async (req, res) => {
    res.json({ wicket: await latestWicket(db, req.params.id as string) });
  });

  return router;
}
