import { env } from '../../config/env';

export type OllamaMessage = {
  role: 'system' | 'user' | 'assistant';
  content: string;
};

type OllamaChatResponse = {
  message?: {
    content?: string;
  };
  prompt_eval_count?: number;
  eval_count?: number;
};

type OllamaEmbeddingResponse = {
  embeddings?: number[][];
};

export class OllamaService {
  private readonly baseUrl = env.OLLAMA_BASE_URL.replace(/\/+$/, '');

  async chat(
    messages: OllamaMessage[],
    temperature = 0.1,
  ): Promise<{ content: string; totalTokens?: number }> {
    const response = await fetch(`${this.baseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: env.OLLAMA_CHAT_MODEL,
        messages,
        stream: false,
        options: { temperature },
      }),
    });

    if (!response.ok) {
      throw new Error(`Ollama chat failed (${response.status}): ${await response.text()}`);
    }

    const result = await response.json() as OllamaChatResponse;
    const content = result.message?.content;
    if (typeof content !== 'string') {
      throw new Error('Ollama chat response did not contain message content');
    }

    const totalTokens = (result.prompt_eval_count ?? 0) + (result.eval_count ?? 0);
    return {
      content,
      totalTokens: totalTokens || undefined,
    };
  }

  async embed(text: string): Promise<number[]> {
    const response = await fetch(`${this.baseUrl}/api/embed`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: env.OLLAMA_EMBEDDING_MODEL,
        input: text,
      }),
    });

    if (!response.ok) {
      throw new Error(`Ollama embedding failed (${response.status}): ${await response.text()}`);
    }

    const result = await response.json() as OllamaEmbeddingResponse;
    const embedding = result.embeddings?.[0];
    if (!embedding?.length || embedding.some((value) => !Number.isFinite(value))) {
      throw new Error('Ollama embedding response did not contain a valid vector');
    }

    return embedding;
  }
}

export const ollamaService = new OllamaService();
