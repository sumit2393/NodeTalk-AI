import type { Datasource } from '../../api';

interface WorkspaceHeaderProps {
  datasource?: Datasource;
  onNewChat: () => void;
}

export function WorkspaceHeader({ datasource, onNewChat }: WorkspaceHeaderProps) {
  return (
    <header className="topbar">
      <div>
        <div className="breadcrumb">WORKSPACE <span>/</span> DATA CHAT</div>
        <h2>{datasource?.name || 'Your data assistant'}</h2>
      </div>
      <div className="topbar-right">
        <span className="local-model-badge"><span /> Local Ollama</span>
        <button className="top-new-chat" onClick={onNewChat} type="button">
          <span aria-hidden="true">+</span> New chat
        </button>
      </div>
    </header>
  );
}
