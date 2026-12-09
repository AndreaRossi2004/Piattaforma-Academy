const saluto = document.querySelector('#saluto');
const formFiltri = document.querySelector('#form-filtri');
const totali = document.querySelector('#totali');
const tabella = document.querySelector('#tabella');
const righe = document.querySelector('#righe');

const nomiMesi = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno',
  'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];

// Da "2026-07" a "luglio 2026"
function formattaMese(mese) {
  const anno = mese.slice(0, 4);
  const numero = Number(mese.slice(5, 7));
  return `${nomiMesi[numero - 1]} ${anno}`;
}

function formattaPercentuale(valore) {
  return `${valore.toString().replace('.', ',')}%`;
}

function calcolaPercentuale(completati, assegnati) {
  if (assegnati === 0) {
    return 0;
  }
  return Math.round((completati / assegnati) * 10000) / 100;
}

function aggiungiOpzione(select, valore, testo) {
  const opzione = creaElemento('option', testo);
  opzione.value = valore;
  select.append(opzione);
}

function aggiungiTotale(numero, testo) {
  const voce = document.createElement('li');
  voce.append(creaElemento('strong', numero), creaElemento('span', testo));
  totali.append(voce);
}

function mostraTotali(statistiche) {
  let assegnati = 0;
  let completati = 0;
  statistiche.forEach((riga) => {
    assegnati = assegnati + riga.numeroAssegnazioni;
    completati = completati + riga.numeroCompletamenti;
  });

  totali.replaceChildren();
  aggiungiTotale(assegnati, 'assegnati');
  aggiungiTotale(completati, 'completati');
  aggiungiTotale(formattaPercentuale(calcolaPercentuale(completati, assegnati)), 'completamento');
}

function mostraRiga(riga) {
  const tr = document.createElement('tr');
  tr.append(
    creaElemento('td', formattaMese(riga.mese)),
    creaElemento('td', riga.categoria),
    creaElemento('td', riga.numeroAssegnazioni),
    creaElemento('td', riga.numeroCompletamenti),
    creaElemento('td', formattaPercentuale(riga.percentualeCompletamento))
  );
  righe.append(tr);
}

function leggiFiltri() {
  const parametri = new URLSearchParams();
  const nomi = ['mese', 'categoriaId', 'dipendenteId'];
  nomi.forEach((nome) => {
    if (formFiltri[nome].value) {
      parametri.set(nome, formFiltri[nome].value);
    }
  });
  return parametri.toString();
}

async function caricaStatistiche() {
  const risposta = await chiamaApi('GET', `/api/statistiche/academy?${leggiFiltri()}`);
  righe.replaceChildren();
  totali.replaceChildren();
  tabella.hidden = true;
  if (!risposta.ok) {
    mostraErrore(risposta);
    return;
  }

  if (risposta.corpo.length === 0) {
    mostraMessaggio('Nessun dato per i filtri scelti', '');
    return;
  }

  mostraMessaggio('', '');
  mostraTotali(risposta.corpo);
  risposta.corpo.forEach(mostraRiga);
  tabella.hidden = false;
}

async function caricaPagina() {
  saluto.textContent = '';
  righe.replaceChildren();
  totali.replaceChildren();
  tabella.hidden = true;
  formFiltri.reset();
  formFiltri.categoriaId.length = 1;
  formFiltri.dipendenteId.length = 1;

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
    categorie.corpo.forEach((categoria) => {
      aggiungiOpzione(formFiltri.categoriaId, categoria.id, categoria.nome);
    });

    const dipendenti = await chiamaApi('GET', '/api/utenti/dipendenti');
    if (!dipendenti.ok) {
      mostraErrore(dipendenti);
      return;
    }
    dipendenti.corpo.forEach((dipendente) => {
      aggiungiOpzione(formFiltri.dipendenteId, dipendente.id, `${dipendente.cognome} ${dipendente.nome}`);
    });

    await caricaStatistiche();
  } catch (err) {
    mostraMessaggio('Impossibile contattare il server', 'errore');
  }
}

formFiltri.addEventListener('change', async () => {
  try {
    await caricaStatistiche();
  } catch (err) {
    mostraMessaggio('Impossibile contattare il server', 'errore');
  }
});

document.querySelector('#esci').addEventListener('click', esci);
window.addEventListener('pageshow', caricaPagina);
