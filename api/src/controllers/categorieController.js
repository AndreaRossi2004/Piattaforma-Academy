import * as categorieService from '../services/categorieService.js';

export async function elenco(req, res) {
  const categorie = await categorieService.elenco();
  res.json(categorie);
}
