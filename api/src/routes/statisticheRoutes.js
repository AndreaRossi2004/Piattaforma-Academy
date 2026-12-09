import { Router } from 'express';
import * as statisticheController from '../controllers/statisticheController.js';
import { autentica, soloReferenti } from '../middlewares/autenticazione.js';

const router = Router();

router.use(autentica, soloReferenti);

router.get('/academy', statisticheController.academy);

export default router;
