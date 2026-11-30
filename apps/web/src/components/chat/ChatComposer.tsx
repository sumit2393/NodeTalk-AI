import type { FormEvent, KeyboardEvent } from 'react';
import type { Datasource } from '../../api';

interface ChatComposerProps {
  datasource?: Datasource;
  input: string;
  sending: boolean;
  onInputChange: (input: string) => void;
  onSend: (query: string) => void;
}

export function ChatComposer({
  datasource,
  input,
  sending,
  onInputChange,
  onSend,
}: ChatComposerProps) {
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const query = input.trim();
    if (query) onSend(query);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    // Enter submits; Shift+Enter remains available for a multiline question.
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      event.currentTarget.form?.requestSubmit();
    }
  }

  return (
    <form className="composer" onSubmit={handleSubmit}>
      <textarea
        aria-label="Ask a question about your data"
        disabled={!datasource || datasource.status !== 'ready' || sending}
        onChange={(event) => onInputChange(event.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={
          datasource?.status === 'ready'
            ? 'Ask a question about your data…'
            : 'Upload and index a CSV to start asking questions'
        }
        rows={1}
        value={input}
      />
      <div className="composer-footer">
        <span>Local model · Shift + Enter for a new line</span>
        <button
          disabled={!input.trim() || sending || !datasource || datasource.status !== 'ready'}
          type="submit"
        >
          {sending ? 'Thinking…' : 'Ask'}
          <span aria-hidden="true">↑</span>
        </button>
      </div>
    </form>
  );
}
