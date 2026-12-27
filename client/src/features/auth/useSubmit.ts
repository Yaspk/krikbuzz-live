import { useState, type FormEvent } from 'react';

// Shared by the log in and sign up forms: busy state and error message.
export function useSubmit(action: (fields: Record<string, FormDataEntryValue>) => Promise<void>) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setError('');
    try {
      await action(fields);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Request failed');
    } finally {
      setBusy(false);
    }
  }

  return { onSubmit, error, busy };
}
