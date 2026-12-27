export default function HighlightList({ highlights }: { highlights: string[] }) {
  return (
    <ol className="highlights">
      {highlights.map((text) => (
        <li key={text}>{text}</li>
      ))}
    </ol>
  );
}
