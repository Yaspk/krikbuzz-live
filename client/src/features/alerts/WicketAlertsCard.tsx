import Card from '../../components/ui/Card';
import { useWicketAlerts } from './useWicketAlerts';

export default function WicketAlertsCard() {
  const { state, busy, error, toggle } = useWicketAlerts();

  return (
    <Card title="Wicket alerts" aside={state === 'on' ? 'On' : 'Off'}>
      {state === 'unsupported' ? (
        <p className="muted">
          This browser cannot receive alerts. On an iPhone, add Krikbuzz to your Home Screen first.
        </p>
      ) : (
        <>
          <p className="muted">Get a notification when a wicket falls, even with the app closed.</p>
          {error && <p className="notice" role="alert">{error}</p>}
          <button className="secondary" disabled={busy || state === 'checking'} onClick={() => void toggle()}>
            {state === 'on' ? 'Turn off alerts' : 'Turn on alerts'}
          </button>
        </>
      )}
    </Card>
  );
}
