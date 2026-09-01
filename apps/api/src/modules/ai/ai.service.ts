import { pgPool } from "../../config/database";
import { embeddingService } from "./embedding.service";
import { env } from "../../config/env";

const normalizeModelName = (model?: string) => {
  if (!model) return 'compound';
  return model.trim().replace(/^(groq|qwen)\//i, '').trim();
};

export class AiService {
  async createConversation(
    orgId: string,
    userId: string,
    datasourceId: string,
    title: string,
  ) {
    const result = await pgPool.query(
      `INSERT INTO conversations 
        (org_id, user_id, datasource_id, title)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [orgId, userId, datasourceId, title],
    );
    return result.rows[0];
  }

  async chat(
    query: string,
    conversationId: string,
    datasourceId: string,
    orgId: string,
    userId: string,
  ) {
    const similarChunks = await embeddingService.similaritySearch(
      query,
      orgId,
      datasourceId,
    );
    console.log("👉 similarChunks:", similarChunks.length);

    const context = similarChunks.map((chunk) => chunk.content).join("\n");

    const history = await pgPool.query(
      `SELECT role, content FROM messages
       WHERE conversation_id = $1
       ORDER BY created_at ASC
       LIMIT 10`,
      [conversationId],
    );

    await pgPool.query(
      `INSERT INTO messages (conversation_id, role, content)
       VALUES ($1, 'user', $2)`,
      [conversationId, query],
    );

    const messages: any[] = [
      {
        role: "system",
        content: `You are a Data Analyst AI.
Answer questions based on this data only:
DATA:
${context}`,
      },
      ...history.rows,
      { role: "user", content: query },
    ];

    const candidateModels = Array.from(
      new Set([
        normalizeModelName(env.GROQ_MODEL),
        'compound',
        'compound-mini',
        'llama-3.3-70b-versatile',
        'llama-3.1-70b-versatile',
        'mixtral-8x7b-32768',
        'llama-3.1-8b-instant',
      ].filter(Boolean))
    );

    let data: any = null;
    let lastError: any = null;

    for (const model of candidateModels) {
      try {
        console.log('👉 Trying Groq model:', model);
        const groqResponse = await fetch(
          'https://api.groq.com/openai/v1/chat/completions',
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${env.GROQ_API_KEY}`,
            },
            body: JSON.stringify({
              model,
              messages,
              temperature: 0.1,
            }),
          }
        );

        if (!groqResponse.ok) {
          const rawError = await groqResponse.text();
          let parsedError: any = rawError;

          try {
            parsedError = JSON.parse(rawError);
          } catch (err) {
            // ignore non-JSON error body
          }

          lastError = parsedError;
          console.error(`❌ Groq model ${model} failed:`, parsedError);

          const errorMessage = typeof parsedError?.error?.message === 'string' ? parsedError.error.message.toLowerCase() : '';
          const errorCode = typeof parsedError?.error?.code === 'string' ? parsedError.error.code : '';

          const isModelAccessIssue =
            errorCode === 'model_not_found' ||
            errorCode === 'model_permission_blocked_project' ||
            errorCode === 'model_permission_blocked_org' ||
            errorMessage.includes('does not exist or you do not have access') ||
            errorMessage.includes('blocked at the project level') ||
            errorMessage.includes('blocked at the organization level');

          if (isModelAccessIssue) {
            continue;
          }

          throw new Error(`Groq failed with ${model}: ${JSON.stringify(parsedError)}`);
        }

        data = await groqResponse.json() as any;
        console.log('👉 Groq response ok with model:', model);
        break;
      } catch (error: any) {
        lastError = error;
        console.error('❌ Groq request error:', error);
        const message = (error?.message || '').toLowerCase();

        if (
          message.includes('model_not_found') ||
          message.includes('does not exist or you do not have access') ||
          message.includes('blocked at the project level') ||
          message.includes('blocked at the organization level') ||
          message.includes('model_permission_blocked_project') ||
          message.includes('model_permission_blocked_org')
        ) {
          continue;
        }

        throw error;
      }
    }

    if (!data) {
      const message = lastError?.message || JSON.stringify(lastError || 'Unknown Groq error');
      throw new Error(`Groq failed for all candidate models: ${message}`);
    }

    const answer = data.choices[0].message.content || "";

    await pgPool.query(
      `INSERT INTO messages (conversation_id, role, content)
       VALUES ($1, 'assistant', $2)`,
      [conversationId, answer],
    );

    return {
      answer,
      context_used: similarChunks.length,
      tokens_used: data.usage?.total_tokens,
    };
  }

  async listConversations(orgId: string, userId: string) {
    const result = await pgPool.query(
      `SELECT c.*, d.name as datasource_name
       FROM conversations c
       JOIN datasources d ON c.datasource_id = d.id
       WHERE c.org_id = $1 AND c.user_id = $2
       ORDER BY c.updated_at DESC`,
      [orgId, userId],
    );
    return result.rows;
  }

  async getMessages(conversationId: string, orgId: string) {
    const result = await pgPool.query(
      `SELECT m.* FROM messages m
       JOIN conversations c ON m.conversation_id = c.id
       WHERE m.conversation_id = $1 AND c.org_id = $2
       ORDER BY m.created_at ASC`,
      [conversationId, orgId],
    );
    return result.rows;
  }
}

export const aiService = new AiService();