import { pgPool } from "../../config/database";
import { embeddingService } from "./embedding.service";
import { RagService } from "./rag.service";
import { ollamaService } from "./ollama.service";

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
    // Step 1: Find similar chunks using RAG
    const expandedQuery = await RagService.prototype.expandQuery(query);
    const similarChunks = await embeddingService.similaritySearch(
      expandedQuery,
      orgId,
      datasourceId,
    );
    console.log("👉 similarChunks:", similarChunks.length);

    // Step 2: create context from similar chunks
    const context = similarChunks.map((chunk) => chunk.content).join("\n");

    // Step 3: fetch last 10 messages from the conversationmc
    const history = await pgPool.query(
      `SELECT role, content FROM messages
       WHERE conversation_id = $1
       ORDER BY created_at ASC
       LIMIT 10`,
      [conversationId],
    );

    // Step 4: save user message
    await pgPool.query(
      `INSERT INTO messages (conversation_id, role, content)
       VALUES ($1, 'user', $2)`,
      [conversationId, query],
    );

    // Step 5: create messages for the AI model
    const messages = [
      {
        role: "system",
        content: `You are a Data Analyst AI.
Answer questions based on this data only:
DATA:
${context}`,
      },
      ...history.rows,
      { role: "user", content: query },
    ] as const;
    const completion = await ollamaService.chat([...messages]);
    const answer = completion.content;

    // Step 6: save assistant message
    await pgPool.query(
      `INSERT INTO messages (conversation_id, role, content)
       VALUES ($1, 'assistant', $2)`,
      [conversationId, answer],
    );

    return {
      answer,
      context_used: similarChunks.length,
      tokens_used: completion.totalTokens,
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