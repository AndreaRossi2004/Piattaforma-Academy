import * as assegnazioniRepository from '../repositories/assegnazioniRepository.js';
import * as corsiRepository from '../repositories/corsiRepository.js';
import * as utentiRepository from '../repositories/utentiRepository.js';
import { ErroreHttp } from '../utils/ErroreHttp.js';
import { isDataValida, isIdValido } from '../utils/validazione.js';

const STATI = ['Assegnato', 'Completato', 'Scaduto', 'Annullato'];
const STATI_SALVABILI = ['Assegnato', 'Completato', 'Annullato'];

function mappaAssegnazione(assegnazione) {
  return {
    id: assegnazione.assegnazione_id,
    corso: {
      id: assegnazione.corso_id,
      titolo: assegnazione.titolo,
      descrizione: assegnazione.descrizione,
      categoria: { id: assegnazione.categoria_id, nome: assegnazione.categoria },
      durataOre: assegnazione.durata_ore,
      obbligatorio: assegnazione.obbligatorio,
      attivo: assegnazione.attivo,
    },
    dipendente: {
      id: assegnazione.dipendente_id,
      nome: assegnazione.nome,
      cognome: assegnazione.cognome,
    },
    dataAssegnazione: assegnazione.data_assegnazione,
    dataScadenza: assegnazione.data_scadenza,
    stato: assegnazione.stato,
    dataCompletamento: assegnazione.data_completamento,
  };
}

function isReferente(utente) {
  return utente.ruolo === 'Referente';
}

async function trovaSeVisibile(id, utente) {
  const assegnazione = await assegnazioniRepository.trovaPerId(id);
  if (!assegnazione || (!isReferente(utente) && assegnazione.dipendente_id !== utente.id)) {
    throw new ErroreHttp(404, 'Assegnazione non trovata');
  }
  return assegnazione;
}

async function trovaMappata(id) {
  return mappaAssegnazione(await assegnazioniRepository.trovaPerId(id));
}

async function validaCorsoEDipendente(corsoId, dipendenteId, corsoAttuale) {
  if (!isIdValido(corsoId)) {
    throw new ErroreHttp(400, "L'assegnazione deve essere associata a un corso");
  }
  if (!isIdValido(dipendenteId)) {
    throw new ErroreHttp(400, "L'assegnazione deve essere associata a un dipendente");
  }
  const corso = await corsiRepository.trovaPerId(corsoId);
  if (!corso) {
    throw new ErroreHttp(400, 'Corso non esistente');
  }
  if (!corso.attivo && corsoId !== corsoAttuale) {
    throw new ErroreHttp(409, 'Il corso non è attivo e non può essere assegnato');
  }
  if (!(await utentiRepository.isDipendente(dipendenteId))) {
    throw new ErroreHttp(400, 'Dipendente non esistente');
  }
}

function validaDate(dataAssegnazione, dataScadenza) {
  if (!isDataValida(dataAssegnazione) || !isDataValida(dataScadenza)) {
    throw new ErroreHttp(400, 'dataAssegnazione e dataScadenza sono obbligatorie nel formato AAAA-MM-GG');
  }
  if (dataScadenza < dataAssegnazione) {
    throw new ErroreHttp(400, 'La data di scadenza non può precedere la data di assegnazione');
  }
}

export async function elenco(filtri, utente) {
  if (filtri.stato !== null && !STATI.includes(filtri.stato)) {
    throw new ErroreHttp(400, `Lo stato deve essere uno tra: ${STATI.join(', ')}`);
  }
  if (filtri.scadenzaEntro !== null && !isDataValida(filtri.scadenzaEntro)) {
    throw new ErroreHttp(400, 'scadenzaEntro deve essere una data nel formato AAAA-MM-GG');
  }

  let dipendenteId = filtri.dipendenteId;
  if (!isReferente(utente)) {
    dipendenteId = utente.id;
  }

  const assegnazioni = await assegnazioniRepository.trova({ ...filtri, dipendenteId });
  return assegnazioni.map(mappaAssegnazione);
}

export async function dettaglio(id, utente) {
  return mappaAssegnazione(await trovaSeVisibile(id, utente));
}

export async function crea({ corsoId, dipendentiId, dataAssegnazione, dataScadenza }) {
  validaDate(dataAssegnazione, dataScadenza);
  if (!Array.isArray(dipendentiId) || dipendentiId.length === 0) {
    throw new ErroreHttp(400, "L'assegnazione deve essere associata ad almeno un dipendente");
  }
  if (new Set(dipendentiId).size !== dipendentiId.length) {
    throw new ErroreHttp(400, 'Lo stesso dipendente è indicato più volte');
  }
  for (const dipendenteId of dipendentiId) {
    await validaCorsoEDipendente(corsoId, dipendenteId, null);
  }

  const ids = await assegnazioniRepository.inserisci({ corsoId, dipendentiId, dataAssegnazione, dataScadenza });
  const assegnazioni = [];
  for (const id of ids) {
    assegnazioni.push(await trovaMappata(id));
  }
  return assegnazioni;
}

export async function modifica(id, dati, utente) {
  const assegnazione = await trovaSeVisibile(id, utente);
  const { corsoId, dipendenteId, dataAssegnazione, dataScadenza, stato } = dati;

  validaDate(dataAssegnazione, dataScadenza);
  if (stato === 'Scaduto') {
    throw new ErroreHttp(400, 'Lo stato Scaduto è calcolato dalla data di scadenza: usa Assegnato');
  }
  if (!STATI_SALVABILI.includes(stato)) {
    throw new ErroreHttp(400, `Lo stato deve essere uno tra: ${STATI_SALVABILI.join(', ')}`);
  }

  let dataCompletamento = null;
  if (stato === 'Completato') {
    dataCompletamento = dati.dataCompletamento;
    if (!isDataValida(dataCompletamento)) {
      throw new ErroreHttp(400, 'Per un corso completato la data di completamento è obbligatoria nel formato AAAA-MM-GG');
    }
    if (dataCompletamento < dataAssegnazione) {
      throw new ErroreHttp(400, 'La data di completamento non può precedere la data di assegnazione');
    }
    if (dataCompletamento > dataScadenza) {
      throw new ErroreHttp(400, 'La data di completamento non può essere successiva alla scadenza');
    }
  } else if (dati.dataCompletamento) {
    throw new ErroreHttp(400, 'La data di completamento si indica solo per i corsi completati');
  }

  await validaCorsoEDipendente(corsoId, dipendenteId, assegnazione.corso_id);
  await assegnazioniRepository.aggiorna(id, {
    corsoId, dipendenteId, dataAssegnazione, dataScadenza, stato, dataCompletamento,
  });
  return trovaMappata(id);
}

export async function completa(id, utente) {
  const assegnazione = await trovaSeVisibile(id, utente);
  if (assegnazione.stato === 'Scaduto') {
    throw new ErroreHttp(409, 'Il corso è scaduto e non può più essere completato');
  }
  if (assegnazione.stato !== 'Assegnato') {
    throw new ErroreHttp(409, `Il corso è già nello stato ${assegnazione.stato}`);
  }
  if (!(await assegnazioniRepository.completaSeAperta(id))) {
    throw new ErroreHttp(409, 'Il corso non può essere completato prima della data di assegnazione');
  }
  return trovaMappata(id);
}

export async function annulla(id, utente) {
  const assegnazione = await trovaSeVisibile(id, utente);
  if (!(await assegnazioniRepository.annullaSeAperta(id))) {
    throw new ErroreHttp(409, `Non si può annullare un'assegnazione nello stato ${assegnazione.stato}`);
  }
  return trovaMappata(id);
}

export async function elimina(id, utente) {
  await trovaSeVisibile(id, utente);
  await assegnazioniRepository.elimina(id);
}
