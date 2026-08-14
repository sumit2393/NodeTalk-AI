import {Router} from 'express';
import{userController} from './users.controller';
import { authenticate } from '../../shared/middleware/auth.middleware';

const router = Router();

router.get('/me', authenticate, (req, res) => userController.getProfile(req, res));
router.put('/me', authenticate, (req, res) => userController.updateProfile(req, res));

export default router;