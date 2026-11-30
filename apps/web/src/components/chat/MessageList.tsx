import { useEffect, useRef } from 'react';
import type { ChatMessage, Datasource } from '../../api';

interface MessageListProps {
  messages: ChatMessage[];
  datasource?: Datasource;
  loadingMessages: boolean;
  sending: boolean;
  onSuggestion: (suggestion: string) => void;
}

export function MessageList({
  messages,
  datasource,
  loadingMessages,
  sending,
  onSuggestion,
}: MessageListProps) {
  const messageEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Keep the latest response visible as messages arrive or the assistant starts replying.
    messageEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, sending]);

  return (
    <div aria-live="polite" className="message-list">
      {loadingMessages && <div className="loading-history">Loading conversation…</div>}
      {!loadingMessages && messages.length === 0 && (
        <div className="empty-chat">
          <div className="sparkle-mark">✳</div>
          <h3>{datasource ? 'What would you like to know?' : 'Start with a CSV'}</h3>
          <p>
            {datasource
              ? 'Choose a suggestion or ask your own question about this dataset.'
              : 'Upload a CSV from the sidebar. NodeTalk will index it locally for chat.'}
          </p>
          {datasource?.status === 'ready' && (
            <div className="suggestion-grid">
              {[
                'Which product had the highest revenue?',
                'Summarize the data by region.',
                'What stands out in these records?',
              ].map((suggestion) => (
                <button key={suggestion} onClick={() => onSuggestion(suggestion)} type="button">
                  <span aria-hidden="true">↗</span>
                  {suggestion}
                </button>
              ))}
            </div>
          )}
          {datasource && datasource.status !== 'ready' && (
            <p className="indexing-hint">This CSV needs indexing before you can chat.</p>
          )}
        </div>
      )}
      {messages.map((message) => (
        <article
          className={`message-row ${message.role === 'user' ? 'from-user' : 'from-assistant'}`}
          key={message.id}
        >
          {message.role !== 'user' && <div className="message-avatar">N</div>}
          <div className="message-content">
            <div className="message-author">
              {message.role === 'user' ? 'You' : 'NodeTalk'}
              <time>
                {message.created_at
                  ? new Date(message.created_at).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })
                  : ''}
              </time>
            </div>
            <p>{message.content}</p>
          </div>
        </article>
      ))}
      {sending && (
        <div className="message-row from-assistant">
          <div className="message-avatar">N</div>
          <div className="message-content">
            <div className="message-author">
              NodeTalk <span className="thinking-label">thinking locally</span>
            </div>
            <div className="thinking-dots"><i /><i /><i /></div>
          </div>
        </div>
      )}
      <div ref={messageEndRef} />
    </div>
  );
}
