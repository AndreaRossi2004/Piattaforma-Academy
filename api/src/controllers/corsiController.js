import * as corsiService from '../services/corsiService.js';
import { leggiId, leggiIdFacoltativo } from '../utils/validazione.js';

export async function elenco(req, res) {
  const corsi = await corsiService.elenco({
    categoriaId: leggiIdFacoltativo(req.query.categoriaId),
    attivo: req.query.attivo,
  });
  res.json(corsi);
}

export async function dettaglio(req, res) {
  const corso = await corsiService.dettaglio(leggiId(req.params.id));
  res.json(corso);
}

export async function crea(req, res) {
  const corso = await corsiService.crea(req.body ?? {});
  res.status(201).json(corso);
}

export async function modifica(req, res) {
  const corso = await corsiService.modifica(leggiId(req.params.id), req.body ?? {});
  res.json(corso);
}

export async function disattiva(req, res) {
  const corso = await corsiService.disattiva(leggiId(req.params.id));
  res.json(corso);
}

export async function elimina(req, res) {
  await corsiService.elimina(leggiId(req.params.id));
  res.status(204).end();
}
