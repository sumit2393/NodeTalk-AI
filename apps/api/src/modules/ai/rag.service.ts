import { PromptTemplate } from '@langchain/core/prompts';
import { env } from '../../config/env';

export class RagService {
  async expandQuery(query: string): Promise<string> {
    try {
      console.log('👉 Original query:', query);

      const prompt = `You are a search query optimizer.
Expand the following user query to make it better for semantic search.
Make it more specific and detailed.
Return ONLY the expanded query, nothing else.

Original query: ${query}
Expanded query:`;

      const response = await fetch(
        'https://api.groq.com/openai/v1/chat/completions',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${env.GROQ_API_KEY}`,
          },
          body: JSON.stringify({
            model: 'groq/compound',
            messages: [{ role: 'user', content: prompt }],
            temperature: 0,
          }),
        }
      );

      const data = await response.json() as any;
      const expanded = data.choices[0].message.content.trim();

      console.log('👉 Expanded query:', expanded);
      return expanded;

    } catch (error: any) {
      console.error('❌ Query expansion failed:', error.message);
      return query;
    }
  }
}

export const ragService = new RagService();