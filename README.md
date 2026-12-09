# Academy aziendale

Applicazione web full stack per gestire i **percorsi formativi interni** di un'azienda.
I referenti Academy gestiscono il catalogo dei corsi e li assegnano ai dipendenti; i dipendenti consultano i propri corsi e li segnano come completati.

La traccia completa è in [`Prova_03_Academy_Aziendale_Percorsi_Formativi_Interni.md`](Prova_03_Academy_Aziendale_Percorsi_Formativi_Interni.md).
Il progetto riusa l'infrastruttura e l'architettura di `app-permessi-v3`.

## Struttura

```
Piattaforma-Academy/
├── docker-compose.yml     PostgreSQL + pgAdmin per lo sviluppo (porte 5433 e 5051)
├── .env.example           variabili per docker compose, da copiare in .env
├── api/                   backend: REST API con Express 5 e driver pg
│   ├── server.js
│   ├── src/               config, routes, controllers, services, repositories, middlewares, utils
│   └── http/academy.http  richieste di prova per l'estensione REST Client
├── db/
│   ├── schema.sql         tabelle e vincoli
│   ├── seed.sql           dati di test
│   └── account-di-prova.md email e password degli account del seed
└── web/                   frontend CSR in HTML, CSS e JavaScript, senza framework
    ├── index.html         login
    ├── registrazione.html registrazione (crea sempre un Dipendente)
    ├── dipendente.html    area dipendente: riepilogo, filtri, elenco corsi, completamento
    ├── corsi.html         area referente: catalogo corsi (crea, modifica, disattiva, elimina, filtri)
    ├── assegnazioni.html  area referente: assegnazioni (assegna a uno o più dipendenti, modifica, annulla, elimina, filtri)
    ├── statistiche.html   area referente: riepilogo per mese e categoria
    ├── css/style.css
    └── js/                uno script per pagina, più comune.js con le funzioni condivise
```

## Avvio

Requisiti: Docker Desktop e Node.js 24 o superiore.

```bash
cp .env.example .env          # solo la prima volta, poi compila i valori
docker compose up -d
cd api
cp .env.example .env          # solo la prima volta: DATABASE_URL con la stessa password, JWT_SECRET
npm install
npm run dev
```

L'app si apre su http://localhost:3000, l'API risponde su http://localhost:3000/api, pgAdmin su http://localhost:5051.
Al primo avvio (volume vuoto) PostgreSQL esegue `db/schema.sql` e `db/seed.sql`. Per ripartire da zero: `docker compose down -v` e poi `docker compose up -d` (cancella i dati).

Le porte 5433 e 5051 sono diverse da quelle di `app-permessi`, così i due progetti possono girare insieme.

## Modello dei dati

| Tabella | Contenuto |
|---|---|
| `utenti` | nome, cognome, email unica, hash bcrypt, ruolo `Dipendente` o `Referente` |
| `categorie_corso` | categorie dei corsi (Sicurezza, Informatica, ...) |
| `corsi` | titolo, descrizione, categoria, durata in ore (> 0), obbligatorio, attivo |
| `assegnazioni_corso` | corso, dipendente, data di assegnazione, scadenza, stato, data di completamento |

Nel database lo stato è `Assegnato`, `Completato` o `Annullato`. Lo stato **Scaduto** è calcolato: un'assegnazione `Assegnato` con la scadenza passata viene restituita come `Scaduto`.

Vincoli garantiti anche dal database: scadenza ≥ assegnazione; un corso completato ha la data di completamento, compresa tra assegnazione e scadenza; un corso con assegnazioni non si può eliminare (FK).

## API

Tutte richiedono il token (`Authorization: Bearer ...`), tranne registrazione e login.

| Metodo e percorso | Chi | Note |
|---|---|---|
| `POST /api/utenti/register` | tutti | crea un Dipendente; 409 se l'email esiste |
| `POST /api/utenti/login` | tutti | restituisce il token JWT; 401 se le credenziali sono errate |
| `GET /api/utenti/me` | autenticati | profilo dell'utente collegato |
| `GET /api/utenti/dipendenti` | referenti | elenco dei dipendenti |
| `GET /api/categorie` | autenticati | elenco delle categorie |
| `GET /api/corsi?categoriaId=&attivo=` | referenti | catalogo con filtri |
| `GET /api/corsi/:id` | referenti | dettaglio |
| `POST /api/corsi`, `PUT /api/corsi/:id` | referenti | `{ titolo, descrizione, categoriaId, durataOre, obbligatorio, attivo }` |
| `PUT /api/corsi/:id/disattiva` | referenti | il corso non è più assegnabile |
| `DELETE /api/corsi/:id` | referenti | 409 se ha assegnazioni |
| `GET /api/assegnazioni-corsi?stato=&categoriaId=&corsoId=&dipendenteId=&scadenzaEntro=` | autenticati | il dipendente vede solo le proprie (il filtro `dipendenteId` vale solo per i referenti) |
| `GET /api/assegnazioni-corsi/:id` | autenticati | 404 se è di un altro dipendente |
| `POST /api/assegnazioni-corsi` | referenti | `{ corsoId, dipendentiId: [..], dataAssegnazione, dataScadenza }`: crea un'assegnazione per ogni dipendente, tutte o nessuna; 409 se il corso non è attivo |
| `PUT /api/assegnazioni-corsi/:id` | referenti | `{ corsoId, dipendenteId, dataAssegnazione, dataScadenza, stato, dataCompletamento }` |
| `PUT /api/assegnazioni-corsi/:id/completa` | dipendenti | solo le proprie, solo se `Assegnato` e non scadute |
| `PUT /api/assegnazioni-corsi/:id/annulla` | referenti | solo se `Assegnato` (anche scaduta) |
| `DELETE /api/assegnazioni-corsi/:id` | referenti | |
| `GET /api/statistiche/academy?mese=&categoriaId=&dipendenteId=` | referenti | assegnati, completati e percentuale per mese e categoria; `mese` nel formato `AAAA-MM` |

Per provarle: [`api/http/academy.http`](api/http/academy.http) con l'estensione **REST Client** di VS Code.

### Statistiche

Il mese è quello della data di assegnazione. Le assegnazioni annullate non vengono contate, perché non sono corsi da fare: le scadute invece sì, come non completate. La percentuale è `completati / assegnati × 100`, arrotondata a due decimali.

Esempio di risposta:

```json
[
  { "mese": "2026-07", "categoria": "Sicurezza", "numeroAssegnazioni": 8, "numeroCompletamenti": 7, "percentualeCompletamento": 87.5 }
]
```

## Dati di test

Azienda fittizia **Meccanica Nord**: una referente e otto dipendenti, 13 corsi, 44 assegnazioni in tutti gli stati. Credenziali in [`db/account-di-prova.md`](db/account-di-prova.md).

## Stato del progetto

- [x] Docker, schema, seed e account di prova
- [x] Registrazione, login, profilo, elenco dipendenti
- [x] API categorie, corsi (CRUD, disattivazione, filtri), assegnazioni (CRUD, completa, annulla, filtri) e statistiche
- [x] File `.http` per il test dell'API
- [x] Frontend: login, registrazione, area dipendente
- [x] Frontend referente: catalogo corsi con filtri per categoria e stato, creazione, modifica, disattivazione ed eliminazione
- [x] Frontend referente: assegnazioni (elenco con filtri, assegnazione, modifica, annullamento, eliminazione)
- [x] Frontend referente: statistiche per mese e categoria con filtri per mese, categoria e dipendente
- [ ] Deployment (facoltativo)
