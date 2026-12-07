# Account di prova

Questi sono gli account creati da `db/seed.sql` per l'azienda fittizia **Meccanica Nord**. Nomi, email e password sono inventati.

## Referente Academy

| Nome | Email | Password |
| --- | --- | --- |
| Laura Ferrari | `laura.ferrari@meccanicanord.example` | `Bussola24!` |

## Dipendenti

| Nome | Email | Password | Note |
| --- | --- | --- | --- |
| Marco Rinaldi | `marco.rinaldi@meccanicanord.example` | `Quercia58!` | assegnazioni in tutti e 4 gli stati |
| Giulia Marino | `giulia.marino@meccanicanord.example` | `Libellula31!` | |
| Luca Barbieri | `luca.barbieri@meccanicanord.example` | `Faretto76!` | |
| Elena Colombo | `elena.colombo@meccanicanord.example` | `Arcobaleno42!` | un corso completato il giorno della scadenza e uno il giorno dell'assegnazione |
| Andrea Gentile | `andrea.gentile@meccanicanord.example` | `Ancora19!` | |
| Paolo Serra | `paolo.serra@meccanicanord.example` | `Pinguino83!` | |
| Sara Vitale | `sara.vitale@meccanicanord.example` | `Melograno65!` | assunta a novembre 2026 |
| Irene Caruso | `irene.caruso@meccanicanord.example` | `Conchiglia27!` | nessun corso assegnato (elenco vuoto) |

## Corsi e assegnazioni

- 13 corsi in 5 categorie (Sicurezza, Informatica, Soft skills, Lingue, Compliance).
  - "Gestione del tempo" non è attivo ma ha assegnazioni: si può solo disattivare.
  - "Lotus Notes base" (non attivo) e "Tedesco A1" (attivo) non hanno assegnazioni: si possono eliminare.
- 44 assegnazioni da luglio a dicembre 2026. Al 7 dicembre 2026: 21 completate, 12 assegnate, 7 scadute, 4 annullate.
  Lo stato "Scaduto" è calcolato dalla data di scadenza, quindi col passare dei giorni alcune assegnate diventano scadute (le prime il 16 dicembre 2026).
