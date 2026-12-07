const saluto = document.querySelector('#saluto');
const riepilogo = document.querySelector('#riepilogo');
const elenco = document.querySelector('#elenco');
const formFiltri = document.querySelector('#form-filtri');

const classiStato = {
  'Assegnato': 'assegnato',
  'Completato': 'completato',
  'Scaduto': 'scaduto',
  'Annullato': 'annullato',
};

function testoStato(assegnazione) {
  const scadenza = formattaData(assegnazione.dataScadenza);
  if (assegnazione.stato === 'Assegnato') {
    return `Entro il ${scadenza}`;
  }
  if (assegnazione.stato === 'Scaduto') {
    return `Scaduto il ${scadenza}`;
  }
  if (assegnazione.stato === 'Completato') {
    return `Completato il ${formattaData(assegnazione.dataCompletamento)}`;
  }
  return assegnazione.stato;
}

function mostraAssegnazione(assegnazione) {
  const corso = assegnazione.corso;

  const testa = document.createElement('div');
  testa.className = 'testa';
  testa.append(
    creaMeta(corso.categoria.nome, corso.durataOre, corso.obbligatorio),
    creaStato(testoStato(assegnazione), classiStato[assegnazione.stato])
  );

  const date = creaElemento(
    'p',
    `Assegnato il ${formattaData(assegnazione.dataAssegnazione)} · Scadenza ${formattaData(assegnazione.dataScadenza)}`
  );
  date.className = 'nota';

  const riga = document.createElement('li');
  if (assegnazione.stato === 'Completato' || assegnazione.stato === 'Annullato') {
    riga.className = 'spenta';
  }
  riga.append(testa, creaElemento('h3', corso.titolo), date);

  const dettaglio = document.createElement('details');
  dettaglio.append(
    creaElemento('summary', 'Dettagli del corso'),
    creaElemento('p', corso.descrizione || 'Nessuna descrizione')
  );
  riga.append(dettaglio);

  if (assegnazione.stato === 'Assegnato') {
    const azioni = document.createElement('div');
    azioni.className = 'azioni';
    azioni.append(creaPulsante('Segna come completato', '', (evento) => completa(assegnazione, evento.target)));
    riga.append(azioni);
  }

  elenco.append(riga);
}

function mostraRiepilogo(assegnazioni) {
  riepilogo.replaceChildren();
  const conteggi = { 'Assegnato': 0, 'Scaduto': 0, 'Completato': 0 };
  assegnazioni.forEach((assegnazione) => {
    if (assegnazione.stato in conteggi) {
      conteggi[assegnazione.stato]++;
    }
  });

  const voci = [
    ['da completare', conteggi['Assegnato'], 'assegnato'],
    ['scaduti', conteggi['Scaduto'], 'scaduto'],
    ['completati', conteggi['Completato'], 'completato'],
  ];
  voci.forEach(([testo, numero, classe]) => {
    const voce = document.createElement('li');
    voce.className = classe;
    voce.append(creaElemento('strong', numero), creaElemento('span', testo));
    riepilogo.append(voce);
  });

  const prossima = assegnazioni.find((assegnazione) => assegnazione.stato === 'Assegnato');
  if (prossima) {
    const voce = creaElemento('li', `Prossima scadenza: ${prossima.corso.titolo}, entro il ${formattaData(prossima.dataScadenza)}`);
    voce.className = 'prossima';
    riepilogo.append(voce);
  }
}

function leggiFiltri() {
  const parametri = new URLSearchParams();
  ['stato', 'categoriaId', 'scadenzaEntro'].forEach((nome) => {
    if (formFiltri[nome].value) {
      parametri.set(nome, formFiltri[nome].value);
    }
  });
  return parametri.toString();
}

async function caricaAssegnazioni() {
  elenco.replaceChildren();

  const risposta = await chiamaApi('GET', `/api/assegnazioni-corsi?${leggiFiltri()}`);
  if (!risposta.ok) {
    mostraErrore(risposta);
    return;
  }

  if (risposta.corpo.length === 0) {
    mostraMessaggio('Nessun corso corrisponde ai filtri', '');
    return;
  }

  mostraMessaggio('', '');
  risposta.corpo.forEach(mostraAssegnazione);
}

async function caricaRiepilogo() {
  const risposta = await chiamaApi('GET', '/api/assegnazioni-corsi');
  if (!risposta.ok) {
    mostraErrore(risposta);
    return;
  }
  mostraRiepilogo(risposta.corpo);
}

async function completa(assegnazione, pulsante) {
  if (!confirm(`Confermi di aver completato "${assegnazione.corso.titolo}"?`)) {
    return;
  }

  pulsante.disabled = true;

  try {
    const risposta = await chiamaApi('PUT', `/api/assegnazioni-corsi/${assegnazione.id}/completa`);
    if (risposta.stato === 401) {
      esci();
      return;
    }

    if (risposta.ok) {
      mostraEsito('Corso segnato come completato', 'successo');
    } else {
      mostraEsito(risposta.corpo.errore, 'errore');
    }
    await caricaRiepilogo();
    await caricaAssegnazioni();
  } catch (err) {
    mostraEsito('Impossibile contattare il server', 'errore');
    pulsante.disabled = false;
  }
}

function mostraCategoria(categoria) {
  const opzione = creaElemento('option', categoria.nome);
  opzione.value = categoria.id;
  formFiltri.categoriaId.append(opzione);
}

async function caricaPagina() {
  saluto.textContent = '';
  riepilogo.replaceChildren();
  elenco.replaceChildren();
  formFiltri.reset();
  formFiltri.categoriaId.length = 1;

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
    if (profilo.corpo.ruolo === 'Referente') {
      location.href = 'referente.html';
      return;
    }
    saluto.textContent = `Ciao, ${profilo.corpo.nome} ${profilo.corpo.cognome}`;

    const categorie = await chiamaApi('GET', '/api/categorie');
    if (!categorie.ok) {
      mostraErrore(categorie);
      return;
    }
    categorie.corpo.forEach(mostraCategoria);

    await caricaRiepilogo();
    await caricaAssegnazioni();
  } catch (err) {
    mostraMessaggio('Impossibile contattare il server', 'errore');
  }
}

formFiltri.addEventListener('submit', async (evento) => {
  evento.preventDefault();
  try {
    await caricaAssegnazioni();
  } catch (err) {
    mostraMessaggio('Impossibile contattare il server', 'errore');
  }
});

document.querySelector('#mostra-tutto').addEventListener('click', async () => {
  formFiltri.reset();
  try {
    await caricaAssegnazioni();
  } catch (err) {
    mostraMessaggio('Impossibile contattare il server', 'errore');
  }
});

document.querySelector('#esci').addEventListener('click', esci);
window.addEventListener('pageshow', caricaPagina);
