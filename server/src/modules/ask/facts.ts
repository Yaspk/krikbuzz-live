import { BATTING } from '../../../../shared/players.js';
import { summarise, type Delivery } from '../../../../shared/scorecard.js';

export type Fact = { topic: string; text: string };

const overs = (legal: number) => `${Math.floor(legal / 6)}.${legal % 6}`;
const sum = (balls: Delivery[]) => balls.reduce((total, b) => total + b.runsBat + b.extras, 0);
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

// Every sentence the app is able to say about a match. All numbers come from stored balls.
export function matchFacts(balls: Delivery[], teams: [string, string]): Fact[] {
  const latest = balls.at(-1);
  if (!latest) return [];
  const facts: Fact[] = [];
  const add = (topic: string, text: string) => facts.push({ topic, text });

  const first = balls.filter((b) => b.innings === 1);
  const current = balls.filter((b) => b.innings === latest.innings);
  const now = summarise(current);
  const team = teams[latest.innings - 1];

  add('score', `${team} are ${now.runs}/${now.wickets} after ${now.overs} overs.`);
  add('run rate', `The current run rate is ${now.runRate.toFixed(2)}.`);
  if (latest.innings === 2) {
    const f = summarise(first);
    add('first innings', `${teams[0]} scored ${f.runs}/${f.wickets} in ${f.overs} overs.`);
    const need = f.runs + 1 - now.runs;
    add('target', need > 0
      ? `The target is ${f.runs + 1}. ${team} need ${need} more.`
      : `${team} have reached the target of ${f.runs + 1}.`);
  } else {
    add('target', 'There is no target yet because this is the first innings.');
  }

  const count = (list: Delivery[], runs: number) => list.filter((b) => b.runsBat === runs).length;
  add('boundaries', `${team} have hit ${plural(count(current, 4), 'four')} and ${count(current, 6)} ${count(current, 6) === 1 ? 'six' : 'sixes'} in this innings.`);
  add('extras', `${team} have received ${plural(current.reduce((t, b) => t + b.extras, 0), 'extra')} in this innings.`);
  add('this over', `Over ${latest.over} has brought ${plural(sum(current.filter((b) => b.over === latest.over)), 'run')} so far.`);
  if (latest.over > 1) {
    add('last over', `Over ${latest.over - 1} brought ${plural(sum(current.filter((b) => b.over === latest.over - 1)), 'run')}.`);
  }
  const out = balls.filter((b) => b.wicket).at(-1);
  add('last wicket', out ? `The last wicket was ${out.striker}, bowled by ${out.bowler}.` : 'No wicket has fallen yet.');

  // Batters
  const scorers = BATTING.flat().map((name) => {
    const faced = balls.filter((b) => b.striker === name);
    const runs = faced.reduce((t, b) => t + b.runsBat, 0);
    const legal = faced.filter((b) => b.extraType !== 'wide').length;
    add(name, faced.length
      ? `${name} has ${plural(runs, 'run')} off ${plural(legal, 'ball')}, with ${plural(count(faced, 4), 'four')} and ${count(faced, 6)} ${count(faced, 6) === 1 ? 'six' : 'sixes'}.`
      : `${name} has not faced a ball in this match.`);
    return { name, runs, batted: faced.length > 0 };
  }).filter((s) => s.batted);
  const best = Math.max(...scorers.map((s) => s.runs));
  add('top scorer', `The top scorer is ${scorers.filter((s) => s.runs === best).map((s) => s.name).join(' and ')} with ${plural(best, 'run')}.`);

  // Bowlers
  const bowlers = [...new Set(balls.map((b) => b.bowler))].map((name) => {
    const bowled = balls.filter((b) => b.bowler === name);
    const wickets = bowled.filter((b) => b.wicket).length;
    add(name, `${name} has ${plural(wickets, 'wicket')} for ${plural(sum(bowled), 'run')} in ${overs(bowled.filter((b) => !b.extraType).length)} overs.`);
    return { name, wickets };
  });
  const most = Math.max(...bowlers.map((b) => b.wickets));
  add('top bowler', most
    ? `The most wickets belong to ${bowlers.filter((b) => b.wickets === most).map((b) => b.name).join(' and ')}, with ${most}.`
    : 'No bowler has taken a wicket yet.');

  // Teams and who is on the field. Added last, so earlier fact numbers stay the same.
  const bowling = teams[latest.innings === 1 ? 1 : 0];
  add('teams', `${teams[0]} are playing ${teams[1]}.`);
  const atCrease = [now.striker, now.nonStriker]
    .map((position) => BATTING[latest.innings - 1][position])
    .filter((name) => name && now.wickets < 10);
  add('batting', `${team} are batting in innings ${latest.innings}.` +
    (atCrease.length ? ` At the crease: ${atCrease.join(' and ')}.` : ''));
  add('bowling', `${bowling} are bowling. ${latest.bowler} bowled the latest ball.`);

  // Runs conceded per six legal balls. Needs a full over, so one ball cannot win.
  const rates = [...new Set(balls.map((b) => b.bowler))].flatMap((name) => {
    const bowled = balls.filter((b) => b.bowler === name);
    const legal = bowled.filter((b) => !b.extraType).length;
    return legal >= 6 ? [{ name, rate: (sum(bowled) * 6) / legal }] : [];
  });
  const lowest = Math.min(...rates.map((r) => r.rate));
  add('economy', rates.length
    ? `The most economical bowling is by ${rates.filter((r) => r.rate === lowest).map((r) => r.name).join(' and ')}, at ${lowest.toFixed(2)} runs per over.`
    : 'No bowler has completed an over yet.');

  return facts;
}
