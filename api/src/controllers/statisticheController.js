import * as statisticheService from '../services/statisticheService.js';
import { leggiIdFacoltativo } from '../utils/validazione.js';

export async function academy(req, res) {
  let mese = null;
  if (req.query.mese) {
    mese = req.query.mese;
  }

  const filtri = {
    mese: mese,
    categoriaId: leggiIdFacoltativo(req.query.categoriaId),
    dipendenteId: leggiIdFacoltativo(req.query.dipendenteId),
  };
  const statistiche = await statisticheService.riepilogo(filtri);
  res.json(statistiche);
}
