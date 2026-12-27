import type { Llm } from '../ai/llm.js';

const SHOWN = 3;

const RULES = `You choose the highlights of a cricket innings from numbered facts.
Reply with the numbers of the ${SHOWN} facts that mattered most, most important first, separated by commas.
Prefer three facts about different things. Reply with numbers only.`;

// The model only chooses. The words and numbers in each highlight are always ours.
export async function pickHighlights(lines: string[], llm: Llm) {
  if (lines.length <= SHOWN) return lines;

  const list = lines.map((line, i) => `${i + 1}. ${line}`).join('\n');
  const reply = await llm(RULES, list);
  // Anything other than a plain list of numbers is ignored.
  const numbers = reply && /^[\d\s,]+\.?$/.test(reply) ? reply.match(/\d+/g)!.map(Number) : [];
  const chosen = [...new Set(numbers)].map((n) => lines[n - 1]).filter(Boolean);
  // Too few usable numbers: top up from the start of the list.
  return [...new Set([...chosen, ...lines])].slice(0, SHOWN);
}
