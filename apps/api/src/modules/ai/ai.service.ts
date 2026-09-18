import { pgPool } from "../../config/database";
import { embeddingService } from "./embedding.service";
import { env } from "../../config/env";
import { RagService } from "./rag.service";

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
    // Step 1: Similar data dhundo
    const expandedQuery = await RagService.prototype.expandQuery(query);
    const similarChunks = await embeddingService.similaritySearch(
      expandedQuery,
      orgId,
      datasourceId,
    );
    console.log("👉 similarChunks:", similarChunks.length);

    // Step 2: Context banao
    const context = similarChunks.map((chunk) => chunk.content).join("\n");

    // Step 3: History lo
    const history = await pgPool.query(
      `SELECT role, content FROM messages
       WHERE conversation_id = $1
       ORDER BY created_at ASC
       LIMIT 10`,
      [conversationId],
    );

    // Step 4: User message save karo
    await pgPool.query(
      `INSERT INTO messages (conversation_id, role, content)
       VALUES ($1, 'user', $2)`,
      [conversationId, query],
    );

    // Step 5: Messages banao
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

    // Available models — priority order
    const candidateModels = [
     'groq/compound',
  'groq/compound-mini',
  'qwen/qwen3.8-27b',
  'openai/gpt-oss-20b',
    ];

    let data: any = null;
    let lastError: any = null;

    // Ek ek model try karo
    for (const model of candidateModels) {
      try {
        console.log('👉 Trying model:', model);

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
          } catch {
            // non-JSON error
          }

          lastError = parsedError;
          console.error(`❌ Model ${model} failed:`, parsedError);

          const errorCode = parsedError?.error?.code || '';
          const errorMessage = (parsedError?.error?.message || '').toLowerCase();

          // Model access issue — next model try karo
          const isModelIssue =
            errorCode === 'model_not_found' ||
            errorCode === 'model_decommissioned' ||
            errorCode === 'model_permission_blocked_project' ||
            errorCode === 'model_permission_blocked_org' ||
            errorMessage.includes('does not exist') ||
            errorMessage.includes('decommissioned') ||
            errorMessage.includes('blocked') ||
            errorMessage.includes('does not support');

          if (isModelIssue) {
            console.log(`⏭ Skipping ${model} — trying next...`);
            continue;
          }

          throw new Error(`Groq error: ${JSON.stringify(parsedError)}`);
        }

        data = await groqResponse.json() as any;
        console.log('✅ Success with model:', model);
        break;

      } catch (error: any) {
        lastError = error;
        const message = (error?.message || '').toLowerCase();

        const isModelIssue =
          message.includes('model_not_found') ||
          message.includes('decommissioned') ||
          message.includes('does not exist') ||
          message.includes('blocked') ||
          message.includes('does not support');

        if (isModelIssue) {
          console.log(`⏭ Skipping ${model} — trying next...`);
          continue;
        }

        throw error;
      }
    }

    if (!data) {
      throw new Error(`All models failed: ${lastError?.message || JSON.stringify(lastError)}`);
    }

    const answer = data.choices[0].message.content || "";

    // Step 6: Answer save karo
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