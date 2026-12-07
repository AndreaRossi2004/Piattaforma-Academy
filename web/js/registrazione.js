const form = document.querySelector('#form-registrazione');

form.addEventListener('submit', async (evento) => {
  evento.preventDefault();
  mostraMessaggio('', '');

  const dati = {
    nome: form.nome.value,
    cognome: form.cognome.value,
    email: form.email.value,
    password: form.password.value,
  };

  try {
    const risposta = await inviaDati('/api/utenti/register', dati);

    if (!risposta.ok) {
      mostraMessaggio(risposta.corpo.errore, 'errore');
      return;
    }

    location.href = 'index.html?registrato';
  } catch (err) {
    mostraMessaggio('Impossibile contattare il server', 'errore');
  }
});
