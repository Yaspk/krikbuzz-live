import { useEffect, useState } from 'react';
import type { Ball } from '../../../../shared/scorecard';
import { load, save } from './storage';

// Shows the last scorecard seen on this device until the live feed catches up.
export function useSavedBalls(live: Ball[], connected: boolean) {
  const [saved, setSaved] = useState(() => load<Ball[]>('balls') ?? []);
  const lastLive = live.at(-1)?.seq ?? 0;
  const behind = lastLive < (saved.at(-1)?.seq ?? 0);

  // Once connected, the server is right even if it has fewer balls (a fresh database).
  useEffect(() => {
    if (!connected || !saved.length) return;
    const timer = setTimeout(() => setSaved([]), 3000);
    return () => clearTimeout(timer);
  }, [connected, saved]);

  useEffect(() => {
    if (!behind && live.length) save('balls', live);
  }, [lastLive, behind]);

  return { balls: behind ? saved : live, fromDevice: behind && !connected };
}
