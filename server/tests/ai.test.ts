import request from 'supertest';
import { expect, it } from 'vitest';
import { createCommentator, isSafeLine } from '../src/modules/ai/commentary.js';
import { noLlm, type Llm } from '../src/modules/ai/llm.js';
import { answerQuestion, REFUSAL } from '../src/modules/ask/answer.js';
import { matchFacts } from '../src/modules/ask/facts.js';
import type { Delivery } from '../../shared/scorecard.js';
import { testApp } from './helpers.js';

const ball = (striker: string, runsBat: number): Delivery => ({
  innings: 1, over: 1, ball: 1, striker, bowler: 'D Chahar',
  runsBat, extras: 0, extraType: null, wicket: false,
});
const facts = matchFacts([ball('R Sharma', 4), ball('R Sharma', 6), ball('I Kishan', 1)], ['A', 'B']);
const ask = (question: string, llm: Llm = noLlm) => answerQuestion(question, facts, llm);

it('answers from the stored balls', async () => {
  expect(await ask('Who is the top scorer?')).toBe('The top scorer is R Sharma with 10 runs.');
  expect(await ask('How many runs has Kishan made?')).toContain('I Kishan has 1 run off 1 ball');
});

it('refuses what the data cannot answer', async () => {
  for (const q of ['Who will win?', 'What is the weather?', 'How many runs did Kohli score?']) {
    expect(await ask(q)).toBe(REFUSAL);
  }
});

it('never repeats words or numbers written by the model', async () => {
  const answer = await ask('Who is the top scorer?', async () => 'R Sharma has 999 runs');
  expect(answer).not.toContain('999');
});

it('uses the facts the model picks', async () => {
  expect(await ask('rr?', async () => '2')).toBe(facts[1].text);
  expect(await ask('tell me a joke', async () => 'NONE')).toBe(REFUSAL);
});

it('rejects commentary lines with numbers or missing names', () => {
  expect(isSafeLine('{batter} drives {bowler} through cover.')).toBe(true);
  expect(isSafeLine('{batter} reaches 50.')).toBe(false);
  expect(isSafeLine('{batter} does it again.')).toBe(false);
  expect(isSafeLine('Kohli drives it.')).toBe(false);
});

it('stores commentary for a ball, even without a model', async () => {
  const { app, db, runner } = await testApp();
  const sent: object[] = [];
  const commentator = createCommentator(db, noLlm, (_id, message) => sent.push(message));
  const delivery = await runner.step();
  await commentator.add('demo', delivery);
  const res = await request(app).get('/api/matches/demo/balls');
  expect(res.body.balls[0].commentary).toContain(delivery.striker);
  expect(sent[0]).toMatchObject({ type: 'commentary', seq: 1 });
});

it('gives bowling figures when the question is about wickets', async () => {
  expect(await ask('How many wickets does Chahar have?')).toContain('D Chahar has 0 wickets');
  expect(await ask('How many runs has Chahar made?')).toContain('has not faced a ball');
});

it('answers questions about the teams', async () => {
  expect(await ask('names of teams playing')).toBe('A are playing B.');
  expect(await ask('which team is batting')).toContain('A are batting in innings 1.');
  expect(await ask("who's bowling?")).toContain('B are bowling. D Chahar');
});

it('handles economy questions and refuses career ones', async () => {
  expect(await ask('Who bowled the most economical spell?')).toBe('No bowler has completed an over yet.');
  expect(await ask("What is Sharma's career average?")).toBe(REFUSAL);
});
