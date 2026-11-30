import { ollamaService } from './ollama.service';

export class RagService {
  async expandQuery(query: string): Promise<string> {
    console.log('👉 Original query:', query);
    const response = await ollamaService.chat([
      {
        role: 'system',
        content: 'Expand the user query for semantic search. Return only the expanded query.',
      },
      { role: 'user', content: query },
    ], 0);

    const expanded = response.content.trim();
    if (!expanded) {
      throw new Error('Ollama returned an empty expanded query');
    }

    console.log('👉 Expanded query:', expanded);
    return expanded;
  }
}

export const ragService = new RagService();