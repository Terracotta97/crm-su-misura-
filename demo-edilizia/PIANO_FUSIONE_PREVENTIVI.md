# Piano di fusione: Preventivi + Cantieri in un solo programma Global Technology

**Obiettivo:** un solo CRM, un solo accesso, una sola anagrafica clienti, archivio preventivi e cantieri collegati, PDF e documenti condivisi. NON un link esterno e NON due login.

## Completato nella demo GitHub Pages

- Pagina **Preventivi** nel menu laterale del CRM.
- Creazione, modifica, salvataggio, archivio, filtro, duplicazione e cancellazione controllata dei preventivi.
- Inserimento e modifica delle posizioni (misure, quantità, prezzo fornitore, sconto, ricarico percentuale/fisso o prezzo obiettivo, posa e altri extra).
- Calcoli commerciali ripresi dalla logica dell'applicazione originale: il ricarico si applica alla sola fornitura netta, non alle voci extra.
- Modalità IVA unica, 22% forniture / 10% extra, quota manuale al 10% e beni significativi.
- Anteprima e stampa PDF **semplificate**, dichiarate fac-simile.
- Allegati PDF e fotografie collegati a un preventivo, conservati nel browser della demo.
- Importazione di offerte JSON originali, **senza PDF sorgente e ritagli**.
- Conversione confermata di un preventivo accettato in un nuovo cantiere, con l'imponibile come valore contrattuale iniziale e senza creare costi fittizi.
- Preventivi inclusi nell'esportazione/importazione del backup locale complessivo del CRM.

**Questi dati non sono centralizzati: GitHub Pages è una DEMO pubblica, non l'applicazione aziendale.**

## Componenti del gestionale originale da integrare prima dell'uso reale

Il repository originale privato contiene **server Python** e altri moduli che non funzionano su hosting puramente statico GitHub Pages. Il codice e la directory `dati/` originale non vanno copiati nel repository pubblico.

1. **Importazione PDF fornitori** D&V, Stollar/WinPro, PAIL e Silvelox, inclusi casi con più PDF per preventivo, import incrementale, validazione tecnica e prezzi.
2. **OCR scansioni** con lettura conservativa: prezzi non riconosciuti non vengono inventati, controllo operatore prima di inviare PDF al cliente.
3. **Disegni originali e ritagli**, sezioni profili, fotografie tecniche e corretta associazione al documento sorgente.
4. **PDF cliente originale** del modulo `preventivo_layout.py` (logo, copertina, condizioni, schede tecniche, loghi partner e riepilogo). L'attuale stampa demo **non lo sostituisce**.
5. **Account esistenti** del programma preventivi: conservare `dati/utenti.json` e prevedere una migrazione sicura al login unificato senza inventare password e senza pubblicare hash.
6. **Archivio storico reale** del programma originale: importare in ambiente protetto i file JSON e i PDF presenti in `dati/`, verificando record, associazioni e duplicati.
7. **Contemporaneità**: protezione da modifica simultanea dello stesso preventivo, gestione versioni e registro audit.

## Architettura corretta per un programma unico online

- **Interfaccia unica:** Global Technology CRM, menu Cantieri / Preventivi / Documenti / Scadenzario, dominio HTTPS unico.
- **Autenticazione unica:** utenti e ruoli autorizzati, sessioni protette, autorizzazioni su preventivi, cantieri e documenti.
- **Archivio condiviso:** database persistente (es. Cloudflare D1) con riferimenti tra clienti, preventivi, posizioni, cantieri e movimenti; allegati privati in Cloudflare R2.
- **Motore PDF/OCR Python:** servizio PRIVATO che esegue i moduli originali PyMuPDF, ReportLab e Tesseract, accessibile soltanto dall'API autenticata del CRM. Non va esposto su una porta pubblica senza protezione.
- **Conversione commerciale:** approvare preventivo → creare/aprire cantiere → trasferire importo contratto → successivamente gestire SAL, bolle, spese e fatture senza doppio conteggio.
- **Backup:** database e tutti i file con ripristino verificato, senza affidarsi alla memoria del browser.

## Sequenza di lavoro e criteri di collaudo

1. **Congelare una copia funzionante** del preventivatore e realizzare backup della directory dati originale prima di una migrazione.
2. **Installare il backend unico privato**, collegare CRM e motore preventivi, condividere il login aziendale.
3. **Migrare un preventivo completo di esempio** (con PDF sorgente e disegni) e verificare che i prezzi coincidano con quelli originali al centesimo.
4. **Verificare il PDF cliente:** confrontare il documento prodotto dal programma unico con quello prodotto dall'applicazione originale, pagina per pagina.
5. **Verificare tutti i fornitori e le scansioni**, con file reali in un ambiente privato (non nella demo pubblica).
6. **Provare con due utenti contemporaneamente** su telefono e PC, allegare documento, creare preventivo, approvarlo e generare cantiere.
7. **Controllare autorizzazioni, backup e ripristino** prima dell'avvio operativo.

**Stato attuale:** UI e logica commerciale essenziali integrate nella demo; backend e migrazione delle funzionalità PDF specialistiche **non completati**. Nessuna modifica al branch `main` del vecchio CRM e nessuna modifica al repository Python privato.
