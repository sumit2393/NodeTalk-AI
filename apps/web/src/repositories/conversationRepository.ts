import {
  api,
  type ChatMessage,
  type ChatResult,
  type Conversation,
} from '../api';

// Conversation repository: owns conversation history and RAG chat data operations.
export const conversationRepository = {
  list: (token: string): Promise<Conversation[]> => api.listConversations(token),
  create: (token: string, datasourceId: string, title: string): Promise<Conversation> =>
    api.createConversation(token, datasourceId, title),
  getMessages: (token: string, conversationId: string): Promise<ChatMessage[]> =>
    api.getMessages(token, conversationId),
  chat: (
    token: string,
    input: { query: string; conversationId: string; datasourceId: string },
  ): Promise<ChatResult> => api.chat(token, input),
};
