import { useEffect, useState } from 'react';

export default function App() {
  const [status, setStatus] = useState('Connecting…');

  useEffect(() => {
    const protocol = location.protocol === 'https:' ? 'wss' : 'ws';
    const socket = new WebSocket(`${protocol}://${location.host}/ws?matchId=demo`);

    socket.onmessage = (event) => {
      const message = JSON.parse(event.data);
      if (message.type === 'hello') setStatus(`Connected to match: ${message.matchId}`);
    };
    socket.onclose = () => setStatus('Disconnected');

    // Close the socket when the component is removed.
    return () => {
      socket.onclose = null;
      socket.close();
    };
  }, []);

  return (
    <main>
      <h1>Krikbuzz Live</h1>
      <p role="status">{status}</p>
    </main>
  );
}
