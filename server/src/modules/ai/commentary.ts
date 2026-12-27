import type { Ball, Delivery } from '../../../../shared/scorecard.js';
import type { Db } from '../../db/pool.js';
import type { Llm } from './llm.js';

// Simple lines used until the AI has written its own, or if it is unavailable.
const FALLBACK = {
  dot: '{bowler} keeps {batter} quiet.',
  one: '{batter} takes a single off {bowler}.',
  two: '{batter} comes back for a second off {bowler}.',
  three: '{batter} runs hard for three off {bowler}.',
  four: '{batter} finds the boundary off {bowler}.',
  six: '{batter} launches {bowler} over the rope.',
  wicket: '{bowler} gets the wicket of {batter}.',
  wide: '{bowler} strays wide of {batter}.',
  noball: '{bowler} oversteps while bowling to {batter}.',
};
type Outcome = keyof typeof FALLBACK;

export function outcomeOf(b: Delivery): Outcome {
  if (b.wicket) return 'wicket';
  if (b.extraType) return b.extraType;
  return (['dot', 'one', 'two', 'three', 'four', 'dot', 'six'] as const)[b.runsBat] ?? 'dot';
}

const MEANING: Record<Outcome, string> = {
  dot: 'no run scored', one: 'a single run', two: 'two runs', three: 'three runs',
  four: 'a boundary four', six: 'a six', wicket: 'the batter is out', wide: 'a wide ball',
  noball: 'a no-ball',
};

// Words that claim history or counts the model cannot know from one ball.
const CLAIMS = /\d|\b(first|second|third|another|again|fifty|century|hat-?trick|over after over|so far|today)\b/i;

export function isSafeLine(line: string) {
  const rest = line.replaceAll('{batter}', '').replaceAll('{bowler}', '');
  return line.length <= 140 && line.includes('{batter}') && !/[{}]/.test(rest) && !CLAIMS.test(rest);
}

export function createCommentator(db: Db, llm: Llm, broadcast: (matchId: string, message: object) => void) {
  const bank = new Map<Outcome, string[]>(); // AI-written lines for each outcome
  let writing = false;
  let retryAt = 0;

  // Asks the AI for lines once per outcome, then keeps them in the database.
  async function fill(outcome: Outcome) {
    if (writing || Date.now() < retryAt) return;
    writing = true;
    try {
      const saved = await db.query('SELECT lines FROM commentary_lines WHERE outcome = $1', [outcome]);
      let lines: string[] = saved.rows[0] ? JSON.parse(saved.rows[0].lines) : [];
      if (!lines.length) {
        const reply = await llm(
          `You write cricket commentary. Write 10 different one-line comments, one per line, no numbering.
Refer to the players only as {batter} and {bowler}, and use {batter} in every line.
No numbers, no statistics, no other names, nothing about earlier balls.`,
          `What happened on the ball: ${MEANING[outcome]}.`,
        );
        lines = (reply ?? '').split('\n').map((line) => line.trim()).filter(isSafeLine);
        if (lines.length) {
          await db.query(
            'INSERT INTO commentary_lines (outcome, lines) VALUES ($1, $2) ON CONFLICT (outcome) DO NOTHING',
            [outcome, JSON.stringify(lines)],
          );
        }
      }
      if (lines.length) bank.set(outcome, lines);
      else retryAt = Date.now() + 60_000; // the model is busy, so wait a minute
    } finally {
      writing = false;
    }
  }

  function lineFor(ball: Ball) {
    const outcome = outcomeOf(ball);
    const lines = bank.get(outcome);
    // Not awaited: this ball gets the simple line, later ones get AI lines.
    if (!lines) void fill(outcome).catch((err) => console.error('commentary', err.message));
    const template = lines ? lines[ball.seq % lines.length] : FALLBACK[outcome];
    return template.replaceAll('{batter}', ball.striker).replaceAll('{bowler}', ball.bowler);
  }

  async function add(matchId: string, ball: Ball) {
    const commentary = lineFor(ball);
    await db.query('UPDATE balls SET commentary = $1 WHERE match_id = $2 AND seq = $3', [
      commentary, matchId, ball.seq,
    ]);
    broadcast(matchId, { type: 'commentary', seq: ball.seq, commentary });
  }

  return { add };
}
