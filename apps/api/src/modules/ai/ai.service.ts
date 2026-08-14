import { pgPool } from "../../config/database";
import { embeddingService } from "./embedding.service";
import { env } from "../../config/env";
import Groq from "groq-sdk";

const groq = new Groq({
  apiKey: env.GROQ_API_KEY,
});

export class AiService {
  // Function 1: Create New Conservation
  // Like we create new chat in whats App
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

  // Function 2: RAG Chat — Answer the Question
  async chat(
    query: string, // User's question
    conversationId: string, // Which conversation
    datasourceId: string, // Which CSV data to use
    orgId: string,
    userId: string,
  ) {
    // ─── Step 1: Find similar data from CSV ───
    const similarChunks = await embeddingService.similaritySearch(
      query,
      orgId,
      datasourceId,
    );
    console.log("👉 query:", query);
    console.log("👉 orgId:", orgId);
    console.log("👉 datasourceId:", datasourceId);
    console.log("👉 similarChunks:", similarChunks);
    // similarChunks = [
    //   { content: "iPhone 15, sales: 150", similarity: 0.95 },
    //   { content: "Samsung S24, sales: 120", similarity: 0.82 },
    // ]

    // ─── Step 2: Create Context into String ───
    const context = similarChunks.map((chunk) => chunk.content).join("\n");
    // context = "iPhone 15, sales: 150\nSamsung S24, sales: 120"

    // ─── Step 3:Fetch History conversation ───
    const history = await pgPool.query(
      `SELECT role, content FROM messages
       WHERE conversation_id = $1
       ORDER BY created_at ASC
       LIMIT 10`,
      [conversationId],
    );
    // history.rows = [
    //   { role: 'user', content: 'previous question' },
    //   { role: 'assistant', content: 'previous answer' },
    // ]

    // ─── Step 4: Save User Message ───
    await pgPool.query(
      `INSERT INTO messages (conversation_id, role, content)
       VALUES ($1, 'user', $2)`,
      [conversationId, query],
    );

    // ─── Step 5:Call open AI ───
    const messages: any[] = [
      {
        role: "system",
        content: `You are only Data Analyst AI.
Answer the Question Asked on the basis of these data.
DATA:
${context}`,
      },
      ...history.rows, // old  history
      { role: "user", content: query }, //new Question
    ];
    const response = await groq.chat.completions.create({
      model: "llama-3.3-70b-versatile", // light model
      messages,
      temperature: 0.1, // 0 = consistent, 1 = creative
    });
    const answer = response.choices[0].message.content || "";

    // ─── Step 6: Save answers of AI ───
    await pgPool.query(
      `INSERT INTO messages (conversation_id, role, content)
       VALUES ($1, 'assistant', $2)`,
      [conversationId, answer],
    );

    // ─── Step 7: Return ───
    return {
      answer,
      context_used: similarChunks.length, // kitne chunks use kiye
      tokens_used: response.usage?.total_tokens,
    };
  }

  // Function 3: List all conversation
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

  // Function 4:Each Conversation Message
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
