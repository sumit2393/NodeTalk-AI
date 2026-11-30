import { create } from 'zustand';
import type {
  AuthSession,
  ChatMessage,
  Conversation,
  Datasource,
} from '../api';
import { authRepository } from '../repositories/authRepository';
import { conversationRepository } from '../repositories/conversationRepository';
import { datasourceRepository } from '../repositories/datasourceRepository';
import type { AuthInput } from '../repositories/authRepository';

const SESSION_KEY = 'nodetalk-session';

// Restore the signed-in user so a page reload can return to the same workspace.
function readSavedSession(): AuthSession | null {
  const saved = sessionStorage.getItem(SESSION_KEY);
  if (!saved) return null;

  try {
    return JSON.parse(saved) as AuthSession;
  } catch {
    sessionStorage.removeItem(SESSION_KEY);
    return null;
  }
}

const initialSession = readSavedSession();

function errorMessage(cause: unknown, fallback: string): string {
  return cause instanceof Error ? cause.message : fallback;
}

interface WorkspaceState {
  // Identity and server data shared by the auth, workspace, and chat screens.
  session: AuthSession | null;
  datasources: Datasource[];
  conversations: Conversation[];
  // Current navigation and chat content.
  selectedDatasourceId: string;
  activeConversationId: string;
  messages: ChatMessage[];
  lastContextCount: number | null;
  // Async status and feedback shown by the UI.
  loadingWorkspace: boolean;
  loadingMessages: boolean;
  uploading: boolean;
  sending: boolean;
  authLoading: boolean;
  error: string;
  notice: string;
  // Actions keep API requests and their related state updates in one place.
  authenticate: (input: AuthInput, mode: 'login' | 'register') => Promise<void>;
  logout: () => Promise<void>;
  refreshWorkspace: () => Promise<boolean>;
  uploadDatasource: (file: File) => Promise<void>;
  selectDatasource: (datasourceId: string) => void;
  openConversation: (conversation: Conversation) => Promise<void>;
  createConversation: () => Promise<void>;
  sendMessage: (query: string) => Promise<boolean>;
  clearError: () => void;
  clearNotice: () => void;
}

let workspaceRequestId = 0;
let messagesRequestId = 0;

export const useWorkspaceStore = create<WorkspaceState>((set, get) => ({
  session: initialSession,
  datasources: [],
  conversations: [],
  selectedDatasourceId: '',
  activeConversationId: '',
  messages: [],
  lastContextCount: null,
  loadingWorkspace: Boolean(initialSession),
  loadingMessages: false,
  uploading: false,
  sending: false,
  authLoading: false,
  error: '',
  notice: '',

  authenticate: async (input, mode) => {
    set({ error: '', authLoading: true });
    try {
      const session = mode === 'login'
        ? await authRepository.login(input)
        : await authRepository.register({
            full_name: input.full_name || '',
            email: input.email,
            password: input.password,
            org_name: input.org_name || '',
          });

      sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
      set({ session, loadingWorkspace: true });
    } catch (cause) {
      set({ error: errorMessage(cause, 'Authentication failed') });
    } finally {
      set({ authLoading: false });
    }
  },

  logout: async () => {
    const session = get().session;
    let logoutError = '';

    if (session) {
      try {
        // Clear the local session even if the backend cannot be reached.
        await authRepository.logout(session.refreshToken);
      } catch (cause) {
        logoutError = `Signed out locally, but server logout failed: ${errorMessage(cause, 'request failed')}`;
      }
    }

    workspaceRequestId += 1;
    messagesRequestId += 1;
    sessionStorage.removeItem(SESSION_KEY);
    set({
      session: null,
      datasources: [],
      conversations: [],
      selectedDatasourceId: '',
      activeConversationId: '',
      messages: [],
      lastContextCount: null,
      loadingWorkspace: false,
      loadingMessages: false,
      uploading: false,
      sending: false,
      error: logoutError,
      notice: '',
    });
  },

  refreshWorkspace: async () => {
    const token = get().session?.accessToken;
    if (!token) return false;

    // Ignore older responses if a newer refresh or logout has already started.
    const requestId = ++workspaceRequestId;
    set({ loadingWorkspace: true });
    try {
      // Load both lists together; the workspace needs both to populate its sidebar.
      const [datasources, conversations] = await Promise.all([
        datasourceRepository.list(token),
        conversationRepository.list(token),
      ]);
      if (requestId !== workspaceRequestId) return false;

      const currentDatasourceId = get().selectedDatasourceId;
      const selectedDatasourceId = datasources.some((item) => item.id === currentDatasourceId)
        ? currentDatasourceId
        : (datasources.find((item) => item.status === 'ready') || datasources[0])?.id || '';

      set({ datasources, conversations, selectedDatasourceId });
      return true;
    } catch (cause) {
      if (requestId === workspaceRequestId) {
        set({ error: errorMessage(cause, 'Could not load workspace') });
      }
      return false;
    } finally {
      if (requestId === workspaceRequestId) set({ loadingWorkspace: false });
    }
  },

  uploadDatasource: async (file) => {
    const token = get().session?.accessToken;
    if (!token) return;

    messagesRequestId += 1;
    set({
      error: '',
      notice: '',
      activeConversationId: '',
      messages: [],
      lastContextCount: null,
      loadingMessages: false,
      uploading: true,
    });

    try {
      // Upload the CSV, create its embeddings, then reload the server-owned lists.
      const datasource = await datasourceRepository.upload(token, file);
      set({
        selectedDatasourceId: datasource.id,
        notice: `${datasource.name} uploaded. Creating local embeddings…`,
      });
      await datasourceRepository.embed(token, datasource.id);
      const refreshed = await get().refreshWorkspace();
      if (!refreshed) return;

      set({
        selectedDatasourceId: datasource.id,
        notice: `${datasource.name} is ready to chat.`,
      });
    } catch (cause) {
      set({ error: errorMessage(cause, 'CSV upload or indexing failed') });
      await get().refreshWorkspace();
    } finally {
      set({ uploading: false });
    }
  },

  selectDatasource: (selectedDatasourceId) => {
    messagesRequestId += 1;
    set({
      selectedDatasourceId,
      activeConversationId: '',
      messages: [],
      lastContextCount: null,
      loadingMessages: false,
      error: '',
      notice: '',
    });
  },

  openConversation: async (conversation) => {
    const token = get().session?.accessToken;
    if (!token) return;

    const requestId = ++messagesRequestId;
    set({
      error: '',
      notice: '',
      selectedDatasourceId: conversation.datasource_id,
      activeConversationId: conversation.id,
      messages: [],
      lastContextCount: null,
      loadingMessages: true,
    });

    try {
      // Fetch history for the selected conversation; request IDs prevent stale clicks
      // from replacing messages if the user switches conversations before it returns.
      const messages = await conversationRepository.getMessages(token, conversation.id);
      if (requestId === messagesRequestId) set({ messages });
    } catch (cause) {
      if (requestId === messagesRequestId) {
        set({ error: errorMessage(cause, 'Could not load chat history') });
      }
    } finally {
      if (requestId === messagesRequestId) set({ loadingMessages: false });
    }
  },

  createConversation: async () => {
    const { session, datasources, selectedDatasourceId } = get();
    const datasource = datasources.find((item) => item.id === selectedDatasourceId);
    if (!session) return;
    if (!datasource || datasource.status !== 'ready') {
      set({ error: 'Upload and index a CSV before starting a chat.' });
      return;
    }

    messagesRequestId += 1;
    set({
      error: '',
      notice: '',
      activeConversationId: '',
      messages: [],
      lastContextCount: null,
      loadingMessages: false,
    });
    try {
      // Conversation records are created by the backend and then added to local state.
      const conversation = await conversationRepository.create(
        session.accessToken,
        datasource.id,
        'New conversation',
      );
      messagesRequestId += 1;
      set((state) => ({
        conversations: [
          { ...conversation, datasource_name: datasource.name },
          ...state.conversations,
        ],
        activeConversationId: conversation.id,
        loadingMessages: false,
      }));
    } catch (cause) {
      set({ error: errorMessage(cause, 'Could not create conversation') });
    }
  },

  sendMessage: async (query) => {
    const { session, datasources, selectedDatasourceId } = get();
    const datasource = datasources.find((item) => item.id === selectedDatasourceId);
    if (!session || !datasource || get().sending) return false;
    if (datasource.status !== 'ready') {
      set({ error: 'This datasource is not indexed yet.' });
      return false;
    }

    set({ sending: true, error: '', notice: '' });
    try {
      let conversationId = get().activeConversationId;
      if (!conversationId) {
        // A first message starts a conversation before the RAG chat request is sent.
        const conversation = await conversationRepository.create(
          session.accessToken,
          datasource.id,
          query.slice(0, 60),
        );
        conversationId = conversation.id;
        messagesRequestId += 1;
        set((state) => ({
          conversations: [
            { ...conversation, datasource_name: datasource.name },
            ...state.conversations,
          ],
          activeConversationId: conversationId,
          lastContextCount: null,
        }));
      }

      const result = await conversationRepository.chat(session.accessToken, {
        query,
        conversationId,
        datasourceId: datasource.id,
      });

      // Don't show this result inside a different conversation if navigation changed
      // while the request was in flight.
      if (get().activeConversationId === conversationId) {
        const timestamp = new Date().toISOString();
        set((state) => ({
          messages: [
            ...state.messages,
            { id: crypto.randomUUID(), role: 'user', content: query, created_at: timestamp },
            {
              id: crypto.randomUUID(),
              role: 'assistant',
              content: result.answer,
              created_at: timestamp,
            },
          ],
          lastContextCount: result.context_used,
        }));
      }
      return true;
    } catch (cause) {
      set({ error: errorMessage(cause, 'The question could not be answered') });
      return false;
    } finally {
      set({ sending: false });
    }
  },

  clearError: () => set({ error: '' }),
  clearNotice: () => set({ notice: '' }),
}));
