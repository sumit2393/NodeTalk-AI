import {Router}from 'express';
import {organizationsController} from './organizations.controller';
import { authenticate } from '../../shared/middleware/auth.middleware';

export const organizationsRouter=Router();
organizationsRouter.get('/', authenticate, organizationsController.getOrganization);

export default organizationsRouter;
