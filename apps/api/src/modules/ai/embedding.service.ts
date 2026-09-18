
import {pgPool} from '../../config/database';
import {env} from '../../config/env';
import { HfInference } from '@huggingface/inference';

const getHfClient = () => {
  if (!env.HUGGINGFACE_API_KEY) {
    throw new Error('HUGGINGFACE_API_KEY is missing in environment.');
  }

  return new HfInference(env.HUGGINGFACE_API_KEY);
};

export class EmbeddingService{

async createEmbedding(text: string): Promise<number[]> {
  try {
    const response = await fetch(
      'https://router.huggingface.co/hf-inference/models/sentence-transformers/all-MiniLM-L6-v2/pipeline/feature-extraction',
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${env.HUGGINGFACE_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ inputs: [text] }), // ← Array me daalo
      }
    );

    console.log('👉 HF status:', response.status);

    if (!response.ok) {
      const err = await response.text();
      throw new Error(`HF error: ${err}`);
    }

    const data = await response.json() as number[][];
    return data[0]; // ← First element lo
    
  } catch (error: any) {
    console.error('❌ HF failed:', error.message);
    throw new Error(`Embedding failed: ${error.message}`);
  }
}
async embedDatasource(
    datasourceId:string,
    orgId:string,
    rows:Record<string,any>[]

){
      console.log(`Embedding ${rows.length} rows...`);
      for(const row of rows){
        const content = Object.entries(row).map(([key,value])=>`${key}: ${value}`).join(', ');
       
        console.log('👉 content:', content);

        const embedding = await this.createEmbedding(content);
     await pgPool.query(
        `INSERT INTO embeddings 
          (org_id, datasource_id, content, embedding, metadata)
         VALUES ($1, $2, $3, $4::vector, $5)`,
        [
          orgId,
          datasourceId,
          content,
`[${embedding.join(',')}]`,
          JSON.stringify(row),
        ]
      );
    }
    console.log(`✅ ${rows.length} rows embedded!`);
  
      }

     async similaritySearch(
    query: string,
    orgId: string,
    datasourceId: string,
    limit: number = 5
  ) {
    // Create embedding for the question
    const queryEmbedding = await this.createEmbedding(query);
console.log('👉 queryEmbedding length:', queryEmbedding.length);
  console.log('👉 queryEmbedding sample:', queryEmbedding.slice(0, 3));
    // Find similar embeddings in database
    // <=> = cosine distance (similarity measure)
    const result = await pgPool.query(
      `SELECT content, metadata,
              1 - (embedding <=> $1::vector) as similarity
       FROM embeddings
       WHERE org_id = $2 AND datasource_id = $3
       ORDER BY embedding <=> $1::vector
       LIMIT $4`,
    [`[${queryEmbedding.join(',')}]`, orgId, datasourceId, limit]
    );
 console.log('👉 DB result rows:', result.rows.length);
  console.log('👉 DB result:', result.rows);
    return result.rows;
  }
}
export const embeddingService = new EmbeddingService();


