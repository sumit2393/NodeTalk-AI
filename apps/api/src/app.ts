import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { connectPostgres, connectMongo } from './config/database';
import { redis } from './config/redis';
import { env } from './config/env';
import authRoutes from './modules/auth/auth.route';
import { authenticate } from './shared/middleware/auth.middleware';
import organizationsRoutes from './modules/organizations/organizations.routes';
import usersRoutes from './modules/users/users.routes';
import aiRoutes from './modules/ai/ai.routes';
import datasourcesRoutes from './modules/datasources/datasources.routes';


const app = express()

// Middleware
app.use(helmet());
app.use(cors());
app.use(morgan('dev'));
app.use(express.json());

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/organizations', organizationsRoutes);
app.use('/api/users', authenticate, usersRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/datasources', datasourcesRoutes);
// Health check
app.get('/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    timestamp: new Date().toISOString() 
  });
});

app.get('/api/me', authenticate, (req, res) => {
  res.json({
    success: true,
    message: 'Protected route works!',
    data: req.user
  });
});
const start = async () => {
  try {
    await connectPostgres();
    await connectMongo();
  } catch (error) {
    console.error('DB connection failed:', error);
    // Don't exit process — let server keep running
  }

  app.listen(env.PORT, () => {
    console.log(`🚀 Server running on port ${env.PORT}`);
  });
};

start();

export default app;