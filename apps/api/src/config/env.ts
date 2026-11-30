import { z } from 'zod';
import dotenv from 'dotenv';
import path from 'path';

const envPath = path.resolve(__dirname, '../../.env');
dotenv.config({ path: envPath });

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.string().default('3000'),
    API_BASE_URL: z.string(),

  
  // PostgreSQL
  POSTGRES_HOST: z.string(),
  POSTGRES_PORT: z.string(),
  POSTGRES_DB: z.string(),
  POSTGRES_USER: z.string(),
  POSTGRES_PASSWORD: z.string(),

  // MongoDB
  MONGO_URI: z.string(),

  // Redis
  REDIS_HOST: z.string(),
  REDIS_PORT: z.string(),

  REDIS_PASSWORD: z.string().optional(),
 REDIS_TLS: z.string().optional(),

 OPENAI_API_KEY: z.string().optional(),
  // JWT
  JWT_ACCESS_SECRET: z.string(),
  JWT_REFRESH_SECRET: z.string(),
  JWT_ACCESS_EXPIRES_IN: z.string(),
  JWT_REFRESH_EXPIRES_IN: z.string(),


GROQ_API_KEY: z.string().optional(),
GROQ_MODEL: z.string().default('groq/compound'),
HUGGINGFACE_API_KEY: z.string().optional(),
OLLAMA_BASE_URL: z.string().url().default('http://127.0.0.1:11434'),
OLLAMA_CHAT_MODEL: z.string().default('llama3.2:3b'),
OLLAMA_EMBEDDING_MODEL: z.string().default('all-minilm'),

  //mino
  AWS_ACCESS_KEY_ID: z.string(),
AWS_SECRET_ACCESS_KEY: z.string(),
AWS_REGION: z.string(),
AWS_S3_BUCKET: z.string(),
AWS_ENDPOINT: z.string().optional(),
});


const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('❌ Invalid environment variables:');
  console.error(parsed.error.format());
  process.exit(1);
}   

export const env = parsed.data;