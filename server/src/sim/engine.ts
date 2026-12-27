import { summarise, type Delivery } from '../domain/scorecard.js';

const BATTING = [
  ['R Sharma', 'I Kishan', 'S Yadav', 'T Varma', 'H Pandya', 'T David', 'N Wadhera', 'P Chawla', 'J Bumrah', 'T Boult', 'A Madhwal'],
  ['R Gaikwad', 'D Conway', 'A Rahane', 'S Dube', 'R Jadeja', 'M Ali', 'MS Dhoni', 'D Chahar', 'T Deshpande', 'M Theekshana', 'M Pathirana'],
];
// Index 0 is who bowls in innings 1, so it holds the second team's bowlers.
const BOWLING = [
  ['D Chahar', 'T Deshpande', 'M Theekshana', 'M Pathirana', 'R Jadeja'],
  ['J Bumrah', 'T Boult', 'P Chawla', 'A Madhwal', 'H Pandya'],
];

const OVERS = 20;

// Each outcome has a weight out of 100.
const OUTCOMES: [weight: number, runsBat: number, extraType: Delivery['extraType'], wicket: boolean][] = [
  [30, 0, null, false],
  [31, 1, null, false],
  [8, 2, null, false],
  [1, 3, null, false],
  [13, 4, null, false],
  [7, 6, null, false],
  [5, 0, null, true],
  [3, 0, 'wide', false],
  [2, 0, 'noball', false],
];

function pickOutcome(random: () => number) {
  let roll = random() * 100;
  return OUTCOMES.find(([weight]) => (roll -= weight) < 0) ?? OUTCOMES[0];
}

function isInningsOver(balls: Delivery[], innings: number, target: number) {
  const s = summarise(balls);
  return s.wickets === 10 || s.legalBalls === OVERS * 6 || (innings === 2 && s.runs >= target);
}

// Works out the next delivery from the deliveries already bowled in this match loop.
export function nextDelivery(loopBalls: Delivery[], random: () => number = Math.random) {
  let innings = loopBalls.at(-1)?.innings ?? 1;
  let newLoop = false;
  const firstInnings = loopBalls.filter((b) => b.innings === 1);
  const target = summarise(firstInnings).runs + 1;
  let current = loopBalls.filter((b) => b.innings === innings);

  if (isInningsOver(current, innings, target)) {
    newLoop = innings === 2;
    innings = innings === 1 ? 2 : 1;
    current = [];
  }

  const s = summarise(current);
  const over = Math.floor(s.legalBalls / 6) + 1;
  const [, runsBat, extraType, wicket] = pickOutcome(random);

  const delivery: Delivery = {
    innings,
    over,
    ball: (s.legalBalls % 6) + 1,
    striker: BATTING[innings - 1][s.striker],
    bowler: BOWLING[innings - 1][(over - 1) % 5],
    runsBat,
    extras: extraType ? 1 : 0,
    extraType,
    wicket,
  };
  return { delivery, newLoop };
}
