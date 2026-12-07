import * as utentiService from '../services/utentiService.js';

export async function registra(req, res) {
  const dati = req.body ?? {};
  const utente = await utentiService.registra(dati);
  res.status(201).json(utente);
}

export async function login(req, res) {
  const credenziali = req.body ?? {};
  const risultato = await utentiService.login(credenziali);
  res.json(risultato);
}

export async function profilo(req, res) {
  const utente = await utentiService.profilo(req.utente.id);
  res.json(utente);
}

export async function dipendenti(req, res) {
  const utenti = await utentiService.dipendenti();
  res.json(utenti);
}
