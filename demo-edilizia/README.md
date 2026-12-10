# Global Technology — dimostrativo gestionale per l'edilizia

**DEMO NON DEFINITIVA — dati completamente inventati.**

Prototipo navigabile per presentare al titolare la possibile evoluzione di un gestionale per cantieri, artigiani e contabilità.

## Apri subito la demo
[Apri il dimostrativo nel browser](https://terracotta97.github.io/crm-su-misura-/demo-edilizia/)

La demo è pubblicata direttamente con GitHub Pages, senza dipendere da HTMLPreview. Puoi anche [consultare i file su GitHub](https://github.com/Terracotta97/crm-su-misura-/tree/demo-gestionale-edilizia/demo-edilizia).

La demo è composta da un solo file HTML autonomo, senza bisogno di installazione, Cloudflare o credenziali.

## Cosa puoi provare

- **Panoramica:** cantieri attivi, valori contrattuali, costi e debiti verso artigiani.
- **Cantieri:** elenco compatto ordinato per data di inserimento (più recenti prima), schede modificabili, avanzamento, valore iniziale e varianti, conclusi e archivio dopo 12 mesi; i cantieri aperti restano sempre visibili.
- **Calendario per cantiere:** navigazione mensile, apertura di ogni data, programmazione presenze future e conferma delle giornate effettive.
- **Pulsante ＋ Aggiungi:** artigiani, dipendenti, materiali, spese, noleggi, lavorazioni, note, fatture e pagamenti, con conferma al salvataggio e aggiornamento della giornata.
- **Artigiani e personale:** modalità di pagamento a giornata, a ore, a misura o a corpo; costo maturato, acconti, saldo da pagare e movimenti su più cantieri.
- **Pagamenti artigiani:** filtro tra lavorazioni ancora da saldare e pagamenti già effettuati, storico per artigiano, acconti e saldo aggiornato anche quando registri pagamenti da fatture nello scadenzario.
- **Scadenzario e fatture:** gestione centralizzata di fatture di materiali, artigiani, servizi e noleggi; scadenze future/scadute/pagate, acconti e pagamenti parziali, collegamento a costi già registrati per non contabilizzarli due volte, promemoria leasing e DDT senza scadenza associata.
- **Contabilità per cantiere:** contratto, varianti, spese per categoria, margine provvisorio e pagamenti; fatture collegate a costi già registrati senza doppio conteggio.
- **Documenti e allegati:** carica più PDF/foto per cantiere, giornata, fattura, noleggio e DDT creato. Archivio consultabile, con anteprima, download ed eliminazione, e filtro per cantiere.
- **Preventivi:** archivio offerte e editor realmente integrati nel menu del CRM: clienti, posizioni, prezzi, quantità, sconti fornitore, ricarichi, extra, IVA, duplicazione, stampa semplificata e collegamento a cantieri accettati. L'importazione automatica PDF e il layout originale Python restano da migrare.
- **Leasing e noleggi:** contratti con ditta, mezzo, cantiere collegato, canone, periodicità, date, prossima scadenza, rata pagata e storico dei costi. Le scadenze future non generano costi automatici.
- **Bolle / DDT da creare:** nuovo menu per redigere documenti dimostrativi con progressivo annuale, destinatario, cantiere, causale, trasporto e più righe materiale. Anteprima e stampa / salva in PDF dal browser, con dicitura fac-simile.
- **Dimostrazione funzionante:** le registrazioni rimangono nella memoria del browser (localStorage); eventuali PDF/foto rimangono in IndexedDB, se disponibile.
- **Backup completo:** pulsanti dalla dashboard per esportare e importare un JSON contenente **registrazioni, PDF e fotografie**. Limite dimostrativo di 15 MB per file e 28 MB di allegati totali per backup. L'importazione sostituisce i dati nel browser dopo conferma; il file non è cifrato.

### Prova in 60 secondi

1. Apri **Calendario e giornate**.
2. Seleziona **Cantiere Villa Rossi** e scegli una data.
3. Clicca **＋ Aggiungi** e scegli **Materiale / acquisto**.
4. Inserisci descrizione, fornitore, quantità e importo; scegli **Bolla / DDT** e salva.
5. Apri **Contabilità**: il costo è stato sommato.
6. Apri **Scadenzario e fatture**, poi **Nuova fattura / scadenza**. Seleziona un materiale già registrato: il costo non viene duplicato. Inserisci una data di scadenza e prova un **pagamento parziale**.
7. Apri **Artigiani e personale** e prova un **Pagamento a un artigiano**: il saldo cambia senza aumentare il costo.
8. Apri **Pagamenti artigiani** per distinguere quanto è già stato versato da quanto resta da saldare. Se paghi una fattura di subappalto nello scadenzario, ritroverai il pagamento anche nell'artigiano.
9. Apri **Leasing e noleggi**, aggiungi un contratto e registra una rata: il costo compare sul cantiere associato.
10. Apri **Bolle / DDT da creare**, compila una bolla con i materiali e apri l'anteprima per salvarla in PDF tramite la stampa del browser.
11. Apri **Documenti e allegati**, seleziona il cantiere, carica una foto o un PDF di prova, ricarica la pagina e scarica di nuovo il documento.
12. Dal **Cruscotto generale** prova **Esporta backup completo**: il JSON include anche gli allegati. Dopo aver ripristinato gli esempi, usa **Importa backup**.
13. Premi **Ripristina esempi** per ricominciare: cancella anche gli allegati locali, quindi esporta prima un backup.

## Limiti intenzionali

È un dimostrativo di interfaccia e logica di base, **non pronto per uso aziendale**. In particolare, importi e margini del prototipo non gestiscono IVA, SAL e differenze fiscali tra costo e importo fattura, e le scadenze non inviano notifiche. Non dispone di login, database centralizzato, gestione multiutente, sincronizzazione tra telefoni, backup cloud, emissione fatture, fiscalità/IVA, emissione legalmente validata di DDT, tracciamento completo SAL, sicurezza o audit. Non caricare dati reali o documenti sensibili: nel prototipo sono memorizzati nel browser locale e, se usi un servizio di anteprima, l'HTML viene caricato tramite tale servizio.

## Codice originale preservato

Questo progetto è ospitato esclusivamente nel branch `demo-gestionale-edilizia`, nella directory `demo-edilizia/`. Il branch `main` e il gestionale originale **non sono stati modificati**.

## Verifiche tecniche

[Leggi il rapporto delle prove automatiche e dei limiti del dimostrativo](VERIFICHE.md).

## Identità aziendale e verifica

- Logo e palette blu di **Global Technology** (Edilizia, Impianti, Infissi).
- Campi di inserimento data gestiti nei cantieri nuovi e negli esempi; per vecchie registrazioni prive di data il sistema dichiara il dato mancante senza inventarlo.
- Test automatico GitHub Actions con DOM simulato per navigazione, salvataggi, cantieri, materiali, presenze, pagamenti, gestione leasing, creazione di bolle/DDT, fatture collegate a costi, pagamenti parziali, modifica fatture, filtri di scadenza, esportazione/importazione e ripristino.

## Regole economiche del dimostrativo

- **Presenza programmata:** nessun costo maturato finché non viene confermata.
- **Materiale/DDT già registrato:** creare una scadenza fattura collegata NON incrementa il costo.
- **Fattura senza costo preesistente:** la demo crea una sola voce di costo nel cantiere collegato.
- **Pagamento di fattura:** riduce il debito. Per un artigiano aggiorna anche il suo registro pagamenti; per un fornitore compare nelle uscite del cantiere. Non genera un secondo costo.
- **Rata leasing prevista:** è un promemoria. Solo dopo la conferma della rata compare come costo registrato.
- **Cancellazione:** le voci di costo già associate a fatture non sono eliminabili direttamente dal giornale cantiere. Prima va rimossa la fattura associata, e non si possono eliminare fatture con pagamenti registrati.

**Importante:** il prototipo non invia bonifici, non emette fatture fiscali e produce solo fac-simile DDT, non documenti ufficiali. Il repository è pubblico: non inserire dati aziendali autentici né credenziali.

## Documenti e limiti della demo

I file vengono memorizzati soltanto nell'IndexedDB del browser con i metadati collegati al gestionale. Ricaricando la pagina **nello stesso browser e sullo stesso dispositivo** possono essere recuperati, salvo che l'utente cancelli i dati del sito, il browser applichi politiche di pulizia o lo storage sia limitato. Una modalità privata/incognito può non conservarli.

Le funzioni di upload accettano PDF e fotografie (JPG, PNG, WEBP, HEIC/HEIF, GIF), fino a 15 MB per file. Le anteprime HEIC dipendono dal browser; il download del file originale resta disponibile. Il backup include gli allegati fino a 28 MB totali. Se un file manca o il backup supera tale limite, il sistema **non esporta un archivio incompleto senza avvertire**.

**Non usare il prototipo per documenti e dati aziendali autentici.** Per avviarlo davvero servono login e ruoli, server, database condiviso, Cloudflare R2 privato per gli allegati, autorizzazioni per cantiere, backup verificabili e audit. Il vecchio UNICA CRM va mantenuto separato.

## Preventivi integrati nel CRM — nuova sezione operativa della demo

La schermata **Preventivi** ora riprende il flusso rapido del programma originale: **Nuovo preventivo in un clic**, dati cliente e posizioni modificabili direttamente nella pagina, **prezzi e totali aggiornati mentre compili**, salvataggio automatico e ricerca istantanea nell'archivio. I campi meno utilizzati (IVA speciale, condizioni, voci extra e ricarichi avanzati) restano espandibili. Non serve più aprire popup per ogni prezzo o misura.

La voce **Preventivi** del menu non è più un collegamento ad un altro programma: contiene **archivio offerte, creazione, modifica e duplicazione dei preventivi, posizioni, sconti fornitore, ricarichi e prezzo obiettivo, voci extra a corpo o per pezzo, calcoli IVA, anteprima/stampa PDF semplificata, allegati PDF/foto e collegamento ai cantieri**. Un'offerta accettata può generare **un nuovo cantiere** con il valore contrattuale iniziale calcolato dall'imponibile, senza generare costi o registrazioni di spesa fittizie.

I calcoli commerciali sono stati ricostruiti a partire dal gestionale originale: **netto fornitore = prezzo × (1 − sconto fornitore), moltiplicato per quantità; ricarico solo sulla fornitura netta; voci extra aggiunte separatamente**. Le modalità IVA disponibili sono: unica, ripartizione 22% forniture / 10% extra, quota 10% manuale e beni significativi. Le aliquote devono essere validate fiscalmente prima dell'utilizzo reale.

È possibile importare **file JSON delle offerte già salvate** dal programma originale, purché estratti dall'archivio privato autorizzato. La demo conserva i dati nell'archivio e nel backup locale condiviso con Cantieri, ma **non legge automaticamente la cartella privata dati/** del PC e non è adatta a importare documentazione aziendale autentica.

**Parti non ancora migrate dal programma Python originale:** lettura e riconoscimento automatico dei PDF D&V, Stollar/WinPro, PAIL e Silvelox; OCR delle scansioni; ritagli dei disegni tecnici originali; generazione del documento PDF professionale v2.x con copertina, loghi, profili e schede serramento identiche a quelle precedenti. Il pulsante di stampa attuale produce **un fac-simile dimostrativo**, non il preventivo PDF originale completo. **Il vecchio programma partiva dal PDF del fornitore; questa funzione rapida non è ancora possibile nella demo statica, e servirà il motore Python privato.**

Il codice e l'archivio del gestionale Python originale **non sono stati eliminati o modificati**: restano nel repository privato per completare la migrazione in modo sicuro. La precedente pagina di collegamento locale è soltanto un residuo tecnico, non è più la sezione Preventivi del menu.

## Percorso verso il programma unico online in produzione

1. Fare una copia completa e verificata della directory `dati/` del gestionale preventivi originale, conservando file, archivio, account e impostazioni. Non copiare né pubblicare questi dati nel repository GitHub pubblico della demo.
2. Verificare su PC Windows in ufficio che `AVVIA_GESTIONALE.bat` avvii il programma Python e che i preventivi PDF possano ancora essere importati, modificati, generati e consultati.
3. Creare un backend centralizzato unico per CRM e preventivi con autenticazione, permessi, database condiviso e file protetti, mantenendo gli originali privati.
4. Migrare nel backend le elaborazioni PyMuPDF/OCR, i disegni e la generazione PDF professionale originale, esponendole come funzioni della voce Preventivi dello stesso CRM.
5. Eseguire prove con titolare e ufficio: accessi unificati, import PDF, elaborazioni, disegni, preventivi, cantieri, backup, recupero e modifiche simultanee.
6. Pubblicare il programma unico dietro HTTPS con archivio documentale protetto, backup automatici e ripristino verificato. GitHub Pages da solo non esegue il Python necessario per i PDF originali.
