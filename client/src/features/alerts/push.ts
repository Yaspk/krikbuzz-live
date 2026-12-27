// The browser side of web push.
import { api, tokenStore } from '../../lib/api';

const BASE = '/api/matches/demo/push';

export async function pushRegistration() {
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) return null;
  return (await navigator.serviceWorker.getRegistration()) ?? null;
}

const bytes = (base64url: string) =>
  Uint8Array.from(atob(base64url.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

const tell = (path: string, endpoint: string) =>
  api(`${BASE}/${path}`, { endpoint }, tokenStore.get() ?? undefined);

export const syncSubscription = (sub: PushSubscription) => tell('subscribe', sub.endpoint);

export async function turnOn(registration: ServiceWorkerRegistration) {
  if ((await Notification.requestPermission()) !== 'granted') {
    throw new Error('Notifications are blocked. Allow them in your browser settings.');
  }
  const { publicKey } = await api<{ publicKey: string }>(`${BASE}/key`);
  const sub = await registration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: bytes(publicKey),
  });
  await syncSubscription(sub);
}

export async function turnOff(registration: ServiceWorkerRegistration) {
  const sub = await registration.pushManager.getSubscription();
  if (!sub) return;
  await tell('unsubscribe', sub.endpoint);
  await sub.unsubscribe();
}
