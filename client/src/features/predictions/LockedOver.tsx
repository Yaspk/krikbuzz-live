import type { Bucket } from '../../../../shared/prediction';

type Props = { over: number; pick?: Bucket; loggedIn: boolean };

export default function LockedOver({ over, pick, loggedIn }: Props) {
  return (
    <div className="locked">
      <span aria-hidden="true">🔒</span>
      <div>
        <p><strong>Over {over} is locked</strong></p>
        <p className="meta">In progress now</p>
      </div>
      {loggedIn && (
        <p className="locked-pick">
          <span className="meta">Your pick</span>
          <strong>{pick ?? 'None'}</strong>
        </p>
      )}
    </div>
  );
}
