import type { Exchange } from './useAsk';

export default function AnswerList({ history }: { history: Exchange[] }) {
  return (
    <div className="answers" role="log" aria-label="Answers">
      {history.map((item, i) => (
        <div key={i}>
          <p className="question">{item.question}</p>
          <p className="answer">{item.answer}</p>
        </div>
      ))}
    </div>
  );
}
