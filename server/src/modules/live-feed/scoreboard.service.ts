export type Delivery = {
  innings: number;
  over: number;
  ball: number;
  striker: string;
  bowler: string;
  runsBat: number;
  extras: number;
  extraType: 'wide' | 'noball' | null;
  wicket: boolean;
};

export type Ball = Delivery & { seq: number; commentary: string | null };

// Takes the deliveries of ONE innings, in order.
export function summarise(balls: Delivery[]) {
  let runs = 0;
  let wickets = 0;
  let legalBalls = 0;
  // Positions in the batting order.
  let striker = 0;
  let nonStriker = 1;

  for (const b of balls) {
    runs += b.runsBat + b.extras;
    if (b.runsBat % 2 === 1) [striker, nonStriker] = [nonStriker, striker];
    if (b.wicket) {
      wickets += 1;
      striker = wickets + 1; // the next batter comes in
    }
    // Wides and no-balls add runs but are not legal balls.
    if (!b.extraType) {
      legalBalls += 1;
      if (legalBalls % 6 === 0) [striker, nonStriker] = [nonStriker, striker];
    }
  }

  return {
    runs,
    wickets,
    legalBalls,
    overs: `${Math.floor(legalBalls / 6)}.${legalBalls % 6}`,
    runRate: legalBalls ? Number(((runs * 6) / legalBalls).toFixed(2)) : 0,
    striker,
    nonStriker,
  };
}

export const OVERS = 20;

export function isInningsOver(balls: Delivery[], innings: number, target: number) {
  const s = summarise(balls);
  return s.wickets === 10 || s.legalBalls === OVERS * 6 || (innings === 2 && s.runs >= target);
}
