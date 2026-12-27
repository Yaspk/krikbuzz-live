// Turns the raw list of balls into what the screen shows.
// The scoring function is the same one the server uses.
import { BATTING } from '../../../../shared/players';
import { openOver } from '../../../../shared/prediction';
import { isInningsOver, summarise, type Ball } from '../../../../shared/scorecard';

export type FeedBall = Ball & { scoreAfter: string };

// Adds the team score as it stood after each ball. Restarts for each innings.
function withScores(balls: Ball[]): FeedBall[] {
  let innings = 0;
  let runs = 0;
  let wickets = 0;
  return balls.map((b) => {
    if (b.innings !== innings) [innings, runs, wickets] = [b.innings, 0, 0];
    runs += b.runsBat + b.extras;
    if (b.wicket) wickets += 1;
    return { ...b, scoreAfter: `${runs}/${wickets}` };
  });
}

function batterStats(balls: Ball[], name: string) {
  const faced = balls.filter((b) => b.striker === name);
  return {
    name,
    runs: faced.reduce((sum, b) => sum + b.runsBat, 0),
    // A batter is not charged with facing a wide.
    balls: faced.filter((b) => b.extraType !== 'wide').length,
  };
}

function bowlerStats(balls: Ball[], name: string) {
  const bowled = balls.filter((b) => b.bowler === name);
  const legal = bowled.filter((b) => !b.extraType).length;
  return {
    name,
    overs: `${Math.floor(legal / 6)}.${legal % 6}`,
    runs: bowled.reduce((sum, b) => sum + b.runsBat + b.extras, 0),
    wickets: bowled.filter((b) => b.wicket).length,
  };
}

export function matchView(balls: Ball[]) {
  // A new match starts where innings goes from 2 back to 1.
  let start = 0;
  for (let i = 1; i < balls.length; i++) {
    if (balls[i - 1].innings === 2 && balls[i].innings === 1) start = i;
  }
  const match = balls.slice(start);
  const latest = match.at(-1);
  if (!latest) return null;

  const current = match.filter((b) => b.innings === latest.innings);
  const score = summarise(current);
  const target =
    latest.innings === 2 ? summarise(match.filter((b) => b.innings === 1)).runs + 1 : null;

  const thisOver = current.filter((b) => b.over === latest.over);
  // The over is finished after six legal balls, or when the innings ends.
  const overDone =
    thisOver.filter((b) => !b.extraType).length === 6 ||
    isInningsOver(current, latest.innings, target ?? 0);

  return {
    latest,
    overDone,
    // The two batters at the crease, the one on strike first. Empty once all out.
    batters: [score.striker, score.nonStriker]
      .map((position) => BATTING[latest.innings - 1][position])
      .filter((name) => name && score.wickets < 10)
      .map((name) => batterStats(current, name)),
    bowler: bowlerStats(current, latest.bowler),
    score,
    target,
    open: openOver(match),
    thisOver,
    recent: withScores(match).slice(-30).reverse(), // newest first
  };
}

export type MatchView = NonNullable<ReturnType<typeof matchView>>;

// Cricket notation counts completed overs: the 6th ball of the 2nd over is 1.6.
export const ballLabel = (b: Ball) => `${b.over - 1}.${b.ball}`;

// Short mark for a ball, such as 4, W or 1wd.
export function ballMark(b: Ball) {
  if (b.wicket) return 'W';
  if (b.extraType === 'wide') return `${b.runsBat + b.extras}wd`;
  if (b.extraType === 'noball') return `${b.runsBat + b.extras}nb`;
  return String(b.runsBat);
}

// Full sentence for a ball, used in the feed and by screen readers.
export function describeBall(b: Ball) {
  const runs = b.runsBat + b.extras;
  let result = runs === 0 ? 'no run' : `${runs} run${runs === 1 ? '' : 's'}`;
  if (b.extraType === 'wide') result = `wide, ${result}`;
  if (b.extraType === 'noball') result = `no-ball, ${result}`;
  if (b.wicket) result = 'OUT';
  return `${b.bowler} to ${b.striker}, ${result}`;
}
