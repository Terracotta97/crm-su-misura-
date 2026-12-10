# Global Technology — verifica del dimostrativo

Data della revisione degli allegati: **10 dicembre 2026**.

La demo è un prototipo statico navigabile. **Non è il gestionale definitivo e non deve gestire dati aziendali autentici.**

## Verifiche automatiche effettuate

Test eseguiti da GitHub Actions con controllo sintattico JavaScript e simulazione DOM mediante jsdom.

- [x] Caricamento della dashboard e navigazione delle sezioni principali.
- [x] Elenco cantieri ordinato per data di inserimento, aggiunta di un nuovo cantiere e relativo salvataggio.
- [x] Inserimento di una spesa materiale e aggiornamento della giornata.
- [x] Inserimento presenze e registrazione di un pagamento artigiano.
- [x] Contratto di noleggio e registrazione di una rata, senza contabilizzare preventivamente il canone.
- [x] Compilazione di bolle/DDT di prova, con più righe materiale e apertura della stampa/PDF.
- [x] Creazione di una fattura collegata a un materiale preesistente, **senza duplicare il costo**.
- [x] Modifica di una fattura già salvata.
- [x] Inserimento di una fattura senza costo preesistente: creazione di **un solo costo** nel cantiere.
- [x] Pagamenti parziali, saldo residuo e annullamento di pagamenti di prova.
- [x] Registrazione del pagamento di una fattura di subappalto nello storico del relativo artigiano.
- [x] Filtri «Da pagare», «Scadute», «Pagate» e collegamento veloce dal DDT alla scadenza.
- [x] Scadenze previste di leasing/noleggi separate dai costi registrati.
- [x] Export JSON completo dei dati demo e dei file allegati, import con verifica dei riferimenti, ripristino ed eliminazione degli esempi.
- [x] Acconto artigiano superiore al maturato: saldo dovuto non negativo e senza compensare i debiti di altri artigiani.

**Test specifico sugli allegati superato:** https://github.com/Terracotta97/crm-su-misura-/actions/runs/48554223276

- [x] Upload di PDF di test in IndexedDB, recupero dopo riapertura simulata della pagina, anteprima, download e verifica dei byte originali.
- [x] Backup con PDF incorporato, importazione con ricostruzione dell'allegato originale e rifiuto di un file di tipo non consentito.
- [x] Collegamento degli allegati a cantieri, giornate, fatture, noleggi e DDT creati.

## Cosa questi test NON dimostrano

- Non è stato svolto un collaudo manuale su tutti i modelli di smartphone/browser.
- I test DOM non equivalgono a una certificazione del layout della stampa o della validità legale del DDT.
- Non sono stati verificati database/server, accessi multiutente, backup cloud o sincronizzazione: la demo non li possiede.
- Non sono gestiti IVA, fiscalità, riconciliazioni bancarie, SAL, autorizzazioni, audit o notifiche automatiche.
- Le bolle stampate sono **fac-simile dimostrativi**.
- Il backup JSON **include ora** i PDF e le fotografie, entro il limite della demo; non è cifrato e non sostituisce un backup automatico e sicuro sul server.
- Lo scadenzario usa soltanto dati inventati e registrazioni inserite nel prototipo. Non esegue bonifici reali.

## Isolamento dal gestionale precedente

Le modifiche sono esclusivamente nel branch **`demo-gestionale-edilizia`** e nella cartella `demo-edilizia/`. Il branch **`main`** del CRM precedente non è stato modificato per questa attività.
