const messaggio = document.querySelector('#messaggio');
const esito = document.querySelector('#esito');

let timerEsito = null;

function mostraMessaggio(testo, tipo) {
  messaggio.textContent = testo;
  messaggio.className = tipo;
}

function mostraEsito(testo, tipo) {
  esito.textContent = testo;
  esito.className = `notifica ${tipo}`;
  clearTimeout(timerEsito);
  timerEsito = setTimeout(() => {
    esito.textContent = '';
  }, 3000);
}

function formattaOre(ore) {
  if (ore === 1) {
    return '1 ora';
  }
  return `${ore} ore`;
}

function creaStato(testo, classe) {
  const stato = creaElemento('span', testo);
  stato.className = `stato ${classe}`;
  return stato;
}

function creaMeta(categoria, ore, obbligatorio) {
  const meta = creaElemento('p', `${categoria} · ${formattaOre(ore)}`);
  meta.className = 'meta';
  if (obbligatorio) {
    meta.append(' · ', creaEtichetta('Obbligatorio', 'obbligatorio'));
  }
  return meta;
}

function creaEtichetta(testo, classe) {
  const etichetta = creaElemento('span', testo);
  etichetta.className = `etichetta ${classe}`;
  return etichetta;
}

async function inviaDati(percorso, dati) {
  const risposta = await fetch(percorso, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(dati),
  });
  const corpo = await risposta.json();

  return { ok: risposta.ok, corpo: corpo };
}

function esci() {
  sessionStorage.removeItem('token');
  location.href = 'index.html';
}

async function chiamaApi(metodo, percorso, dati) {
  const token = sessionStorage.getItem('token');
  const opzioni = {
    method: metodo,
    headers: { Authorization: `Bearer ${token}` },
  };

  if (dati) {
    opzioni.headers['Content-Type'] = 'application/json';
    opzioni.body = JSON.stringify(dati);
  }

  const risposta = await fetch(percorso, opzioni);

  let corpo = null;
  if (risposta.status !== 204) {
    corpo = await risposta.json();
  }

  return { stato: risposta.status, ok: risposta.ok, corpo: corpo };
}

function mostraErrore(risposta) {
  if (risposta.stato === 401) {
    esci();
  } else {
    mostraMessaggio(risposta.corpo.errore, 'errore');
  }
}

function formattaData(data) {
  const parti = data.split('-');
  return `${parti[2]}/${parti[1]}/${parti[0]}`;
}

function creaElemento(tag, testo) {
  const elemento = document.createElement(tag);
  elemento.textContent = testo;
  return elemento;
}

function creaPulsante(testo, classe, azione) {
  const pulsante = creaElemento('button', testo);
  pulsante.type = 'button';
  pulsante.className = classe;
  pulsante.addEventListener('click', azione);
  return pulsante;
}
