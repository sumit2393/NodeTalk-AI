import { useEffect, useState } from 'react';
import type { AuthSession } from '../../api';
import { ChatPanel } from '../chat/ChatPanel';
import { Sidebar } from './Sidebar';
import { WorkspaceHeader } from './WorkspaceHeader';
import { useWorkspaceStore } from '../../store/useWorkspaceStore';

interface WorkspacePageProps {
  session: AuthSession;
}

export function WorkspacePage({ session }: WorkspacePageProps) {
  // Draft text is view-only state, so it stays local rather than in the global store.
  const [input, setInput] = useState('');
  const datasources = useWorkspaceStore((state) => state.datasources);
  const conversations = useWorkspaceStore((state) => state.conversations);
  const selectedDatasourceId = useWorkspaceStore((state) => state.selectedDatasourceId);
  const activeConversationId = useWorkspaceStore((state) => state.activeConversationId);
  const messages = useWorkspaceStore((state) => state.messages);
  const lastContextCount = useWorkspaceStore((state) => state.lastContextCount);
  const loadingWorkspace = useWorkspaceStore((state) => state.loadingWorkspace);
  const loadingMessages = useWorkspaceStore((state) => state.loadingMessages);
  const uploading = useWorkspaceStore((state) => state.uploading);
  const sending = useWorkspaceStore((state) => state.sending);
  const error = useWorkspaceStore((state) => state.error);
  const notice = useWorkspaceStore((state) => state.notice);
  const refreshWorkspace = useWorkspaceStore((state) => state.refreshWorkspace);
  const uploadDatasource = useWorkspaceStore((state) => state.uploadDatasource);
  const selectDatasource = useWorkspaceStore((state) => state.selectDatasource);
  const openConversation = useWorkspaceStore((state) => state.openConversation);
  const createConversation = useWorkspaceStore((state) => state.createConversation);
  const sendMessage = useWorkspaceStore((state) => state.sendMessage);
  const logout = useWorkspaceStore((state) => state.logout);
  const clearError = useWorkspaceStore((state) => state.clearError);
  const clearNotice = useWorkspaceStore((state) => state.clearNotice);

  const selectedDatasource = datasources.find((item) => item.id === selectedDatasourceId);

  useEffect(() => {
    // Fetch datasource and conversation lists after a session becomes available.
    void refreshWorkspace();
  }, [session.accessToken, refreshWorkspace]);

  function handleInputChange(value: string) {
    setInput(value);
    if (error) clearError();
  }

  async function handleSend(query: string) {
    setInput('');
    // Restore the draft if validation or the backend request rejects the message.
    const sent = await sendMessage(query);
    if (!sent) setInput(query);
  }

  return (
    <div className="app-shell">
      <Sidebar
        activeConversationId={activeConversationId}
        conversations={conversations}
        datasources={datasources}
        loadingWorkspace={loadingWorkspace}
        onLogout={() => void logout()}
        onNewChat={() => void createConversation()}
        onOpenConversation={(conversation) => void openConversation(conversation)}
        onSelectDatasource={selectDatasource}
        onUpload={(file) => void uploadDatasource(file)}
        selectedDatasourceId={selectedDatasourceId}
        session={session}
        uploading={uploading}
      />

      <main className="main-panel">
        <WorkspaceHeader datasource={selectedDatasource} onNewChat={() => void createConversation()} />

        <div className="workspace-content">
          <div className="welcome-block">
            <div className="eyebrow"><span className="eyebrow-line" /> PRIVATE CSV ANALYSIS</div>
            <h1>Answers from <em>your data.</em></h1>
            <p>Ask in plain language. NodeTalk retrieves the relevant rows and keeps the conversation grounded.</p>
            <div className="workspace-tools">
              <label className="datasource-select">
                <span>DATA SOURCE</span>
                <select
                  aria-label="Select data source"
                  disabled={datasources.length === 0}
                  onChange={(event) => selectDatasource(event.target.value)}
                  value={selectedDatasourceId}
                >
                  {datasources.length === 0 && <option value="">No CSV uploaded</option>}
                  {datasources.map((datasource) => (
                    <option key={datasource.id} value={datasource.id}>
                      {datasource.name}
                      {datasource.status === 'ready' ? ` · ${datasource.row_count} rows` : ''}
                    </option>
                  ))}
                </select>
              </label>
              <span className="privacy-note"><span aria-hidden="true">●</span> Files and models stay local</span>
            </div>
          </div>

          {(error || notice) && (
            <div className={`feedback-banner ${error ? 'is-error' : 'is-notice'}`} role="status">
              <span>{error || notice}</span>
              {error ? (
                <button aria-label="Dismiss error" onClick={clearError} type="button">×</button>
              ) : (
                <button aria-label="Dismiss notice" onClick={clearNotice} type="button">×</button>
              )}
            </div>
          )}

          <ChatPanel
            datasource={selectedDatasource}
            input={input}
            lastContextCount={lastContextCount}
            loadingMessages={loadingMessages}
            messages={messages}
            onInputChange={handleInputChange}
            onSend={(query) => void handleSend(query)}
            sending={sending}
          />

          <footer className="workspace-footer">
            <span>NodeTalk can make mistakes. Check important numbers against your source data.</span>
            <span>Local workspace</span>
          </footer>
        </div>
      </main>
    </div>
  );
}
