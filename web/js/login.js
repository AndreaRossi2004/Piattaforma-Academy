const form = document.querySelector('#form-login');

if (location.search === '?registrato') {
  mostraMessaggio('Registrazione completata, ora puoi accedere', 'successo');
}

form.addEventListener('submit', async (evento) => {
  evento.preventDefault();
  mostraMessaggio('', '');

  const dati = {
    email: form.email.value,
    password: form.password.value,
  };

  try {
    const risposta = await inviaDati('/api/utenti/login', dati);

    if (!risposta.ok) {
      mostraMessaggio(risposta.corpo.errore, 'errore');
      return;
    }

    sessionStorage.setItem('token', risposta.corpo.token);

    if (risposta.corpo.utente.ruolo === 'Referente') {
      location.href = 'referente.html';
    } else {
      location.href = 'dipendente.html';
    }
  } catch (err) {
    mostraMessaggio('Impossibile contattare il server', 'errore');
  }
});
