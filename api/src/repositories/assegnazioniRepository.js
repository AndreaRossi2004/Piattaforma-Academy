import { pool } from '../config/db.js';

const STATO_CALCOLATO = `
  CASE WHEN a.stato = 'Assegnato' AND a.data_scadenza < current_date
       THEN 'Scaduto' ELSE a.stato END`;

const SELEZIONE_ASSEGNAZIONI = `
  SELECT a.assegnazione_id,
         to_char(a.data_assegnazione, 'YYYY-MM-DD') AS data_assegnazione,
         to_char(a.data_scadenza, 'YYYY-MM-DD') AS data_scadenza,
         to_char(a.data_completamento, 'YYYY-MM-DD') AS data_completamento,
         ${STATO_CALCOLATO} AS stato,
         c.corso_id, c.titolo, c.descrizione, c.durata_ore, c.obbligatorio, c.attivo,
         c.categoria_id, k.nome AS categoria,
         u.utente_id AS dipendente_id, u.nome, u.cognome
    FROM assegnazioni_corso a
    JOIN corsi c ON c.corso_id = a.corso_id
    JOIN categorie_corso k ON k.categoria_id = c.categoria_id
    JOIN utenti u ON u.utente_id = a.dipendente_id`;

export async function trova({ dipendenteId, stato, categoriaId, corsoId, scadenzaEntro }) {
  const { rows } = await pool.query(
    `${SELEZIONE_ASSEGNAZIONI}
     WHERE ($1::int IS NULL OR a.dipendente_id = $1)
       AND ($2::text IS NULL OR ${STATO_CALCOLATO} = $2)
       AND ($3::int IS NULL OR c.categoria_id = $3)
       AND ($4::int IS NULL OR a.corso_id = $4)
       AND ($5::date IS NULL OR a.data_scadenza <= $5)
     ORDER BY a.data_scadenza, a.assegnazione_id`,
    [dipendenteId, stato, categoriaId, corsoId, scadenzaEntro]
  );
  return rows;
}

export async function trovaPerId(id) {
  const { rows } = await pool.query(
    `${SELEZIONE_ASSEGNAZIONI}
     WHERE a.assegnazione_id = $1`,
    [id]
  );
  return rows[0];
}

// unnest trasforma l'array in una riga per dipendente: un solo INSERT, quindi o si creano tutte o nessuna
export async function inserisci({ corsoId, dipendentiId, dataAssegnazione, dataScadenza }) {
  const { rows } = await pool.query(
    `INSERT INTO assegnazioni_corso (corso_id, dipendente_id, data_assegnazione, data_scadenza)
     SELECT $1, unnest($2::int[]), $3, $4
     RETURNING assegnazione_id`,
    [corsoId, dipendentiId, dataAssegnazione, dataScadenza]
  );
  return rows.map((riga) => riga.assegnazione_id);
}

export async function aggiorna(id, { corsoId, dipendenteId, dataAssegnazione, dataScadenza, stato, dataCompletamento }) {
  await pool.query(
    `UPDATE assegnazioni_corso
        SET corso_id = $2, dipendente_id = $3, data_assegnazione = $4,
            data_scadenza = $5, stato = $6, data_completamento = $7
      WHERE assegnazione_id = $1`,
    [id, corsoId, dipendenteId, dataAssegnazione, dataScadenza, stato, dataCompletamento]
  );
}

export async function completaSeAperta(id) {
  const { rowCount } = await pool.query(
    `UPDATE assegnazioni_corso
        SET stato = 'Completato', data_completamento = current_date
      WHERE assegnazione_id = $1
        AND stato = 'Assegnato'
        AND data_scadenza >= current_date
        AND data_assegnazione <= current_date`,
    [id]
  );
  return rowCount > 0;
}

export async function annullaSeAperta(id) {
  const { rowCount } = await pool.query(
    `UPDATE assegnazioni_corso
        SET stato = 'Annullato'
      WHERE assegnazione_id = $1 AND stato = 'Assegnato'`,
    [id]
  );
  return rowCount > 0;
}

export async function elimina(id) {
  const { rowCount } = await pool.query(
    'DELETE FROM assegnazioni_corso WHERE assegnazione_id = $1',
    [id]
  );
  return rowCount > 0;
}
