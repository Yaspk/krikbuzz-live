import { useId, type ReactNode } from 'react';

type Props = { title: string; aside?: ReactNode; children: ReactNode };

// Every block on screen uses this, so spacing and headings always match.
export default function Card({ title, aside, children }: Props) {
  const id = useId();
  return (
    <section className="card" aria-labelledby={id}>
      <div className="card-head">
        <h2 id={id}>{title}</h2>
        {aside && <span className="card-aside">{aside}</span>}
      </div>
      {children}
    </section>
  );
}
