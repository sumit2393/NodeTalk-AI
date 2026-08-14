import { Router } from 'express';
import { aiController } from './ai.controller';
import { authenticate } from '../../shared/middleware/auth.middleware';

const router = Router();

//create new conversations
router.post(
  '/conversations',
  authenticate,
  (req, res) => aiController.createConversation(req, res)
);

// Question Ask — RAG
router.post(
  '/chat',
  authenticate,
  (req, res) => aiController.chat(req, res)
);

// ALL conversations list
router.get(
  '/conversations',
  authenticate,
  (req, res) => aiController.listConversations(req, res)
);

//One conversation message
router.get(
  '/conversations/:conversationId/messages',
  authenticate,
  (req, res) => aiController.getMessages(req, res)
);

// Embed CSV
router.post(
  '/embed/:datasourceId',
  authenticate,
  (req, res) => aiController.embedDatasource(req, res)
);

export default router;