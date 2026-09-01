import { Pool } from 'pg';
import mongoose from 'mongoose';
import { env } from './env';

// PostgreSQL Pool
export const pgPool = new Pool({
  host: env.POSTGRES_HOST,
  port: parseInt(env.POSTGRES_PORT),
  database: env.POSTGRES_DB,
  user: env.POSTGRES_USER,
  password: env.POSTGRES_PASSWORD,
   ssl: env.NODE_ENV === 'production' 
    ? { rejectUnauthorized: false }
    : false,
});

export const connectPostgres = async (): Promise<void> => {
  try {
    const client = await pgPool.connect();
    console.log('✅ PostgreSQL connected');
    client.release();
  } catch (error) {
    console.error('❌ PostgreSQL connection failed:', error);
   
  }
};

// MongoDB
export const connectMongo = async (): Promise<void> => {
  try {
    await mongoose.connect(env.MONGO_URI);
    console.log('✅ MongoDB connected');
  } catch (error) {
    console.error('❌ MongoDB connection failed:', error);
    process.exit(1);
  }
};