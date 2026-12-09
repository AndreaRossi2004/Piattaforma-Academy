-- Schema del database (PostgreSQL 17).
-- ATTENZIONE: elimina e ricrea le tabelle, quindi cancella tutti i dati.

BEGIN;

DROP TABLE IF EXISTS assegnazioni_corso;
DROP TABLE IF EXISTS corsi;
DROP TABLE IF EXISTS categorie_corso;
DROP TABLE IF EXISTS utenti;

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

CREATE TABLE categorie_corso (
    categoria_id   INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nome           VARCHAR(100) NOT NULL UNIQUE CHECK (btrim(nome) <> '')
);

CREATE TABLE corsi (
    corso_id       INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    titolo         VARCHAR(150) NOT NULL CHECK (btrim(titolo) <> ''),
    descrizione    TEXT,
    categoria_id   INTEGER      NOT NULL REFERENCES categorie_corso (categoria_id),
    durata_ore     INTEGER      NOT NULL CHECK (durata_ore > 0),
    obbligatorio   BOOLEAN      NOT NULL DEFAULT false,
    attivo         BOOLEAN      NOT NULL DEFAULT true
);

-- "Scaduto" non si salva: lo calcola l'API dalle assegnazioni "Assegnato" con la scadenza passata.
-- corso_id senza ON DELETE: un corso con assegnazioni non si può eliminare.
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

    -- Solo un corso completato ha la data di completamento, compresa tra assegnazione e scadenza.
    CONSTRAINT assegnazioni_completamento_ck CHECK (
        (stato = 'Completato'
            AND data_completamento IS NOT NULL
            AND data_completamento >= data_assegnazione
            AND data_completamento <= data_scadenza)
        OR (stato <> 'Completato' AND data_completamento IS NULL)
    )
);

COMMIT;
