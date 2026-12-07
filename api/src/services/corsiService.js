import * as corsiRepository from '../repositories/corsiRepository.js';
import * as categorieRepository from '../repositories/categorieRepository.js';
import { ErroreHttp } from '../utils/ErroreHttp.js';
import { isIdValido } from '../utils/validazione.js';

const LUNGHEZZA_MASSIMA_TITOLO = 150;
const LUNGHEZZA_MASSIMA_DESCRIZIONE = 2000;

export function mappaCorso(corso) {
  return {
    id: corso.corso_id,
    titolo: corso.titolo,
    descrizione: corso.descrizione,
    categoria: { id: corso.categoria_id, nome: corso.categoria },
    durataOre: corso.durata_ore,
    obbligatorio: corso.obbligatorio,
    attivo: corso.attivo,
  };
}

function leggiAttivo(valore) {
  if (valore === undefined || valore === '') {
    return null;
  }
  if (valore === 'true') {
    return true;
  }
  if (valore === 'false') {
    return false;
  }
  throw new ErroreHttp(400, 'Il filtro attivo deve essere true o false');
}

async function validaDati({ titolo, descrizione, categoriaId, durataOre, obbligatorio, attivo }) {
  if (typeof titolo !== 'string' || titolo.trim() === '') {
    throw new ErroreHttp(400, 'Il titolo è obbligatorio');
  }
  if (titolo.trim().length > LUNGHEZZA_MASSIMA_TITOLO) {
    throw new ErroreHttp(400, `Il titolo può avere al massimo ${LUNGHEZZA_MASSIMA_TITOLO} caratteri`);
  }
  if (descrizione !== undefined && descrizione !== null && typeof descrizione !== 'string') {
    throw new ErroreHttp(400, 'La descrizione deve essere un testo');
  }
  let descrizionePulita = null;
  if (typeof descrizione === 'string' && descrizione.trim() !== '') {
    descrizionePulita = descrizione.trim();
  }
  if (descrizionePulita && descrizionePulita.length > LUNGHEZZA_MASSIMA_DESCRIZIONE) {
    throw new ErroreHttp(400, `La descrizione può avere al massimo ${LUNGHEZZA_MASSIMA_DESCRIZIONE} caratteri`);
  }
  if (!isIdValido(categoriaId)) {
    throw new ErroreHttp(400, 'La categoria è obbligatoria');
  }
  if (!Number.isInteger(durataOre) || durataOre <= 0 || durataOre > 1000) {
    throw new ErroreHttp(400, 'La durata deve essere un numero intero di ore maggiore di zero');
  }
  if (typeof obbligatorio !== 'boolean' || typeof attivo !== 'boolean') {
    throw new ErroreHttp(400, 'obbligatorio e attivo devono essere true o false');
  }
  if (!(await categorieRepository.esiste(categoriaId))) {
    throw new ErroreHttp(400, 'Categoria non esistente');
  }
  return {
    titolo: titolo.trim(),
    descrizione: descrizionePulita,
    categoriaId,
    durataOre,
    obbligatorio,
    attivo,
  };
}

async function trovaOErrore(id) {
  const corso = await corsiRepository.trovaPerId(id);
  if (!corso) {
    throw new ErroreHttp(404, 'Corso non trovato');
  }
  return corso;
}

export async function elenco(filtri) {
  const corsi = await corsiRepository.trova({
    categoriaId: filtri.categoriaId,
    attivo: leggiAttivo(filtri.attivo),
  });
  return corsi.map(mappaCorso);
}

export async function dettaglio(id) {
  return mappaCorso(await trovaOErrore(id));
}

export async function crea(dati) {
  const valori = await validaDati(dati);
  const id = await corsiRepository.inserisci(valori);
  return dettaglio(id);
}

export async function modifica(id, dati) {
  await trovaOErrore(id);
  const valori = await validaDati(dati);
  await corsiRepository.aggiorna(id, valori);
  return dettaglio(id);
}

export async function disattiva(id) {
  await trovaOErrore(id);
  await corsiRepository.disattiva(id);
  return dettaglio(id);
}

export async function elimina(id) {
  await trovaOErrore(id);
  try {
    await corsiRepository.elimina(id);
  } catch (err) {
    if (err.code === '23503') {
      throw new ErroreHttp(409, 'Il corso ha delle assegnazioni e non può essere eliminato: puoi disattivarlo');
    }
    throw err;
  }
}
