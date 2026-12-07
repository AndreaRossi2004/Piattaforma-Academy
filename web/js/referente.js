const saluto = document.querySelector('#saluto');
const elenco = document.querySelector('#elenco');
const form = document.querySelector('#form-corso');
const formFiltri = document.querySelector('#form-filtri');
const titoloForm = document.querySelector('#titolo-form');
const pulsanteInvia = document.querySelector('#invia');
const pulsanteAnnulla = document.querySelector('#annulla');

let idInModifica = null;

function mostraCorso(corso) {
  let statoCorso = creaEtichetta('Non attivo', 'annullato');
  if (corso.attivo) {
    statoCorso = creaEtichetta('Attivo', 'completato');
  }

  const testa = document.createElement('div');
  testa.className = 'testa';
  testa.append(creaElemento('h3', corso.titolo), statoCorso);

  const dettagli = document.createElement('p');
  dettagli.append(creaEtichetta(corso.categoria.nome, 'categoria'), ` ${formattaOre(corso.durataOre)}`);
  if (corso.obbligatorio) {
    dettagli.append(' · ', creaEtichetta('Obbligatorio', 'obbligatorio'));
  }

  const descrizione = creaElemento('p', corso.descrizione || 'Nessuna descrizione');
  descrizione.className = 'nota';

  const azioni = document.createElement('div');
  azioni.className = 'azioni';
  azioni.append(creaPulsante('Modifica', 'tenue', () => avviaModifica(corso)));
  if (corso.attivo) {
    azioni.append(creaPulsante('Disattiva', 'secondario', () => disattivaCorso(corso)));
  }
  azioni.append(creaPulsante('Elimina', 'pericolo', () => eliminaCorso(corso)));

  const riga = document.createElement('li');
  riga.append(testa, dettagli, descrizione, azioni);
  elenco.append(riga);
}

function avviaModifica(corso) {
  idInModifica = corso.id;
  form.titolo.value = corso.titolo;
  form.categoria.value = corso.categoria.id;
  form.durataOre.value = corso.durataOre;
  form.descrizione.value = corso.descrizione || '';
  form.obbligatorio.checked = corso.obbligatorio;
  form.attivo.checked = corso.attivo;

  titoloForm.textContent = 'Modifica corso';
  pulsanteInvia.textContent = 'Salva modifiche';
  pulsanteAnnulla.hidden = false;
  form.titolo.focus();
}

function annullaModifica() {
  idInModifica = null;
  form.reset();

  titoloForm.textContent = 'Nuovo corso';
  pulsanteInvia.textContent = 'Crea corso';
  pulsanteAnnulla.hidden = true;
}

function leggiFiltri() {
  const parametri = new URLSearchParams();
  if (formFiltri.categoriaId.value) {
    parametri.set('categoriaId', formFiltri.categoriaId.value);
  }
  if (formFiltri.attivo.value) {
    parametri.set('attivo', formFiltri.attivo.value);
  }
  return parametri.toString();
}

async function caricaCorsi() {
  elenco.replaceChildren();

  const risposta = await chiamaApi('GET', `/api/corsi?${leggiFiltri()}`);
  if (!risposta.ok) {
    mostraErrore(risposta);
    return;
  }

  if (risposta.corpo.length === 0) {
    mostraMessaggio('Nessun corso corrisponde ai filtri', '');
    return;
  }

  mostraMessaggio('', '');
  risposta.corpo.forEach(mostraCorso);
}

async function eseguiAzione(metodo, percorso, conferma, idCorso) {
  try {
    const risposta = await chiamaApi(metodo, percorso);
    if (risposta.stato === 401) {
      esci();
      return;
    }

    if (risposta.ok) {
      mostraEsito(conferma, 'successo');
      if (metodo === 'DELETE' && idCorso === idInModifica) {
        annullaModifica();
      }
    } else {
      mostraEsito(risposta.corpo.errore, 'errore');
    }
    await caricaCorsi();
  } catch (err) {
    mostraEsito('Impossibile contattare il server', 'errore');
  }
}

function disattivaCorso(corso) {
  if (!confirm(`Disattivare "${corso.titolo}"? Non si potrà più assegnare.`)) {
    return;
  }
  eseguiAzione('PUT', `/api/corsi/${corso.id}/disattiva`, 'Corso disattivato', corso.id);
}

function eliminaCorso(corso) {
  if (!confirm(`Eliminare "${corso.titolo}"? L'operazione non si può annullare.`)) {
    return;
  }
  eseguiAzione('DELETE', `/api/corsi/${corso.id}`, 'Corso eliminato', corso.id);
}

async function inviaCorso(evento) {
  evento.preventDefault();

  const dati = {
    titolo: form.titolo.value,
    categoriaId: Number(form.categoria.value),
    durataOre: Number(form.durataOre.value),
    descrizione: form.descrizione.value,
    obbligatorio: form.obbligatorio.checked,
    attivo: form.attivo.checked,
  };

  if (dati.titolo.trim() === '') {
    mostraEsito('Il titolo è obbligatorio', 'errore');
    return;
  }

  let metodo = 'POST';
  let percorso = '/api/corsi';
  let conferma = 'Corso creato';

  if (idInModifica) {
    metodo = 'PUT';
    percorso = `/api/corsi/${idInModifica}`;
    conferma = 'Modifiche salvate';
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
        await caricaCorsi();
      }
      mostraEsito(risposta.corpo.errore, 'errore');
      return;
    }

    annullaModifica();
    mostraEsito(conferma, 'successo');
    await caricaCorsi();
  } catch (err) {
    mostraEsito('Impossibile contattare il server', 'errore');
  } finally {
    pulsanteInvia.disabled = false;
  }
}

function mostraCategoria(categoria) {
  const opzione = creaElemento('option', categoria.nome);
  opzione.value = categoria.id;
  form.categoria.append(opzione);
  formFiltri.categoriaId.append(opzione.cloneNode(true));
}

async function caricaPagina() {
  saluto.textContent = '';
  elenco.replaceChildren();
  annullaModifica();
  formFiltri.reset();
  form.categoria.length = 1;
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
    if (profilo.corpo.ruolo !== 'Referente') {
      location.href = 'dipendente.html';
      return;
    }
    saluto.textContent = `Ciao, ${profilo.corpo.nome} ${profilo.corpo.cognome}`;

    const categorie = await chiamaApi('GET', '/api/categorie');
    if (!categorie.ok) {
      mostraErrore(categorie);
      return;
    }
    categorie.corpo.forEach(mostraCategoria);

    await caricaCorsi();
  } catch (err) {
    mostraMessaggio('Impossibile contattare il server', 'errore');
  }
}

formFiltri.addEventListener('change', async () => {
  try {
    await caricaCorsi();
  } catch (err) {
    mostraMessaggio('Impossibile contattare il server', 'errore');
  }
});

form.addEventListener('submit', inviaCorso);
pulsanteAnnulla.addEventListener('click', annullaModifica);
document.querySelector('#esci').addEventListener('click', esci);
window.addEventListener('pageshow', caricaPagina);
