const API_BASE_URL = (import.meta.env.VITE_API_URL || 'http://localhost:3000').replace(/\/+$/, '');

export interface AuthSession {
  accessToken: string;
  refreshToken: string;
  user: {
    id: string;
    email: string;
    full_name: string;
    role: string;
  };
  org: {
    id: string;
    name: string;
    slug: string;
  };
}

export interface Datasource {
  id: string;
  name: string;
  status: string;
  row_count: number;
  columns: string[] | null;
  created_at: string;
}

export interface Conversation {
  id: string;
  datasource_id: string;
  datasource_name?: string;
  title: string;
  updated_at: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  created_at: string;
}

export interface ChatResult {
  answer: string;
  context_used: number;
  tokens_used?: number;
}

interface ApiEnvelope<T> {
  success?: boolean;
  data?: T;
  message?: string;
  error?: string;
}

interface RequestOptions {
  token?: string;
  method?: string;
  body?: unknown;
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const headers = new Headers();
  if (options.token) headers.set('Authorization', `Bearer ${options.token}`);

  let body: BodyInit | undefined;
  if (options.body instanceof FormData) {
    body = options.body;
  } else if (options.body !== undefined) {
    headers.set('Content-Type', 'application/json');
    body = JSON.stringify(options.body);
  }

  // All frontend HTTP calls use this helper for auth headers, JSON, and API errors.
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: options.method || 'GET',
    headers,
    body,
  });

  const responseText = await response.text();
  let envelope: ApiEnvelope<T>;
  try {
    envelope = responseText ? JSON.parse(responseText) as ApiEnvelope<T> : {};
  } catch {
    throw new Error(`The API returned an invalid response (${response.status})`);
  }

  if (!response.ok || envelope.success === false) {
    throw new Error(envelope.message || envelope.error || `Request failed (${response.status})`);
  }

  return envelope.data as T;
}

export const api = {
  // These methods map frontend actions to backend REST endpoints.
  login: (email: string, password: string) =>
    request<AuthSession>('/api/auth/login', {
      method: 'POST',
      body: { email, password },
    }),

  register: (input: {
    full_name: string;
    email: string;
    password: string;
    org_name: string;
  }) =>
    request<AuthSession>('/api/auth/register', {
      method: 'POST',
      body: input,
    }),

  logout: (refreshToken: string) =>
    request<void>('/api/auth/logout', {
      method: 'POST',
      body: { refreshToken },
    }),

  listDatasources: (token: string) =>
    request<Datasource[]>('/api/datasources/', { token }),

  uploadDatasource: (token: string, file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    return request<Datasource>('/api/datasources/upload', {
      method: 'POST',
      token,
      body: formData,
    });
  },

  embedDatasource: (token: string, datasourceId: string) =>
    request<void>(`/api/ai/embed/${encodeURIComponent(datasourceId)}`, {
      method: 'POST',
      token,
    }),

  listConversations: (token: string) =>
    request<Conversation[]>('/api/ai/conversations', { token }),

  createConversation: (token: string, datasourceId: string, title: string) =>
    request<Conversation>('/api/ai/conversations', {
      method: 'POST',
      token,
      body: { datasourceId, title },
    }),

  getMessages: (token: string, conversationId: string) =>
    request<ChatMessage[]>(
      `/api/ai/conversations/${encodeURIComponent(conversationId)}/messages`,
      { token },
    ),

  chat: (token: string, input: {
    query: string;
    conversationId: string;
    datasourceId: string;
  }) =>
    request<ChatResult>('/api/ai/chat', {
      method: 'POST',
      token,
      body: input,
    }),
};
