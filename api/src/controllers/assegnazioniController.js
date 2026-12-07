import * as assegnazioniService from '../services/assegnazioniService.js';
import { leggiId, leggiIdFacoltativo } from '../utils/validazione.js';

function leggiTestoFacoltativo(valore) {
  if (typeof valore !== 'string' || valore === '') {
    return null;
  }
  return valore;
}

export async function elenco(req, res) {
  const filtri = {
    dipendenteId: leggiIdFacoltativo(req.query.dipendenteId),
    stato: leggiTestoFacoltativo(req.query.stato),
    categoriaId: leggiIdFacoltativo(req.query.categoriaId),
    corsoId: leggiIdFacoltativo(req.query.corsoId),
    scadenzaEntro: leggiTestoFacoltativo(req.query.scadenzaEntro),
  };
  const assegnazioni = await assegnazioniService.elenco(filtri, req.utente);
  res.json(assegnazioni);
}

export async function dettaglio(req, res) {
  const assegnazione = await assegnazioniService.dettaglio(leggiId(req.params.id), req.utente);
  res.json(assegnazione);
}

export async function crea(req, res) {
  const assegnazione = await assegnazioniService.crea(req.body ?? {});
  res.status(201).json(assegnazione);
}

export async function modifica(req, res) {
  const assegnazione = await assegnazioniService.modifica(leggiId(req.params.id), req.body ?? {}, req.utente);
  res.json(assegnazione);
}

export async function completa(req, res) {
  const assegnazione = await assegnazioniService.completa(leggiId(req.params.id), req.utente);
  res.json(assegnazione);
}

export async function annulla(req, res) {
  const assegnazione = await assegnazioniService.annulla(leggiId(req.params.id), req.utente);
  res.json(assegnazione);
}

export async function elimina(req, res) {
  await assegnazioniService.elimina(leggiId(req.params.id), req.utente);
  res.status(204).end();
}
