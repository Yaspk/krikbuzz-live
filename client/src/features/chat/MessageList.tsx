import { useEffect, useRef } from 'react';
import type { ChatMessage } from '../../../../shared/chat';

export default function MessageList({ messages, myId }: { messages: ChatMessage[]; myId?: number }) {
  const list = useRef<HTMLUListElement>(null);

  // Keep the newest message in view.
  useEffect(() => {
    if (list.current) list.current.scrollTop = list.current.scrollHeight;
  }, [messages]);

  return (
    // role="log" makes screen readers announce new messages politely.
    <ul className="messages" ref={list} role="log" aria-label="Chat messages" tabIndex={0}>
      {messages.map((m) => (
        <li key={m.id} className={m.userId === myId ? 'message mine' : 'message'}>
          <span className="avatar" aria-hidden="true">{m.name[0].toUpperCase()}</span>
          <div>
            <p className="meta">{m.userId === myId ? 'You' : m.name}</p>
            <p>{m.text}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
