import * as statisticheRepository from '../repositories/statisticheRepository.js';
import { ErroreHttp } from '../utils/ErroreHttp.js';

function isMeseValido(mese) {
  if (typeof mese !== 'string' || !/^\d{4}-\d{2}$/.test(mese)) {
    return false;
  }
  const numeroMese = Number(mese.slice(5, 7));
  return numeroMese >= 1 && numeroMese <= 12;
}

export async function riepilogo(filtri) {
  if (filtri.mese !== null && !isMeseValido(filtri.mese)) {
    throw new ErroreHttp(400, 'Il mese deve essere nel formato AAAA-MM');
  }

  const righe = await statisticheRepository.riepilogo(filtri);
  return righe.map((riga) => ({
    mese: riga.mese,
    categoria: riga.categoria,
    numeroAssegnazioni: riga.assegnati,
    numeroCompletamenti: riga.completati,
    percentualeCompletamento: Math.round((riga.completati / riga.assegnati) * 10000) / 100,
  }));
}
