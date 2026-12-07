-- =====================================================================
-- Academy aziendale: dati di test
-- Da eseguire dopo schema.sql:
--   psql -U utente_app -d academy -f db/seed.sql
--
-- Azienda fittizia "Meccanica Nord" (dominio riservato .example).
-- Ogni utente ha la sua password: l'elenco completo è in db/account-di-prova.md.
-- Nel database ci sono solo gli hash bcrypt (costo 12, generati con bcryptjs).
--
-- Utenti:
--   Referente:  laura.ferrari@meccanicanord.example (l'unica)
--   Dipendenti: marco.rinaldi, giulia.marino, luca.barbieri, elena.colombo,
--               andrea.gentile, paolo.serra (@meccanicanord.example)
--               sara.vitale, assunta a novembre 2026
--               irene.caruso, senza corsi assegnati (caso "elenco vuoto")
--
-- 13 corsi in 5 categorie:
--   - "Gestione del tempo" non è attivo ma ha assegnazioni: si può solo
--     disattivare, non eliminare
--   - "Lotus Notes base" (non attivo) e "Tedesco A1" (attivo) non hanno
--     assegnazioni: si possono eliminare
--
-- 44 assegnazioni da luglio a dicembre 2026, in tutti gli stati.
-- Lo stato "Scaduto" non si salva: lo sono le assegnazioni "Assegnato" con la
-- scadenza già passata (rispetto al 7 dicembre 2026, quando è stato scritto
-- il seed, sono 7). Casi limite: completamento nello stesso giorno
-- dell'assegnazione e nello stesso giorno della scadenza.
-- =====================================================================

BEGIN;

-- Svuota le tabelle e riparte con gli id da 1, così lo script si può rieseguire.
TRUNCATE assegnazioni_corso, corsi, categorie_corso, utenti RESTART IDENTITY CASCADE;

-- ---------------------------------------------------------------------
-- Utenti
-- ---------------------------------------------------------------------
INSERT INTO utenti (nome, cognome, email, password_hash, ruolo, data_creazione) VALUES
  ('Laura',  'Ferrari',  'laura.ferrari@meccanicanord.example',  '$2a$12$VGjONkrcEmHEt1s.t6k2/eazF4VgRgX25/Gj9SXa/g0tIDiv4URZa', 'Referente',  '2022-03-01 09:00'),
  ('Marco',  'Rinaldi',  'marco.rinaldi@meccanicanord.example',  '$2a$12$gHkBWDgxCMC.bOyImBVgquDzUycvBYIDHstKnpxj/e6Mx/Wx8Vsxe', 'Dipendente', '2022-09-12 09:00'),
  ('Giulia', 'Marino',   'giulia.marino@meccanicanord.example',  '$2a$12$IV/wX8SlBWLvKXxhGpFRK.N1MxdJ6IS2AHTYlMkfWH65j.dOWWg9i', 'Dipendente', '2023-04-03 09:00'),
  ('Luca',   'Barbieri', 'luca.barbieri@meccanicanord.example',  '$2a$12$lkpkD5VxszzLqVUUDeqMCORRmvrgF4wJIYalqv0dQ/U5bYlyOxSne', 'Dipendente', '2023-11-06 09:00'),
  ('Elena',  'Colombo',  'elena.colombo@meccanicanord.example',  '$2a$12$l9kfH4oMYlhRF3QARTzKTeR.bE3gUr2ip9PqGfne5XRgIAExw9d1a', 'Dipendente', '2024-02-19 09:00'),
  ('Andrea', 'Gentile',  'andrea.gentile@meccanicanord.example', '$2a$12$FqpRX0JlMM9GdOpwmh5Gu.RVN61y7eYO/ASb1ueEYdGeKrMzfn0AO', 'Dipendente', '2026-07-27 09:00'),
  ('Sara',   'Vitale',   'sara.vitale@meccanicanord.example',    '$2a$12$Hsjq.32fe6zdUjRuApyTOOfHZEYl2VTvSU07z6xb8cVfuPTQVIUQm', 'Dipendente', '2026-11-16 09:00'),
  ('Paolo',  'Serra',    'paolo.serra@meccanicanord.example',    '$2a$12$.WDF4brzknA.3wiUYDr2bO.nJBb729tbpAcDPmr6rdk3b/T7M/jsu', 'Dipendente', '2024-09-02 09:00'),
  ('Irene',  'Caruso',   'irene.caruso@meccanicanord.example',   '$2a$12$XZKE6eiviOPOYO1qWPlE3uI2HMZLWyZvQz.YsyjlmYNMzQca8W4IK', 'Dipendente', '2026-12-01 09:00');

-- ---------------------------------------------------------------------
-- Categorie
-- ---------------------------------------------------------------------
INSERT INTO categorie_corso (nome) VALUES
  ('Sicurezza'),
  ('Informatica'),
  ('Soft skills'),
  ('Lingue'),
  ('Compliance');

-- ---------------------------------------------------------------------
-- Corsi
-- L'id della categoria si ricava dal nome, così il seed non dipende dai
-- valori generati dalle colonne IDENTITY.
-- ORDER BY fissa gli id: per categoria e poi per titolo.
-- ---------------------------------------------------------------------
INSERT INTO corsi (titolo, descrizione, categoria_id, durata_ore, obbligatorio, attivo)
SELECT v.titolo, v.descrizione, c.categoria_id, v.durata_ore, v.obbligatorio, v.attivo
FROM (VALUES
  ('Sicurezza generale dei lavoratori',      'Formazione generale prevista dall''Accordo Stato-Regioni: concetti di rischio, danno, prevenzione e protezione.', 'Sicurezza',    4, true,  true),
  ('Antincendio rischio medio',              'Prevenzione incendi, uso degli estintori e gestione dell''evacuazione, con prova pratica.',                       'Sicurezza',    8, true,  true),
  ('Primo soccorso',                         'Riconoscere un''emergenza sanitaria, allertare i soccorsi e intervenire nei primi minuti.',                         'Sicurezza',   12, false, true),
  ('Excel avanzato',                         'Tabelle pivot, funzioni di ricerca, grafici dinamici e introduzione a Power Query.',                               'Informatica', 16, false, true),
  ('Cybersecurity: riconoscere il phishing', 'Come riconoscere email e messaggi fraudolenti e cosa fare se si clicca su un link sospetto.',                       'Informatica',  2, true,  true),
  ('Introduzione a Python',                  'Basi di programmazione per automatizzare piccoli lavori d''ufficio.',                                              'Informatica', 20, false, true),
  ('Lotus Notes base',                       'Uso del vecchio sistema di posta aziendale, sostituito nel 2025.',                                                 'Informatica',  4, false, false),
  ('Comunicazione efficace',                 'Ascolto attivo, feedback e gestione delle riunioni.',                                                               'Soft skills',  6, false, true),
  ('Gestione del tempo',                     'Priorità, pianificazione della settimana e riduzione delle interruzioni.',                                          'Soft skills',  4, false, false),
  ('Inglese commerciale B1',                 'Email, telefonate e riunioni in inglese con clienti e fornitori.',                                                 'Lingue',      30, false, true),
  ('Tedesco A1',                             'Corso base per chi lavora con i fornitori tedeschi.',                                                              'Lingue',      24, false, true),
  ('Privacy e GDPR',                         'Principi del Regolamento europeo sulla protezione dei dati e comportamenti corretti in ufficio.',                  'Compliance',   3, true,  true),
  ('Codice etico aziendale',                 'Valori, regole di comportamento e canali per le segnalazioni.',                                                    'Compliance',   1, true,  true)
) AS v(titolo, descrizione, categoria, durata_ore, obbligatorio, attivo)
JOIN categorie_corso c ON c.nome = v.categoria
ORDER BY c.categoria_id, v.titolo;

-- ---------------------------------------------------------------------
-- Assegnazioni
-- Gli id di dipendente e corso si ricavano da email e titolo.
-- ORDER BY inserisce le assegnazioni in ordine di data: gli id seguono
-- l'ordine in cui sono state fatte.
-- ---------------------------------------------------------------------
INSERT INTO assegnazioni_corso
  (dipendente_id, corso_id, data_assegnazione, data_scadenza, stato, data_completamento)
SELECT u.utente_id,
       c.corso_id,
       v.data_assegnazione::date,
       v.data_scadenza::date,
       v.stato,
       v.data_completamento::date
FROM (VALUES
  -- Marco Rinaldi
  ('marco.rinaldi@meccanicanord.example',  'Sicurezza generale dei lavoratori',      '2026-07-01', '2026-07-31', 'Completato', '2026-07-15'),
  ('marco.rinaldi@meccanicanord.example',  'Antincendio rischio medio',              '2026-07-01', '2026-09-30', 'Completato', '2026-09-10'),
  ('marco.rinaldi@meccanicanord.example',  'Gestione del tempo',                     '2026-07-15', '2026-09-15', 'Annullato',  NULL),
  ('marco.rinaldi@meccanicanord.example',  'Excel avanzato',                         '2026-09-01', '2026-11-30', 'Assegnato',  NULL),
  ('marco.rinaldi@meccanicanord.example',  'Privacy e GDPR',                         '2026-10-01', '2026-10-31', 'Completato', '2026-10-20'),
  ('marco.rinaldi@meccanicanord.example',  'Comunicazione efficace',                 '2026-11-02', '2027-02-28', 'Assegnato',  NULL),
  ('marco.rinaldi@meccanicanord.example',  'Cybersecurity: riconoscere il phishing', '2026-12-01', '2026-12-31', 'Assegnato',  NULL),

  -- Giulia Marino
  ('giulia.marino@meccanicanord.example',  'Sicurezza generale dei lavoratori',      '2026-07-01', '2026-07-31', 'Completato', '2026-07-20'),
  ('giulia.marino@meccanicanord.example',  'Antincendio rischio medio',              '2026-07-01', '2026-09-30', 'Assegnato',  NULL),
  ('giulia.marino@meccanicanord.example',  'Gestione del tempo',                     '2026-07-15', '2026-09-15', 'Completato', '2026-08-28'),
  ('giulia.marino@meccanicanord.example',  'Introduzione a Python',                  '2026-08-03', '2026-12-18', 'Assegnato',  NULL),
  ('giulia.marino@meccanicanord.example',  'Inglese commerciale B1',                 '2026-09-01', '2027-06-30', 'Assegnato',  NULL),
  ('giulia.marino@meccanicanord.example',  'Codice etico aziendale',                 '2026-10-01', '2026-10-15', 'Completato', '2026-10-02'),
  ('giulia.marino@meccanicanord.example',  'Cybersecurity: riconoscere il phishing', '2026-12-01', '2026-12-31', 'Completato', '2026-12-04'),

  -- Luca Barbieri
  ('luca.barbieri@meccanicanord.example',  'Sicurezza generale dei lavoratori',      '2026-07-01', '2026-07-31', 'Completato', '2026-07-28'),
  ('luca.barbieri@meccanicanord.example',  'Primo soccorso',                         '2026-08-03', '2026-10-31', 'Completato', '2026-10-30'),
  ('luca.barbieri@meccanicanord.example',  'Excel avanzato',                         '2026-09-01', '2026-11-30', 'Completato', '2026-11-12'),
  ('luca.barbieri@meccanicanord.example',  'Privacy e GDPR',                         '2026-10-01', '2026-10-31', 'Assegnato',  NULL),
  ('luca.barbieri@meccanicanord.example',  'Comunicazione efficace',                 '2026-11-02', '2027-02-28', 'Annullato',  NULL),
  ('luca.barbieri@meccanicanord.example',  'Cybersecurity: riconoscere il phishing', '2026-12-01', '2026-12-31', 'Assegnato',  NULL),

  -- Elena Colombo
  ('elena.colombo@meccanicanord.example',  'Sicurezza generale dei lavoratori',      '2026-07-01', '2026-07-31', 'Completato', '2026-07-10'),
  ('elena.colombo@meccanicanord.example',  'Antincendio rischio medio',              '2026-07-01', '2026-09-30', 'Completato', '2026-09-29'),
  ('elena.colombo@meccanicanord.example',  'Gestione del tempo',                     '2026-07-15', '2026-09-15', 'Assegnato',  NULL),
  ('elena.colombo@meccanicanord.example',  'Inglese commerciale B1',                 '2026-09-01', '2027-06-30', 'Assegnato',  NULL),
  ('elena.colombo@meccanicanord.example',  'Privacy e GDPR',                         '2026-10-01', '2026-10-31', 'Completato', '2026-10-31'),
  ('elena.colombo@meccanicanord.example',  'Codice etico aziendale',                 '2026-10-01', '2026-10-15', 'Completato', '2026-10-01'),
  ('elena.colombo@meccanicanord.example',  'Cybersecurity: riconoscere il phishing', '2026-12-01', '2026-12-31', 'Assegnato',  NULL),

  -- Andrea Gentile
  ('andrea.gentile@meccanicanord.example', 'Sicurezza generale dei lavoratori',      '2026-08-03', '2026-09-04', 'Assegnato',  NULL),
  ('andrea.gentile@meccanicanord.example', 'Introduzione a Python',                  '2026-08-03', '2026-12-18', 'Completato', '2026-11-27'),
  ('andrea.gentile@meccanicanord.example', 'Excel avanzato',                         '2026-09-01', '2026-11-30', 'Annullato',  NULL),
  ('andrea.gentile@meccanicanord.example', 'Privacy e GDPR',                         '2026-10-01', '2026-10-31', 'Completato', '2026-10-14'),
  ('andrea.gentile@meccanicanord.example', 'Codice etico aziendale',                 '2026-10-01', '2026-10-15', 'Completato', '2026-10-09'),
  ('andrea.gentile@meccanicanord.example', 'Cybersecurity: riconoscere il phishing', '2026-12-01', '2026-12-31', 'Assegnato',  NULL),

  -- Paolo Serra
  ('paolo.serra@meccanicanord.example',    'Sicurezza generale dei lavoratori',      '2026-07-01', '2026-07-31', 'Completato', '2026-07-31'),
  ('paolo.serra@meccanicanord.example',    'Primo soccorso',                         '2026-08-03', '2026-10-31', 'Assegnato',  NULL),
  ('paolo.serra@meccanicanord.example',    'Inglese commerciale B1',                 '2026-09-01', '2027-06-30', 'Annullato',  NULL),
  ('paolo.serra@meccanicanord.example',    'Codice etico aziendale',                 '2026-10-01', '2026-10-15', 'Assegnato',  NULL),
  ('paolo.serra@meccanicanord.example',    'Comunicazione efficace',                 '2026-11-02', '2027-02-28', 'Completato', '2026-11-30'),
  ('paolo.serra@meccanicanord.example',    'Cybersecurity: riconoscere il phishing', '2026-12-01', '2026-12-31', 'Assegnato',  NULL),

  -- Sara Vitale (assunta a novembre 2026)
  ('sara.vitale@meccanicanord.example',    'Sicurezza generale dei lavoratori',      '2026-11-16', '2026-12-16', 'Completato', '2026-11-25'),
  ('sara.vitale@meccanicanord.example',    'Antincendio rischio medio',              '2026-11-16', '2027-02-15', 'Assegnato',  NULL),
  ('sara.vitale@meccanicanord.example',    'Privacy e GDPR',                         '2026-11-16', '2026-12-16', 'Assegnato',  NULL),
  ('sara.vitale@meccanicanord.example',    'Codice etico aziendale',                 '2026-11-16', '2026-11-30', 'Completato', '2026-11-18'),
  ('sara.vitale@meccanicanord.example',    'Primo soccorso',                         '2026-12-01', '2027-03-31', 'Assegnato',  NULL)
) AS v(email, corso, data_assegnazione, data_scadenza, stato, data_completamento)
JOIN utenti u ON u.email = v.email
JOIN corsi c  ON c.titolo = v.corso
ORDER BY v.data_assegnazione, u.utente_id;

COMMIT;
