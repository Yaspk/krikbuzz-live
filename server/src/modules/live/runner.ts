import { ballsInLoop, deleteOldBalls, insertBall, latestPosition } from './ball.repo.js';
import type { Db } from '../../db/pool.js';
import { settle } from '../predictions/prediction.repo.js';
import { isInningsOver, summarise, type Ball } from '../../../../shared/scorecard.js';
import { nextDelivery } from './engine.js';

const INTERVAL_MS = 2500;

type OnBall = (matchId: string, ball: Ball) => void;

export function createRunner(
  db: Db,
  onBall: OnBall = () => {},
  onScored: (matchId: string) => void = () => {},
  onInningsEnd: (matchId: string, loopNo: number, balls: Ball[]) => void = () => {},
) {
  const matchId = 'demo';
  // Kept in memory so we do not re-read the whole match every 2.5 seconds.
  let state: { seq: number; loopNo: number; balls: Ball[] } | null = null;
  let queue: Promise<unknown> = Promise.resolve();

  async function bowl(): Promise<Ball> {
    if (!state) {
      // First ball after a start or an error: rebuild from the database.
      const { seq, loopNo } = await latestPosition(db, matchId);
      state = { seq, loopNo, balls: await ballsInLoop(db, matchId, loopNo) };
    }
    const { delivery, newLoop } = nextDelivery(state.balls);
    const loopNo = newLoop ? state.loopNo + 1 : state.loopNo;
    const ball: Ball = { ...delivery, seq: state.seq + 1, commentary: null };

    try {
      await insertBall(db, matchId, loopNo, ball);
    } catch (err) {
      state = null; // our copy may be out of date
      throw err;
    }

    state = { seq: ball.seq, loopNo, balls: newLoop ? [ball] : [...state.balls, ball] };
    onBall(matchId, ball); // only after the ball is safely stored
    // True only on the last ball: the next delivery starts a new innings.
    const current = state.balls.filter((b) => b.innings === ball.innings);
    const target = summarise(state.balls.filter((b) => b.innings === 1)).runs + 1;
    if (isInningsOver(current, ball.innings, target)) onInningsEnd(matchId, loopNo, state.balls);
    // The ball is already sent, so a scoring problem never holds up the live feed.
    try {
      if (newLoop) await deleteOldBalls(db, matchId, ball.seq);
      if (await settle(db, matchId, loopNo, state.balls)) onScored(matchId);
    } catch (err) {
      console.error('scoring', (err as Error).message);
    }
    return ball;
  }

  // Runs one ball at a time, even if the timer and an admin ask together.
  function step(): Promise<Ball> {
    // Another instance may have taken this seq. bowl() then reloads, so try once more.
    const result = queue.then(() => bowl().catch((err) => {
      if (err.code === '23505') return bowl();
      throw err;
    }));
    queue = result.catch(() => {});
    return result;
  }

  function start() {
    const tick = async () => {
      const startedAt = Date.now();
      await step().catch((err) => console.error('simulator', err.message));
      setTimeout(tick, Math.max(0, INTERVAL_MS - (Date.now() - startedAt)));
    };
    void tick();
  }

  return { step, start };
}

export type Runner = ReturnType<typeof createRunner>;
