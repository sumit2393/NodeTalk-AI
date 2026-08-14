import { Router } from "express";
import { datasourcesController } from "./datasources.controller";
import { authenticate } from '../../shared/middleware/auth.middleware';
import { upload } from "../../shared/middleware/upload.midleware";

const router = Router();

router.post('/upload',
    authenticate as any,
    upload.single('file') as any,
    (req, res)=> datasourcesController.upload(req, res)
);

router.get(
  '/',
  authenticate,
  (req, res) => datasourcesController.listDataSources(req, res)
);
export default router;