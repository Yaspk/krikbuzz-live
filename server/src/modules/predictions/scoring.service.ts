import { isInningsOver, OVERS, summarise, type Delivery } from '../live-feed/scoreboard.service.js';

// The runs buckets a fan can pick. A bucket is stored as its position in this list.
export const BUCKETS = ['0 - 5', '6 - 10', '11 - 15', '16 - 20', '21+'];
const HIGHEST_RUNS = [5, 10, 15, 20, Infinity];

export const bucketFor = (runs: number) => HIGHEST_RUNS.findIndex((max) => runs <= max);

// 10 for the right bucket, 3 for a neighbouring one, otherwise nothing.
export function pointsFor(picked: number, runs: number) {
  const distance = Math.abs(picked - bucketFor(runs));
  return distance === 0 ? 10 : distance === 1 ? 3 : 0;
}

export type Over = { loopNo: number; innings: number; over: number };

const inningsBalls = (balls: Delivery[], innings: number) => balls.filter((b) => b.innings === innings);

function inningsFinished(loopBalls: Delivery[], innings: number) {
  const target = summarise(inningsBalls(loopBalls, 1)).runs + 1;
  return isInningsOver(inningsBalls(loopBalls, innings), innings, target);
}

// The one over fans can predict now: the first over that has not started.
export function openOver(loopBalls: Delivery[], loopNo: number): Over {
  const last = loopBalls.at(-1);
  if (!last) return { loopNo, innings: 1, over: 1 };

  if (last.over === OVERS || inningsFinished(loopBalls, last.innings)) {
    return last.innings === 1 ? { loopNo, innings: 2, over: 1 } : { loopNo: loopNo + 1, innings: 1, over: 1 };
  }
  return { loopNo, innings: last.innings, over: last.over + 1 };
}

// null while the over can still change. runs is null if the over was never bowled.
export function overResult(loopBalls: Delivery[], innings: number, over: number) {
  const balls = loopBalls.filter((b) => b.innings === innings && b.over === over);
  const complete = balls.filter((b) => !b.extraType).length === 6;
  if (!complete && !inningsFinished(loopBalls, innings)) return null;
  return { runs: balls.length ? balls.reduce((sum, b) => sum + b.runsBat + b.extras, 0) : null };
}
