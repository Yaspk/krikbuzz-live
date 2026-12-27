import type { Db } from '../../db/pool.js';
import { endpointsFor, removeEndpoint } from './push.repo.js';
import { loadKeys, vapidHeader, type VapidKeys } from './vapid.js';

const BATCH = 50;

// Sends an empty push. The service worker then asks us what happened,
// so no message content has to be encrypted or trusted.
export function createNotifier(db: Db, subject: string, send: typeof fetch = fetch) {
  let keys: VapidKeys | undefined;

  async function push(endpoint: string) {
    const res = await send(endpoint, {
      method: 'POST',
      headers: {
        Authorization: vapidHeader(endpoint, keys!, subject),
        TTL: '60', // an old wicket is not news
        Urgency: 'high',
        Topic: 'wicket',
      },
      redirect: 'error',
      signal: AbortSignal.timeout(5000),
    });
    // The fan removed the permission or the browser dropped the subscription.
    if (res.status === 404 || res.status === 410) await removeEndpoint(db, endpoint);
    else if (!res.ok) console.error('push status', res.status);
  }

  async function wicket(matchId: string) {
    const endpoints = await endpointsFor(db, matchId);
    if (!endpoints.length) return;
    keys ??= await loadKeys(db);
    for (let i = 0; i < endpoints.length; i += BATCH) {
      await Promise.allSettled(endpoints.slice(i, i + BATCH).map(push));
    }
  }

  return { wicket };
}
