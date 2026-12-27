import { isInningsOver, OVERS, summarise, type Delivery } from './scorecard.js';

export const BUCKETS = ['0-5', '6-10', '11+'] as const;
export type Bucket = (typeof BUCKETS)[number];

export const bucketFor = (runs: number): Bucket => (runs <= 5 ? '0-5' : runs <= 10 ? '6-10' : '11+');

// 10 for the right bucket, 3 for the one next to it, 0 otherwise.
export function pointsFor(picked: Bucket, actual: Bucket) {
  const distance = Math.abs(BUCKETS.indexOf(picked) - BUCKETS.indexOf(actual));
  return distance === 0 ? 10 : distance === 1 ? 3 : 0;
}

// The one over fans can predict now: the next over that has not started.
export function openOver(loopBalls: Delivery[]) {
  const latest = loopBalls.at(-1);
  if (!latest) return { innings: 1, over: 1, nextMatch: false };

  const { innings, over } = latest;
  const current = loopBalls.filter((b) => b.innings === innings);
  const target = summarise(loopBalls.filter((b) => b.innings === 1)).runs + 1;

  if (over < OVERS && !isInningsOver(current, innings, target)) {
    return { innings, over: over + 1, nextMatch: false };
  }
  return innings === 1
    ? { innings: 2, over: 1, nextMatch: false }
    : { innings: 1, over: 1, nextMatch: true };
}

// Returns null while the over can still have more balls.
export function overResult(loopBalls: Delivery[], innings: number, over: number) {
  const current = loopBalls.filter((b) => b.innings === innings);
  const target = summarise(loopBalls.filter((b) => b.innings === 1)).runs + 1;
  const balls = current.filter((b) => b.over === over);
  const complete = balls.filter((b) => !b.extraType).length === 6;
  const inningsDone = current.length > 0 && isInningsOver(current, innings, target);

  if (!complete && !inningsDone) return null;
  // The innings ended before this over began, so nobody can score from it.
  if (balls.length === 0) return { bowled: false as const };
  const runs = balls.reduce((sum, b) => sum + b.runsBat + b.extras, 0);
  return { bowled: true as const, runs, bucket: bucketFor(runs) };
}

export type Leader = { userId: number; name: string; points: number; exact: number };
