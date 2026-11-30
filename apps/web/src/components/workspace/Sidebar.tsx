import { useRef } from 'react';
import type { ChangeEvent } from 'react';
import type { AuthSession, Conversation, Datasource } from '../../api';
import { Brand } from '../Brand';

interface SidebarProps {
  session: AuthSession;
  datasources: Datasource[];
  conversations: Conversation[];
  selectedDatasourceId: string;
  activeConversationId: string;
  loadingWorkspace: boolean;
  uploading: boolean;
  onUpload: (file: File) => void;
  onNewChat: () => void;
  onSelectDatasource: (datasourceId: string) => void;
  onOpenConversation: (conversation: Conversation) => void;
  onLogout: () => void;
}

export function Sidebar({
  session,
  datasources,
  conversations,
  selectedDatasourceId,
  activeConversationId,
  loadingWorkspace,
  uploading,
  onUpload,
  onNewChat,
  onSelectDatasource,
  onOpenConversation,
  onLogout,
}: SidebarProps) {
  // The DOM file picker belongs to this component; only the selected File is passed up.
  const fileInputRef = useRef<HTMLInputElement>(null);

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    if (file) onUpload(file);
  }

  return (
    <aside className="sidebar">
      <Brand />
      <button className="new-chat-button" onClick={onNewChat} type="button">
        <span aria-hidden="true">+</span>
        New chat
        <kbd>⌘ K</kbd>
      </button>

      <section className="sidebar-section">
        <div className="section-heading">
          <span>YOUR DATA</span>
          <button
            aria-label="Upload CSV"
            className="icon-button"
            disabled={uploading}
            onClick={() => fileInputRef.current?.click()}
            type="button"
          >
            +
          </button>
        </div>
        <input
          ref={fileInputRef}
          accept=".csv,text/csv"
          className="visually-hidden"
          onChange={handleFileChange}
          type="file"
        />
        {datasources.length === 0 && !loadingWorkspace && (
          <p className="sidebar-empty">Upload a CSV to get started.</p>
        )}
        {datasources.map((datasource) => (
          <button
            className={`source-item ${selectedDatasourceId === datasource.id ? 'is-selected' : ''}`}
            key={datasource.id}
            onClick={() => onSelectDatasource(datasource.id)}
            type="button"
          >
            <span className="file-badge">CSV</span>
            <span className="source-copy">
              <strong>{datasource.name}</strong>
              <small>
                {datasource.status === 'ready'
                  ? `${datasource.row_count} rows · Indexed`
                  : datasource.status}
              </small>
            </span>
            <span className={`status-dot ${datasource.status === 'ready' ? 'is-ready' : ''}`} />
          </button>
        ))}
        <button
          className="upload-link"
          disabled={uploading}
          onClick={() => fileInputRef.current?.click()}
          type="button"
        >
          {uploading ? <span className="spinner" /> : <span aria-hidden="true">↑</span>}
          {uploading ? 'Uploading and indexing…' : 'Upload a CSV'}
        </button>
      </section>

      <section className="sidebar-section conversation-section">
        <div className="section-heading">
          <span>RECENT CHATS</span>
          <span className="count-badge">{conversations.length}</span>
        </div>
        {conversations.length === 0 && (
          <p className="sidebar-empty">Your conversations will appear here.</p>
        )}
        {conversations.map((conversation) => (
          <button
            className={`conversation-item ${activeConversationId === conversation.id ? 'is-active' : ''}`}
            key={conversation.id}
            onClick={() => onOpenConversation(conversation)}
            type="button"
          >
            <span className="chat-glyph" aria-hidden="true">◌</span>
            <span>{conversation.title || 'New conversation'}</span>
          </button>
        ))}
      </section>

      <div className="sidebar-footer">
        <div className="avatar">{session.user.full_name.slice(0, 1).toUpperCase()}</div>
        <div className="account-copy">
          <strong>{session.user.full_name}</strong>
          <span>{session.org.name}</span>
        </div>
        <button className="logout-button" onClick={onLogout} type="button">
          Log out
        </button>
      </div>
    </aside>
  );
}
