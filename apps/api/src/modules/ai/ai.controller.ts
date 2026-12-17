import { Request, Response } from 'express';
import { aiService } from './ai.service';
import { embeddingService } from './embedding.service';
import { pgPool } from '../../config/database';
import { datasourcesService } from '../datasources/datasources.service';
import { AiGuardrailsError } from './guardrails.service';

export class AiController {

  // API 1: New Conversation 
  // POST /api/ai/conversations
  async createConversation(req: Request, res: Response) {
    try {
      const { datasourceId, title } = req.body;

      if (!datasourceId) {
        return res.status(400).json({
          success: false,
          message: 'datasourceId required'
        });
      }

      const result = await aiService.createConversation(
        req.user!.orgId,      // middleware se aaya
        req.user!.userId,     // middleware se aaya
        datasourceId,
        title || 'New Conversation'
      );

      res.status(201).json({
        success: true,
        message: 'Conversation created',
        data: result
      });

    } catch (error: any) {
      res.status(500).json({ success: false, message: error.message });
    }
  }

  // API 2: Ask Question----RAG Core
  // POST /api/ai/chat
  async chat(req: Request, res: Response) {
    try {
      const { query, conversationId, datasourceId } = req.body;

      // Validation
      if (!query || !conversationId || !datasourceId) {
        return res.status(400).json({
          success: false,
          message: 'query, conversationId, datasourceId required'
        });
      }

      const result = await aiService.chat(
        query,
        conversationId,
        datasourceId,
        req.user!.orgId,
        req.user!.userId
      );

      res.json({
        success: true,
        message: 'AI response',
        data: result
      });

    } catch (error: any) {
      const statusCode = error instanceof AiGuardrailsError ? error.statusCode : 500;
      res.status(statusCode).json({
        success: false,
        message: error?.message || 'AI chat failed'
      });
    }
  }

  // API 3:All conersation List
  // GET /api/ai/conversations
  async listConversations(req: Request, res: Response) {
    try {
      const result = await aiService.listConversations(
        req.user!.orgId,
        req.user!.userId
      );

      res.json({
        success: true,
        data: result
      });

    } catch (error: any) {
      res.status(500).json({ success: false, message: error.message });
    }
  }

  // API 4: Ek conversation ke messages
  // GET /api/ai/conversations/:id/messages
  async getMessages(req: Request, res: Response) {
    try {
      const result = await aiService.getMessages(
        req.params.conversationId,
        req.user!.orgId
      );

      res.json({
        success: true,
        data: result
      });

    } catch (error: any) {
      res.status(500).json({ success: false, message: error.message });
    }
  }

  // API 5: Embedd CSV data
  // POST /api/ai/embed/:datasourceId
  async embedDatasource(req: Request, res: Response) {
    try {
      const { datasourceId } = req.params;
      console.log('Embedding datasource:', datasourceId, 'for org:', req.user!.orgId);

      // Does datasource exist?
      const ds = await pgPool.query(
        'SELECT * FROM datasources WHERE id = $1 AND org_id = $2',
        [datasourceId, req.user!.orgId]
      );
    console.log('👉 Step 3 — datasource found:', ds.rows[0]);

      if (ds.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Datasource not found'
        });
      }

      // Test data — will parse CSV in production
      console.log('👉 Step 4 — parseFile started');
      const rows = await datasourcesService.parseFile(
        datasourceId,
        req.user!.orgId
      );
      console.log('👉 Step 5 — rows:', rows.length);

    console.log('👉 Step 6 — embedding shuru');
      if(rows.length===0){
        return res.status(400).json({
          success: false,
          message: 'No data to embed'
        });
      }

      await embeddingService.embedDatasource(
        datasourceId,
        req.user!.orgId,
        rows
      );

      res.json({
        success: true,
        message: `${rows.length} rows embedded successfully`
      });

    } catch (error: any) {
      const message = error?.message || 'Embedding failed';
      console.error('❌ embedDatasource error:', message);
      console.error('❌ Stack:', error?.stack || error);

      res.status(502).json({
        success: false,
        message: `Datasource embedding failed: ${message}`
      });
    }
  }
}

export const aiController = new AiController();