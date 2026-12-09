const saluto = document.querySelector('#saluto');
const elenco = document.querySelector('#elenco');
const form = document.querySelector('#form-assegnazione');
const formFiltri = document.querySelector('#form-filtri');
const titoloForm = document.querySelector('#titolo-form');
const campiModifica = document.querySelector('#campi-modifica');
const sceltaDipendenti = document.querySelector('#scelta-dipendenti');
const sceltaDipendente = document.querySelector('#scelta-dipendente');
const elencoDipendenti = document.querySelector('#elenco-dipendenti');
const pulsanteInvia = document.querySelector('#invia');
const pulsanteAnnulla = document.querySelector('#annulla');

const classiStato = {
  'Assegnato': 'assegnato',
  'Completato': 'completato',
  'Scaduto': 'scaduto',
  'Annullato': 'annullato',
};

let idInModifica = null;
let corsi = [];

function mostraAssegnazione(assegnazione) {
  const corso = assegnazione.corso;
  const dipendente = assegnazione.dipendente;

  const testa = document.createElement('div');
  testa.className = 'testa';
  testa.append(
    creaMeta(corso.categoria.nome, corso.durataOre, corso.obbligatorio),
    creaStato(assegnazione.stato, classiStato[assegnazione.stato])
  );

  const persona = creaElemento('p', `${dipendente.nome} ${dipendente.cognome}`);

  let testoDate = `Assegnato il ${formattaData(assegnazione.dataAssegnazione)} · Scadenza ${formattaData(assegnazione.dataScadenza)}`;
  if (assegnazione.dataCompletamento) {
    testoDate = `${testoDate} · Completato il ${formattaData(assegnazione.dataCompletamento)}`;
  }
  const date = creaElemento('p', testoDate);
  date.className = 'nota';

  const azioni = document.createElement('div');
  azioni.className = 'azioni';
  azioni.append(creaPulsante('Modifica', 'tenue', () => avviaModifica(assegnazione)));
  if (assegnazione.stato === 'Assegnato' || assegnazione.stato === 'Scaduto') {
    azioni.append(creaPulsante('Annulla', 'secondario', () => annullaAssegnazione(assegnazione)));
  }
  azioni.append(creaPulsante('Elimina', 'pericolo', () => eliminaAssegnazione(assegnazione)));

  const riga = document.createElement('li');
  riga.append(testa, creaElemento('h3', corso.titolo), persona, date, azioni);
  elenco.append(riga);
}

function aggiungiOpzione(select, valore, testo) {
  const opzione = creaElemento('option', testo);
  opzione.value = valore;
  select.append(opzione);
}

function avviaModifica(assegnazione) {
  idInModifica = assegnazione.id;

  // Un corso non attivo non è nell'elenco del form: lo aggiungo solo per questa assegnazione
  if (!assegnazione.corso.attivo) {
    aggiungiOpzione(form.corso, assegnazione.corso.id, `${assegnazione.corso.titolo} (non attivo)`);
  }

  form.dipendente.value = assegnazione.dipendente.id;
  form.corso.value = assegnazione.corso.id;
  form.dataAssegnazione.value = assegnazione.dataAssegnazione;
  form.dataScadenza.value = assegnazione.dataScadenza;
  form.dataCompletamento.value = assegnazione.dataCompletamento || '';

  // Scaduto è calcolato: nel database l'assegnazione è ancora Assegnato
  if (assegnazione.stato === 'Scaduto') {
    form.stato.value = 'Assegnato';
  } else {
    form.stato.value = assegnazione.stato;
  }

  titoloForm.textContent = 'Modifica assegnazione';
  pulsanteInvia.textContent = 'Salva modifiche';
  pulsanteAnnulla.hidden = false;
  campiModifica.hidden = false;
  sceltaDipendenti.hidden = true;
  sceltaDipendente.hidden = false;
  form.dipendente.focus();
}

function annullaModifica() {
  idInModifica = null;
  form.reset();
  caricaCorsiAttivi();

  titoloForm.textContent = 'Nuova assegnazione';
  pulsanteInvia.textContent = 'Assegna corso';
  pulsanteAnnulla.hidden = true;
  campiModifica.hidden = true;
  sceltaDipendenti.hidden = false;
  sceltaDipendente.hidden = true;
}

function aggiungiSpunta(dipendente) {
  const casella = document.createElement('input');
  casella.type = 'checkbox';
  casella.value = dipendente.id;

  const etichetta = document.createElement('label');
  etichetta.className = 'spunta';
  etichetta.append(casella, `${dipendente.cognome} ${dipendente.nome}`);
  elencoDipendenti.append(etichetta);
}

function caricaCorsiAttivi() {
  form.corso.length = 1;
  corsi.forEach((corso) => {
    if (corso.attivo) {
      aggiungiOpzione(form.corso, corso.id, corso.titolo);
    }
  });
}

function leggiFiltri() {
  const parametri = new URLSearchParams();
  const nomi = ['dipendenteId', 'corsoId', 'categoriaId', 'stato'];
  nomi.forEach((nome) => {
    if (formFiltri[nome].value) {
      parametri.set(nome, formFiltri[nome].value);
    }
  });
  return parametri.toString();
}

async function caricaAssegnazioni() {
  const risposta = await chiamaApi('GET', `/api/assegnazioni-corsi?${leggiFiltri()}`);
  elenco.replaceChildren();
  if (!risposta.ok) {
    mostraErrore(risposta);
    return;
  }

  if (risposta.corpo.length === 0) {
    mostraMessaggio('Nessuna assegnazione corrisponde ai filtri', '');
    return;
  }

  mostraMessaggio('', '');
  risposta.corpo.forEach(mostraAssegnazione);
}

async function eseguiAzione(metodo, percorso, conferma, idAssegnazione) {
  try {
    const risposta = await chiamaApi(metodo, percorso);
    if (risposta.stato === 401) {
      esci();
      return;
    }

    if (risposta.ok) {
      mostraEsito(conferma, 'successo');
      if (idAssegnazione === idInModifica) {
        annullaModifica();
      }
    } else {
      mostraEsito(risposta.corpo.errore, 'errore');
    }
    await caricaAssegnazioni();
  } catch (err) {
    mostraEsito('Impossibile contattare il server', 'errore');
  }
}

function annullaAssegnazione(assegnazione) {
  if (!confirm(`Annullare l'assegnazione di "${assegnazione.corso.titolo}"?`)) {
    return;
  }
  eseguiAzione('PUT', `/api/assegnazioni-corsi/${assegnazione.id}/annulla`, 'Assegnazione annullata', assegnazione.id);
}

function eliminaAssegnazione(assegnazione) {
  if (!confirm(`Eliminare l'assegnazione di "${assegnazione.corso.titolo}"? L'operazione non si può annullare.`)) {
    return;
  }
  eseguiAzione('DELETE', `/api/assegnazioni-corsi/${assegnazione.id}`, 'Assegnazione eliminata', assegnazione.id);
}

async function inviaAssegnazione(evento) {
  evento.preventDefault();

  const dati = {
    corsoId: Number(form.corso.value),
    dataAssegnazione: form.dataAssegnazione.value,
    dataScadenza: form.dataScadenza.value,
  };

  if (dati.dataScadenza < dati.dataAssegnazione) {
    mostraEsito('La data di scadenza non può precedere la data di assegnazione', 'errore');
    return;
  }

  let metodo = 'POST';
  let percorso = '/api/assegnazioni-corsi';
  let conferma = 'Corso assegnato';

  if (!idInModifica) {
    const spuntati = elencoDipendenti.querySelectorAll('input:checked');
    if (spuntati.length === 0) {
      mostraEsito('Scegli almeno un dipendente', 'errore');
      return;
    }
    dati.dipendentiId = [];
    spuntati.forEach((casella) => {
      dati.dipendentiId.push(Number(casella.value));
    });
    if (spuntati.length > 1) {
      conferma = `Corso assegnato a ${spuntati.length} dipendenti`;
    }
  } else {
    metodo = 'PUT';
    percorso = `/api/assegnazioni-corsi/${idInModifica}`;
    conferma = 'Modifiche salvate';
    dati.dipendenteId = Number(form.dipendente.value);
    dati.stato = form.stato.value;
    if (dati.stato === 'Completato') {
      dati.dataCompletamento = form.dataCompletamento.value;
    }
  }

  pulsanteInvia.disabled = true;

  try {
    const risposta = await chiamaApi(metodo, percorso, dati);
    if (risposta.stato === 401) {
      esci();
      return;
    }
    if (!risposta.ok) {
      if (risposta.stato === 404) {
        annullaModifica();
        await caricaAssegnazioni();
      }
      mostraEsito(risposta.corpo.errore, 'errore');
      return;
    }

    annullaModifica();
    mostraEsito(conferma, 'successo');
    await caricaAssegnazioni();
  } catch (err) {
    mostraEsito('Impossibile contattare il server', 'errore');
  } finally {
    pulsanteInvia.disabled = false;
  }
}

async function caricaPagina() {
  saluto.textContent = '';
  elenco.replaceChildren();
  formFiltri.reset();
  form.dipendente.length = 1;
  elencoDipendenti.replaceChildren();
  formFiltri.dipendenteId.length = 1;
  formFiltri.corsoId.length = 1;
  formFiltri.categoriaId.length = 1;
  corsi = [];
  annullaModifica();

  if (!sessionStorage.getItem('token')) {
    esci();
    return;
  }

  mostraMessaggio('Caricamento...', '');

  try {
    const profilo = await chiamaApi('GET', '/api/utenti/me');
    if (!profilo.ok) {
      mostraErrore(profilo);
      return;
    }
    if (profilo.corpo.ruolo !== 'Referente') {
      location.href = 'dipendente.html';
      return;
    }
    saluto.textContent = `Ciao, ${profilo.corpo.nome} ${profilo.corpo.cognome}`;

    const dipendenti = await chiamaApi('GET', '/api/utenti/dipendenti');
    if (!dipendenti.ok) {
      mostraErrore(dipendenti);
      return;
    }
    dipendenti.corpo.forEach((dipendente) => {
      const nome = `${dipendente.cognome} ${dipendente.nome}`;
      aggiungiOpzione(form.dipendente, dipendente.id, nome);
      aggiungiOpzione(formFiltri.dipendenteId, dipendente.id, nome);
      aggiungiSpunta(dipendente);
    });

    const risposta = await chiamaApi('GET', '/api/corsi');
    if (!risposta.ok) {
      mostraErrore(risposta);
      return;
    }
    corsi = risposta.corpo;
    corsi.forEach((corso) => {
      aggiungiOpzione(formFiltri.corsoId, corso.id, corso.titolo);
    });
    caricaCorsiAttivi();

    const categorie = await chiamaApi('GET', '/api/categorie');
    if (!categorie.ok) {
      mostraErrore(categorie);
      return;
    }
    categorie.corpo.forEach((categoria) => {
      aggiungiOpzione(formFiltri.categoriaId, categoria.id, categoria.nome);
    });

    await caricaAssegnazioni();
  } catch (err) {
    mostraMessaggio('Impossibile contattare il server', 'errore');
  }
}

formFiltri.addEventListener('change', async () => {
  try {
    await caricaAssegnazioni();
  } catch (err) {
    mostraMessaggio('Impossibile contattare il server', 'errore');
  }
});

form.addEventListener('submit', inviaAssegnazione);
pulsanteAnnulla.addEventListener('click', annullaModifica);
document.querySelector('#esci').addEventListener('click', esci);
window.addEventListener('pageshow', caricaPagina);
