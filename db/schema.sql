-- =====================================================================
-- Academy aziendale: gestione di percorsi formativi interni
-- Schema del database, PostgreSQL 17
--
-- Esecuzione (da eseguire in un database dedicato, ad esempio "academy"):
--   psql -U utente_app -d academy -f db/schema.sql
--
-- ATTENZIONE: lo script elimina e ricrea le tabelle, quindi cancella
-- tutti i dati presenti. Serve a poter ripartire da zero durante lo sviluppo.
-- =====================================================================

BEGIN;

DROP TABLE IF EXISTS assegnazioni_corso;
DROP TABLE IF EXISTS corsi;
DROP TABLE IF EXISTS categorie_corso;
DROP TABLE IF EXISTS utenti;

-- ---------------------------------------------------------------------
-- Utenti
-- La password non viene mai salvata in chiaro: si salva solo l'hash bcrypt.
-- ---------------------------------------------------------------------
CREATE TABLE utenti (
    utente_id      INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nome           VARCHAR(50)  NOT NULL CHECK (btrim(nome) <> ''),
    cognome        VARCHAR(50)  NOT NULL CHECK (btrim(cognome) <> ''),
    email          VARCHAR(100) NOT NULL UNIQUE CHECK (position('@' IN email) > 1),
    password_hash  VARCHAR(255) NOT NULL,
    ruolo          VARCHAR(20)  NOT NULL DEFAULT 'Dipendente'
                   CHECK (ruolo IN ('Dipendente', 'Referente')),
    data_creazione TIMESTAMPTZ  NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------
-- Categorie dei corsi (Sicurezza, Informatica, ...)
-- ---------------------------------------------------------------------
CREATE TABLE categorie_corso (
    categoria_id   INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nome           VARCHAR(100) NOT NULL UNIQUE CHECK (btrim(nome) <> '')
);

-- ---------------------------------------------------------------------
-- Catalogo dei corsi
-- Un corso non attivo resta nel catalogo ma non si può assegnare.
-- ---------------------------------------------------------------------
CREATE TABLE corsi (
    corso_id       INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    titolo         VARCHAR(150) NOT NULL CHECK (btrim(titolo) <> ''),
    descrizione    TEXT,
    categoria_id   INTEGER      NOT NULL REFERENCES categorie_corso (categoria_id),
    durata_ore     INTEGER      NOT NULL CHECK (durata_ore > 0),
    obbligatorio   BOOLEAN      NOT NULL DEFAULT false,
    attivo         BOOLEAN      NOT NULL DEFAULT true
);

-- ---------------------------------------------------------------------
-- Assegnazioni dei corsi ai dipendenti
-- Lo stato "Scaduto" non si salva: un'assegnazione "Assegnato" con la
-- data di scadenza passata viene mostrata come "Scaduto" dall'API.
-- Il corso non si può eliminare finché ha assegnazioni (REFERENCES senza
-- ON DELETE): va prima disattivato o vanno eliminate le assegnazioni.
-- ---------------------------------------------------------------------
CREATE TABLE assegnazioni_corso (
    assegnazione_id    INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    corso_id           INTEGER     NOT NULL REFERENCES corsi (corso_id),
    dipendente_id      INTEGER     NOT NULL REFERENCES utenti (utente_id) ON DELETE CASCADE,
    data_assegnazione  DATE        NOT NULL DEFAULT current_date,
    data_scadenza      DATE        NOT NULL,
    stato              VARCHAR(20) NOT NULL DEFAULT 'Assegnato'
                       CHECK (stato IN ('Assegnato', 'Completato', 'Annullato')),
    data_completamento DATE,

    CONSTRAINT assegnazioni_scadenza_ck CHECK (data_scadenza >= data_assegnazione),

    -- Un corso completato ha sempre la data di completamento, gli altri no.
    -- Il completamento sta tra l'assegnazione e la scadenza: dopo la
    -- scadenza il corso non si può più completare.
    CONSTRAINT assegnazioni_completamento_ck CHECK (
        (stato = 'Completato'
            AND data_completamento IS NOT NULL
            AND data_completamento >= data_assegnazione
            AND data_completamento <= data_scadenza)
        OR (stato <> 'Completato' AND data_completamento IS NULL)
    )
);

COMMIT;
