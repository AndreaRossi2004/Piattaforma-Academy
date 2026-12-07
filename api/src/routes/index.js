import { Router } from 'express';
import utentiRoutes from './utentiRoutes.js';
import categorieRoutes from './categorieRoutes.js';
import corsiRoutes from './corsiRoutes.js';
import assegnazioniRoutes from './assegnazioniRoutes.js';

const router = Router();

router.use('/utenti', utentiRoutes);
router.use('/categorie', categorieRoutes);
router.use('/corsi', corsiRoutes);
router.use('/assegnazioni-corsi', assegnazioniRoutes);

export default router;
