import { BATTING } from '../../../../shared/players.js';
import { summarise, type Delivery } from '../../../../shared/scorecard.js';

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : word === 'six' ? 'es' : 's'}`;
const total = (balls: Delivery[]) => balls.reduce((t, b) => t + b.runsBat + b.extras, 0);
const legal = (balls: Delivery[]) => balls.filter((b) => !b.extraType).length;
const overs = (balls: Delivery[]) => `${Math.floor(legal(balls) / 6)}.${legal(balls) % 6}`;

function groupBy<K>(balls: Delivery[], key: (b: Delivery) => K) {
  const groups = new Map<K, Delivery[]>();
  for (const b of balls) groups.set(key(b), [...(groups.get(key(b)) ?? []), b]);
  return [...groups];
}

function bestPartnership(balls: Delivery[], order: string[]) {
  let best = { runs: 0, pair: '' };
  let runs = 0;
  let pair = '';
  balls.forEach((b, i) => {
    if (!pair) {
      const s = summarise(balls.slice(0, i));
      pair = `${order[s.striker]} and ${order[s.nonStriker]}`;
    }
    runs += b.runsBat + b.extras;
    if (runs > best.runs) best = { runs, pair };
    if (b.wicket) [runs, pair] = [0, ''];
  });
  return best;
}

// Every highlight the app can show for one innings, most useful first.
// The order matters: it is what fans get when the AI is unavailable.
export function inningsHighlights(balls: Delivery[]): string[] {
  if (!balls.length) return [];
  const lines: string[] = [];

  const batters = groupBy(balls, (b) => b.striker).map(([name, faced]) => ({
    name,
    runs: faced.reduce((t, b) => t + b.runsBat, 0),
    balls: faced.filter((b) => b.extraType !== 'wide').length,
    fours: faced.filter((b) => b.runsBat === 4).length,
    sixes: faced.filter((b) => b.runsBat === 6).length,
  }));
  const top = [...batters].sort((a, b) => b.runs - a.runs || a.balls - b.balls)[0];
  lines.push(`${top.name} top scored with ${top.runs} off ${plural(top.balls, 'ball')} (${plural(top.fours, 'four')}, ${plural(top.sixes, 'six')}).`);

  const bowlers = groupBy(balls, (b) => b.bowler).map(([name, bowled]) => ({
    name,
    wickets: bowled.filter((b) => b.wicket).length,
    runs: total(bowled),
    legal: legal(bowled),
    overs: overs(bowled),
  }));
  const strike = [...bowlers].sort((a, b) => b.wickets - a.wickets || a.runs - b.runs)[0];
  if (strike.wickets) {
    lines.push(`${strike.name} took ${plural(strike.wickets, 'wicket')} for ${plural(strike.runs, 'run')} in ${strike.overs} overs.`);
  }

  const stand = bestPartnership(balls, BATTING[balls[0].innings - 1]);
  if (stand.runs) lines.push(`The best partnership was ${plural(stand.runs, 'run')}, by ${stand.pair}.`);

  const [over, overBalls] = groupBy(balls, (b) => b.over).sort((a, b) => total(b[1]) - total(a[1]))[0];
  lines.push(`The biggest over was over ${over}, which brought ${plural(total(overBalls), 'run')}.`);

  const collapse = groupBy(balls, (b) => b.over)
    .map(([n, list]) => ({ n, wickets: list.filter((b) => b.wicket).length }))
    .sort((a, b) => b.wickets - a.wickets)[0];
  if (collapse.wickets > 1) lines.push(`Over ${collapse.n} saw ${collapse.wickets} wickets fall.`);

  // Needs a full over, so one ball cannot win.
  const tight = bowlers.filter((b) => b.legal >= 6).sort((a, b) => a.runs / a.legal - b.runs / b.legal)[0];
  if (tight) {
    lines.push(`${tight.name} was the most economical bowler, at ${((tight.runs * 6) / tight.legal).toFixed(2)} runs per over.`);
  }

  // Needs ten balls, for the same reason.
  const quick = batters.filter((b) => b.balls >= 10).sort((a, b) => b.runs / b.balls - a.runs / a.balls)[0];
  if (quick) {
    lines.push(`${quick.name} scored fastest, with a strike rate of ${((quick.runs * 100) / quick.balls).toFixed(0)} from ${quick.balls} balls.`);
  }

  const hit = (n: number) => balls.filter((b) => b.runsBat === n).length;
  lines.push(`The innings had ${plural(hit(4), 'four')} and ${plural(hit(6), 'six')}.`);

  const extras = balls.reduce((t, b) => t + b.extras, 0);
  if (extras) lines.push(`The bowling side gave away ${plural(extras, 'extra')}.`);

  return lines;
}

// The line under the score: what this innings means for the match.
export function inningsResult(loopBalls: Delivery[], innings: number, teams: [string, string]) {
  const first = summarise(loopBalls.filter((b) => b.innings === 1)).runs;
  if (innings === 1) return `${teams[1]} need ${first + 1} to win.`;
  const second = summarise(loopBalls.filter((b) => b.innings === 2));
  if (second.runs > first) return `${teams[1]} won by ${plural(10 - second.wickets, 'wicket')}.`;
  if (second.runs === first) return 'The scores are level. The match is tied.';
  return `${teams[0]} won by ${plural(first - second.runs, 'run')}.`;
}
