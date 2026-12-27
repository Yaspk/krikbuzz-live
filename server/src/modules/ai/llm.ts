// The only place that talks to the language model.
// It returns null on any problem, so every caller must have a fallback.
export type Llm = (system: string, user: string) => Promise<string | null>;

export const noLlm: Llm = async () => null;

export function createLlm(
  apiKey: string | undefined,
  model: string,
  timeoutMs = 3000,
  maxTokens = 500,
): Llm {
  if (!apiKey) return noLlm;

  return async (system, user) => {
    try {
      const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model,
          temperature: 0,
          reasoning_effort: 'low',
          max_completion_tokens: maxTokens,
          messages: [
            { role: 'system', content: system },
            { role: 'user', content: user },
          ],
        }),
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (!res.ok) {
        console.error('llm status', res.status);
        return null;
      }
      const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
      return data.choices?.[0]?.message?.content?.trim() || null;
    } catch (err) {
      console.error('llm', (err as Error).name);
      return null;
    }
  };
}
