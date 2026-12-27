import { useState, type FormEvent } from 'react';
import { api, tokenStore } from '../../lib/api';

export default function ChatInput() {
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function send(event: FormEvent) {
    event.preventDefault();
    if (!text.trim()) return;
    setBusy(true);
    setError('');
    try {
      await api('/api/matches/demo/chat', { text }, tokenStore.get() ?? undefined);
      setText(''); // the message itself arrives over the WebSocket
    } catch (err) {
      // Keep the text so the fan can edit it.
      setError(err instanceof Error ? err.message : 'Could not send');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={send}>
      {error && <p className="notice" role="alert">{error}</p>}
      <div className="composer">
        <input
          aria-label="Message"
          placeholder="Type a message…"
          maxLength={300}
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <button disabled={busy || !text.trim()}>{busy ? 'Sending…' : 'Send'}</button>
      </div>
      <p className="meta">Up to 5 messages every 10 seconds. Abusive messages are blocked.</p>
    </form>
  );
}
