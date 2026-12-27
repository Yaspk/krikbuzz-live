import { expect, it } from 'vitest';
import { ballLabel, ballMark, matchView } from '../../client/src/features/live/matchView.js';
import type { Ball } from '../../shared/scorecard.js';

const ball = (seq: number, innings: number, runsBat: number): Ball => ({
  seq, innings, over: 1, ball: 1, striker: 'A', bowler: 'B',
  runsBat, extras: 0, extraType: null, wicket: false, commentary: null,
});

it('shows only the current match and its target', () => {
  const oldMatch = [ball(1, 1, 6), ball(2, 2, 6)];
  const view = matchView([...oldMatch, ball(3, 1, 4), ball(4, 2, 1)]);
  expect(view).toMatchObject({ score: { runs: 1 }, target: 5 });
  expect(view?.recent.map((b) => b.seq)).toEqual([4, 3]);
});

it('returns null before the first ball', () => {
  expect(matchView([])).toBeNull();
});

it('marks wides', () => {
  expect(ballMark({ ...ball(1, 1, 0), extras: 1, extraType: 'wide' })).toBe('1wd');
});

it('labels the last ball of the second over as 1.6', () => {
  expect(ballLabel({ ...ball(12, 1, 0), over: 2, ball: 6 })).toBe('1.6');
});

it('shows the score after each ball, restarting each innings', () => {
  const view = matchView([ball(1, 1, 4), { ...ball(2, 1, 0), wicket: true }, ball(3, 2, 1)]);
  expect(view?.recent.map((b) => b.scoreAfter)).toEqual(['1/0', '4/1', '4/0']);
});

it('works out batter and bowler figures', () => {
  const sharma = (seq: number, runsBat: number): Ball => ({ ...ball(seq, 1, runsBat), striker: 'R Sharma' });
  const wide: Ball = { ...sharma(2, 0), extras: 1, extraType: 'wide' };
  const view = matchView([sharma(1, 4), wide, sharma(3, 2)]);
  expect(view?.batters[0]).toEqual({ name: 'R Sharma', runs: 6, balls: 2 });
  expect(view?.batters[1]).toEqual({ name: 'I Kishan', runs: 0, balls: 0 });
  expect(view?.bowler).toEqual({ name: 'B', overs: '0.2', runs: 7, wickets: 0 });
});
