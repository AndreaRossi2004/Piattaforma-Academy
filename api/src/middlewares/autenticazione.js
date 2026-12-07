import { verificaToken } from '../utils/token.js';

export function autentica(req, res, next) {
  const intestazione = req.get('Authorization');

  if (!intestazione) {
    res.set('WWW-Authenticate', 'Bearer');
    return res.status(401).json({ errore: 'Token mancante' });
  }

  const parti = intestazione.split(' ');
  const schema = parti[0];
  const token = parti[1];

  if (schema !== 'Bearer' || !token) {
    res.set('WWW-Authenticate', 'Bearer');
    return res.status(401).json({ errore: 'Token mancante' });
  }

  try {
    const payload = verificaToken(token);
    req.utente = {
      id: Number(payload.sub),
      ruolo: payload.ruolo
    };
    next();
  } catch (err) {
    res.set('WWW-Authenticate', 'Bearer');
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ errore: 'Token scaduto' });
    }
    return res.status(401).json({ errore: 'Token non valido' });
  }
}

export function soloReferenti(req, res, next) {
  if (req.utente.ruolo !== 'Referente') {
    return res.status(403).json({ errore: 'Operazione riservata ai referenti Academy' });
  }
  next();
}

export function soloDipendenti(req, res, next) {
  if (req.utente.ruolo !== 'Dipendente') {
    return res.status(403).json({ errore: 'Operazione riservata ai dipendenti' });
  }
  next();
}
