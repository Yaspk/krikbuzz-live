import { useEffect, useState } from 'react';
import { pushRegistration, syncSubscription, turnOff, turnOn } from './push';

type State = 'checking' | 'unsupported' | 'off' | 'on';

export function useWicketAlerts() {
  const [state, setState] = useState<State>('checking');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    void (async () => {
      const registration = await pushRegistration();
      if (!registration) return setState('unsupported');
      const sub = await registration.pushManager.getSubscription();
      if (sub) await syncSubscription(sub); // the server may have forgotten this device
      setState(sub ? 'on' : 'off');
    })().catch(() => setState('off'));
  }, []);

  async function toggle() {
    const registration = await pushRegistration();
    if (!registration) return;
    setBusy(true);
    setError('');
    try {
      await (state === 'on' ? turnOff(registration) : turnOn(registration));
      setState(state === 'on' ? 'off' : 'on');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not change alerts');
    } finally {
      setBusy(false);
    }
  }

  return { state, busy, error, toggle };
}
