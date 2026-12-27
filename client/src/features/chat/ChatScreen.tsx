import type { ChatMessage } from '../../../../shared/chat';
import Card from '../../components/ui/Card';
import EmptyState from '../../components/ui/EmptyState';
import ChatInput from './ChatInput';
import MessageList from './MessageList';

type Props = { messages: ChatMessage[] | null; error: boolean; userId?: number };

export default function ChatScreen({ messages, error, userId }: Props) {
  return (
    <Card title="Fan chat" aside="Live">
      {!messages ? (
        <EmptyState message={error ? 'Could not load the chat. It retries when you reconnect.' : 'Loading chat…'} />
      ) : messages.length === 0 ? (
        <EmptyState message="No messages yet. Start the conversation." />
      ) : (
        <MessageList messages={messages} myId={userId} />
      )}
      {userId === undefined ? (
        <a className="button" href="#profile">Log in to chat</a>
      ) : (
        <ChatInput />
      )}
    </Card>
  );
}
