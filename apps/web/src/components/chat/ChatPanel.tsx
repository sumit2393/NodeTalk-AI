import type { ChatMessage, Datasource } from '../../api';
import { ChatComposer } from './ChatComposer';
import { MessageList } from './MessageList';

interface ChatPanelProps {
  datasource?: Datasource;
  messages: ChatMessage[];
  loadingMessages: boolean;
  sending: boolean;
  lastContextCount: number | null;
  input: string;
  onInputChange: (input: string) => void;
  onSend: (query: string) => void;
}

export function ChatPanel({
  datasource,
  messages,
  loadingMessages,
  sending,
  lastContextCount,
  input,
  onInputChange,
  onSend,
}: ChatPanelProps) {
  // Compose chat metadata, history, and the input area; data and actions come from the workspace.
  return (
    <section aria-label="Chat" className="chat-card">
      <div className="chat-card-header">
        <div className="assistant-avatar">N</div>
        <div className="assistant-heading">
          <strong>NodeTalk assistant</strong>
          <span>Grounded in your indexed rows</span>
        </div>
        <div className="chat-meta">
          {lastContextCount !== null && <span>{lastContextCount} rows retrieved</span>}
          <span className="online-indicator"><i /> Ready</span>
        </div>
      </div>

      <MessageList
        datasource={datasource}
        loadingMessages={loadingMessages}
        messages={messages}
        onSuggestion={onInputChange}
        sending={sending}
      />
      <ChatComposer
        datasource={datasource}
        input={input}
        onInputChange={onInputChange}
        onSend={onSend}
        sending={sending}
      />
    </section>
  );
}
