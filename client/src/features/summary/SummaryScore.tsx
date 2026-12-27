type Props = { team: string; score: string; result: string };

export default function SummaryScore({ team, score, result }: Props) {
  return (
    <div className="summary-score">
      <p><strong>{team}</strong> {score}</p>
      <p className="muted">{result}</p>
    </div>
  );
}
