import { pool } from '../config/db.js';

// Le assegnazioni annullate non contano: non sono corsi da fare
export async function riepilogo({ mese, categoriaId, dipendenteId }) {
  const { rows } = await pool.query(
    `SELECT to_char(a.data_assegnazione, 'YYYY-MM') AS mese,
            k.nome AS categoria,
            COUNT(*)::int AS assegnati,
            SUM(CASE WHEN a.stato = 'Completato' THEN 1 ELSE 0 END)::int AS completati
       FROM assegnazioni_corso a
       JOIN corsi c ON c.corso_id = a.corso_id
       JOIN categorie_corso k ON k.categoria_id = c.categoria_id
      WHERE a.stato <> 'Annullato'
        AND ($1::text IS NULL OR to_char(a.data_assegnazione, 'YYYY-MM') = $1)
        AND ($2::int IS NULL OR c.categoria_id = $2)
        AND ($3::int IS NULL OR a.dipendente_id = $3)
      GROUP BY to_char(a.data_assegnazione, 'YYYY-MM'), k.nome
      ORDER BY mese DESC, categoria`,
    [mese, categoriaId, dipendenteId]
  );
  return rows;
}
