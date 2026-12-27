import { useState, type FormEvent } from 'react';
import Card from '../../components/ui/Card';
import EmptyState from '../../components/ui/EmptyState';
import AnswerList from './AnswerList';
import { useAsk } from './useAsk';

const EXAMPLES = ['Who is the top scorer?', 'What is the run rate?', 'Who has most wickets?'];

export default function AskScreen({ loggedIn }: { loggedIn: boolean }) {
  const { history, error, busy, ask } = useAsk();
  const [question, setQuestion] = useState('');

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (question.trim() && (await ask(question.trim()))) setQuestion('');
  }

  return (
    <Card title="Ask the match" aside="From match data only">
      {history.length === 0 ? (
        <EmptyState message="Ask about the score, batters or bowlers in this match." />
      ) : (
        <AnswerList history={history} />
      )}

      {!loggedIn ? (
        <a className="button" href="#profile">Log in to ask</a>
      ) : (
        <>
          <div className="suggestions">
            {EXAMPLES.map((example) => (
              <button key={example} type="button" disabled={busy} onClick={() => void ask(example)}>
                {example}
              </button>
            ))}
          </div>
          <form onSubmit={submit}>
            {error && <p className="notice" role="alert">{error}</p>}
            <div className="composer">
              <input
                aria-label="Your question"
                placeholder="Ask a question…"
                maxLength={200}
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
              />
              <button disabled={busy || !question.trim()}>{busy ? 'Asking…' : 'Ask'}</button>
            </div>
          </form>
        </>
      )}
    </Card>
  );
}
