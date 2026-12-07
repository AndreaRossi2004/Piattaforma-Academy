import { Router } from 'express';
import * as assegnazioniController from '../controllers/assegnazioniController.js';
import { autentica, soloDipendenti, soloReferenti } from '../middlewares/autenticazione.js';

const router = Router();

router.use(autentica);

router.get('/', assegnazioniController.elenco);
router.get('/:id', assegnazioniController.dettaglio);
router.post('/', soloReferenti, assegnazioniController.crea);
router.put('/:id', soloReferenti, assegnazioniController.modifica);
router.put('/:id/completa', soloDipendenti, assegnazioniController.completa);
router.put('/:id/annulla', soloReferenti, assegnazioniController.annulla);
router.delete('/:id', soloReferenti, assegnazioniController.elimina);

export default router;
