import { useState, type FormEvent } from 'react';
import Card from '../../components/ui/Card';
import EmptyState from '../../components/ui/EmptyState';
import AnswerList from './AnswerList';
import { useAsk } from './useAsk';
import { speak, useVoice } from './useVoice';
import VoiceButton from './VoiceButton';

const EXAMPLES = ['Who is the top scorer?', 'What is the run rate?', 'Who has most wickets?'];

export default function AskScreen({ loggedIn }: { loggedIn: boolean }) {
  const { history, error, busy, ask } = useAsk();
  const [question, setQuestion] = useState('');

  const voice = useVoice(async (spoken) => {
    setQuestion(spoken);
    const answer = await ask(spoken);
    if (answer) {
      setQuestion('');
      speak(answer);
    }
  });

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
            {(error || voice.error) && <p className="notice" role="alert">{error || voice.error}</p>}
            <div className={voice.supported ? 'composer with-mic' : 'composer'}>
              <input
                aria-label="Your question"
                placeholder="Ask a question…"
                maxLength={200}
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
              />
              {voice.supported && (
                <VoiceButton listening={voice.listening} disabled={busy} onClick={voice.toggle} />
              )}
              <button disabled={busy || !question.trim()}>{busy ? 'Asking…' : 'Ask'}</button>
            </div>
          </form>
        </>
      )}
    </Card>
  );
}
