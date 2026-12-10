'use strict';
const fs = require('fs');
const assert = require('assert').strict;
const {JSDOM,VirtualConsole} = require('jsdom');
const virtualConsole = new VirtualConsole();
const scriptErrors = [];
virtualConsole.on('jsdomError',e=>scriptErrors.push(e));
const html=fs.readFileSync(__dirname+'/index.html','utf8');
const dom = new JSDOM(html,{url:'https://global-technology-demo.test/',runScripts:'dangerously',pretendToBeVisual:true,virtualConsole});
const {document,Event,localStorage}=dom.window;
dom.window.scrollTo=()=>{};
dom.window.alert=(msg)=>{throw new Error('Alert inatteso: '+msg);};
dom.window.confirm=()=>true;
function click(selector){const el=document.querySelector(selector);assert.ok(el,'Elemento non trovato: '+selector);el.click();return el;}
function setValue(name,value){const form=document.getElementById('modalForm');const field=form.elements.namedItem(name);assert.ok(field,'Campo non trovato: '+name);field.value=value;field.dispatchEvent(new Event('change',{bubbles:true}));return field;}
function stored(){const data=JSON.parse(localStorage.getItem('edilia-demo-v1'));assert.ok(data);return data;}
async function finishForm(){
  const form=document.getElementById('modalForm');assert.ok(form,'Form non aperto');
  assert.equal(form.reportValidity(),true,'Il form risulta bloccato dalla validazione HTML');
  click('#modalForm button[type="submit"]');
  await new Promise(resolve=>setTimeout(resolve,0));
  assert.equal(document.getElementById('modalForm'),null,'Il popup non si è chiuso: possibile salvataggio bloccato');
}
(async()=>{
  assert.match(document.title,/Global Technology/i,'Brand aziendale assente');
  assert.ok(document.querySelector('.brand-logo img'),'Il logo manca dalla sidebar');
  click('[data-nav="cantieri"]');
  const names=[...document.querySelectorAll('.cantieri-row:not(.cantieri-header) .cantieri-name')].map(x=>x.textContent);
  assert.deepEqual(names,['Condominio Verdi','Ristrutturazione Villa Rossi'],'Cantieri in corso non ordinati per inserimento più recente');
  assert.match(document.querySelector('.cantieri-header').textContent,/Inserito il/);
  click('[data-action="add-site"]');
  setValue('name','Nuovo Cantiere Test');
  setValue('client','Cliente fittizio');
  await finishForm();
  let newSite=stored().sites.find(s=>s.name==='Nuovo Cantiere Test');
  assert.ok(newSite&&newSite.createdAt,'Data inserimento non salvata');
  assert.ok(document.querySelector('.cantieri-row:not(.cantieri-header) .cantieri-name').textContent.includes('Nuovo Cantiere Test'),'Nuovo cantiere non primo nell’elenco');
  click('[data-nav="giornata"]');
  click('[data-action="add-entry"]');
  setValue('type','materiale');
  setValue('description','Materiale demo: cemento');
  setValue('supplier','Fornitore prova');
  setValue('qty','3');
  setValue('rate','50');
  setValue('amount','150');
  await finishForm();
  const material=stored().entries.find(e=>e.description==='Materiale demo: cemento');
  assert.ok(material,'Spesa materiale non salvata');
  assert.equal(material.amount,150);
  assert.match(document.getElementById('content').textContent,/Materiale demo: cemento/,'Spesa non mostrata subito nel registro');
  click('[data-action="add-entry"]');
  setValue('type','presenza');
  setValue('personId','p1');
  setValue('description','Giornata prova muratura');
  await finishForm();
  const presence=stored().entries.find(e=>e.description==='Giornata prova muratura');
  assert.ok(presence&&presence.personId==='p1','Presenza non salvata');
  click('[data-action="add-entry"]');
  setValue('type','pagamento');
  setValue('personId','p1');
  setValue('description','Acconto artigiano prova');
  setValue('payAmount','90');
  await finishForm();
  const payment=stored().entries.find(e=>e.description==='Acconto artigiano prova');
  assert.ok(payment,'Pagamento artigiano non salvato');
  assert.equal(payment.amount,90);
  click('[data-nav="contabilita"]');
  assert.match(document.getElementById('content').textContent,/Costi registrati/);
  click('[data-nav="documenti"]');
  assert.match(document.getElementById('content').textContent,/Archivio allegati/);

  // Leasing e noleggi: creazione, registrazione rata e costo collegato al cantiere
  click('[data-nav="leasing"]');
  assert.match(document.getElementById('content').textContent,/Leasing e noleggi/);
  click('[data-action="add-lease"]');
  setValue('kind','noleggio');
  setValue('asset','Piattaforma aerea prova');
  setValue('supplier','Noleggi Fittizi Srl');
  setValue('amount','420');
  await finishForm();
  const lease=stored().leases.find(x=>x.asset==='Piattaforma aerea prova');
  assert.ok(lease,'Contratto di noleggio non salvato');
  const costsBefore=stored().entries.filter(x=>x.leaseId===lease.id).length;
  assert.equal(costsBefore,0,'Il contratto ha registrato costi non ancora pagati');
  click('[data-pay-lease="'+lease.id+'"]');
  setValue('amount','420');
  await finishForm();
  const leaseExpenses=stored().entries.filter(x=>x.leaseId===lease.id);
  assert.equal(leaseExpenses.length,1,'Rata non registrata o duplicata');
  assert.equal(leaseExpenses[0].amount,420);
  assert.equal(leaseExpenses[0].type,'noleggio');
  click('[data-lease-details="'+lease.id+'"]');
  assert.match(document.getElementById('modal-root').textContent,/Rate registrate/);
  click('#cancelModal');

  // Artigiani: separazione pagato / da pagare, ricerca nei movimenti
  click('[data-nav="pagamenti"]');
  assert.match(document.getElementById('content').textContent,/Pagamenti effettuati/);
  assert.match(document.getElementById('content').textContent,/Ancora da pagare/);
  click('[data-payment-filter="pagati"]');
  assert.match(document.getElementById('content').textContent,/Marco Bianchi/);
  click('[data-ledger="p1"]');
  assert.match(document.getElementById('content').textContent,/Acconto artigiano prova/);

  // Bolla/ DDT: creazione, righe materiali, numerazione e anteprima stampabile
  click('[data-nav="bolle"]');
  assert.match(document.getElementById('content').textContent,/Bolle \/ DDT/);
  const ddtCount=stored().ddts.length;
  click('[data-action="add-ddt"]');
  setValue('recipient','Cantiere Test Cliente');
  setValue('destination','Via Test 11, Rimini');
  setValue('ddt_desc_1','Sacchi di cemento');
  setValue('ddt_qty_1','12');
  click('#appendDdtRow');
  setValue('ddt_desc_2','Pannelli isolanti');
  setValue('ddt_qty_2','5');
  setValue('ddt_unit_2','pz');
  await finishForm();
  const data=stored();
  assert.equal(data.ddts.length,ddtCount+1,'Bolla non salvata');
  const ddt=data.ddts[data.ddts.length-1];
  assert.match(ddt.number,/^GT-DDT-\d{4}-\d{4}$/);
  assert.equal(ddt.items.length,2);
  assert.equal(ddt.items[0].qty,12);
  click('[data-view-ddt="'+ddt.id+'"]');
  assert.match(document.getElementById('ddt-paper').textContent,/Sacchi di cemento/);
  assert.match(document.getElementById('ddt-paper').textContent,/FAC-SIMILE DIMOSTRATIVO/);
  let printed=false;
  dom.window.print=()=>{printed=true;};
  click('#printDdt');
  assert.equal(printed,true,'Pulsante stampa/PDF non funzionante');
  click('#cancelDdtPreview');


  // SCADENZARIO: fattura collegata a un materiale non raddoppia il costo.
  click('[data-nav="scadenzario"]');
  assert.match(document.getElementById('content').textContent,/Scadenzario e fatture/);
  assert.match(document.getElementById('content').textContent,/Leasing e noleggi — prossime rate/);
  assert.match(document.getElementById('content').textContent,/DDT senza scadenza associata/);
  let entries=stored().entries;
  const siteCostsBefore=entries.filter(e=>e.siteId===newSite.id&&['presenza','materiale','noleggio','spesa','lavorazione','leasing'].includes(e.type)&&e.attendance!=='programmata').reduce((n,e)=>n+e.amount,0);
  click('[data-action="add-bill"]');
  setValue('category','materiale');
  setValue('siteId',newSite.id);
  setValue('supplier','Fornitore carta demo');
  setValue('sourceEntryId',material.id);
  setValue('documentNumber','FT-TEST-1');
  setValue('issueDate','2026-11-18');
  setValue('dueDate','2027-01-20');
  await finishForm();
  const linked=stored().payables.find(b=>b.documentNumber==='FT-TEST-1');
  assert.ok(linked,'Scadenza materiale non salvata');
  assert.equal(linked.sourceEntryId,material.id);
  assert.equal(linked.generatedSource,false,'Il costo esistente doveva essere riutilizzato');
  const costsLinked=stored().entries.filter(e=>e.siteId===newSite.id&&['presenza','materiale','noleggio','spesa','lavorazione','leasing'].includes(e.type)&&e.attendance!=='programmata').reduce((n,e)=>n+e.amount,0);
  assert.equal(costsLinked,siteCostsBefore,'Collegare la fattura ha duplicato il costo materiale');
  // Verifica modifica della fattura: i campi bloccati non devono annullare il submit.
  click('[data-bill-details="'+linked.id+'"]');
  click('[data-edit-bill="'+linked.id+'"]');
  setValue('documentNumber','FT-TEST-1B');
  setValue('dueDate','2027-02-20');
  await finishForm();
  const edited=stored().payables.find(b=>b.id===linked.id);
  assert.equal(edited.documentNumber,'FT-TEST-1B');
  assert.equal(edited.dueDate,'2027-02-20');

  // Fattura FORNITORE senza costo precedente: crea costo UNA sola volta.
  click('[data-action="add-bill"]');
  setValue('category','fornitore');
  setValue('siteId',newSite.id);
  setValue('supplier','Fornitore prova B');
  setValue('description','Trasporto aggiuntivo demo');
  setValue('documentNumber','F-SERV-001');
  setValue('amount','225');
  setValue('dueDate','2027-03-01');
  await finishForm();
  const newBill=stored().payables.find(b=>b.documentNumber==='F-SERV-001');
  assert.ok(newBill&&newBill.generatedSource,'Nuovo costo non generato');
  assert.equal(stored().entries.find(e=>e.id===newBill.sourceEntryId).amount,225);
  const costBeforePay=stored().entries.filter(e=>e.siteId===newSite.id&&['presenza','materiale','noleggio','spesa','lavorazione','leasing'].includes(e.type)&&e.attendance!=='programmata').reduce((n,e)=>n+e.amount,0);
  click('[data-pay-bill="'+newBill.id+'"]');
  setValue('amount','75');
  await finishForm();
  let payments=stored().payablePayments.filter(p=>p.billId===newBill.id);
  assert.equal(payments.length,1);
  assert.equal(payments[0].amount,75);
  const costAfterPay=stored().entries.filter(e=>e.siteId===newSite.id&&['presenza','materiale','noleggio','spesa','lavorazione','leasing'].includes(e.type)&&e.attendance!=='programmata').reduce((n,e)=>n+e.amount,0);
  assert.equal(costAfterPay,costBeforePay,'Pagamento di fattura aggiunto ai costi una seconda volta');
  click('[data-bill-details="'+newBill.id+'"]');
  assert.match(document.getElementById('modal-root').textContent,/150\s*€/,'Saldo parziale fornitore errato');
  click('[data-delete-bill-payment="'+payments[0].id+'"]');
  assert.equal(stored().payablePayments.filter(p=>p.billId===newBill.id).length,0,'Annullamento pagamento non eseguito');
  click('#cancelModal');
  click('[data-pay-bill="'+newBill.id+'"]');
  setValue('amount','225');
  await finishForm();
  click('[data-schedule-filter="pagate"]');
  assert.match(document.getElementById('content').textContent,/Fornitore prova B/,'Fattura saldata non presente nel filtro pagate');

  // ARTIGIANO: la fattura si collega a una giornata già maturata.
  click('[data-schedule-filter="tutte"]');
  click('[data-action="add-bill"]');
  setValue('category','artigiano');
  setValue('siteId',newSite.id);
  setValue('personId','p1');
  setValue('sourceEntryId',presence.id);
  setValue('documentNumber','ART-PROVA-001');
  setValue('issueDate','2026-11-18');
  setValue('dueDate','2027-03-15');
  await finishForm();
  const artisanBill=stored().payables.find(b=>b.documentNumber==='ART-PROVA-001');
  assert.ok(artisanBill&&artisanBill.personId==='p1');
  const paidBefore=stored().entries.filter(e=>e.type==='pagamento'&&e.personId==='p1').reduce((n,e)=>n+e.amount,0);
  click('[data-pay-bill="'+artisanBill.id+'"]');
  setValue('amount','80');
  await finishForm();
  const artisanPayment=stored().entries.find(e=>e.billId===artisanBill.id&&e.type==='pagamento');
  assert.ok(artisanPayment,'Pagamento artigiano non registrato nel registro giornaliero');
  assert.equal(artisanPayment.amount,80);
  const paidAfter=stored().entries.filter(e=>e.type==='pagamento'&&e.personId==='p1').reduce((n,e)=>n+e.amount,0);
  assert.equal(paidAfter,paidBefore+80,'Pagamento artigiano non riflesso nel suo saldo');
  click('[data-bill-details="'+artisanBill.id+'"]');
  assert.match(document.getElementById('modal-root').textContent,/160\s*€/,'Residuo artigiano non corretto');
  click('#cancelModal');

  // DDT cartaceo già presente e senza scadenza di fattura: collegamento rapido.
  click('[data-schedule-filter="aperte"]');
  const pendingDDT=stored().entries.find(e=>e.id==='e7');
  assert.ok(pendingDDT,'DDT campione mancante');
  click('[data-new-bill-source="'+pendingDDT.id+'"]');
  assert.equal(document.getElementById('modalForm').elements.namedItem('sourceEntryId').value,pendingDDT.id);
  click('#cancelModal');


  // SCADENZARIO: scadenze arretrate e stato "pagata" separati.
  click('[data-nav="scadenzario"]');
  click('[data-schedule-filter="scadute"]');
  assert.match(document.getElementById('content').textContent,/MAT-2026-145/,'Fattura esempio scaduta non elencata');
  click('[data-schedule-filter="pagate"]');
  assert.match(document.getElementById('content').textContent,/F-SERV-001/,'Fattura saldata non elencata');

  // EXPORT: backup JSON completo con dati demo e allegati (se presenti).
  click('[data-nav="dashboard"]');
  let fileHref='',fileName='';
  dom.window.URL.createObjectURL=()=>('blob:global-technology-test');
  dom.window.URL.revokeObjectURL=()=>{};
  const anchorClick=dom.window.HTMLAnchorElement.prototype.click;
  dom.window.HTMLAnchorElement.prototype.click=function(){fileHref=this.href;fileName=this.download;};
  click('[data-action="export-data"]');
  assert.match(fileName,/^global-technology-demo-completa-\d{4}-\d{2}-\d{2}\.json$/);
  assert.match(fileHref,/blob:global-technology-test/);
  dom.window.HTMLAnchorElement.prototype.click=anchorClick;

  // IMPORT: un file backup valido sostituisce i dati e aggiorna la dashboard.
  const snapshot=stored();
  const importedData=JSON.parse(JSON.stringify(snapshot));
  importedData.sites[0].name='Villa Rossi da backup';
  let chosenInput=null;
  const createElement=document.createElement.bind(document);
  document.createElement=function(tag){
    const elem=createElement(tag);
    if(tag==='input'){chosenInput=elem;elem.click=()=>{};}
    return elem;
  };
  dom.window.FileReader=class {
    readAsText(){this.result=JSON.stringify({product:'global-technology-gestionale-demo',formatVersion:2,data:importedData});this.onload();}
  };
  click('[data-action="import-data"]');
  assert.ok(chosenInput,'Input import non creato');
  Object.defineProperty(chosenInput,'files',{configurable:true,value:[{size:1024}]});
  await chosenInput.onchange();
  assert.equal(stored().sites[0].name,'Villa Rossi da backup','Import backup non riuscito');
  document.createElement=createElement;

  // Verifica schema import: dati senza riferimenti non devono essere accettati.
  const invalid=JSON.parse(JSON.stringify(importedData));
  invalid.payables[0].sourceEntryId='costo-inesistente';
  const notice=[];
  dom.window.alert=(txt)=>notice.push(String(txt));
  dom.window.FileReader=class {
    readAsText(){this.result=JSON.stringify({product:'global-technology-gestionale-demo',data:invalid});this.onload();}
  };
  document.createElement=function(tag){
    const elem=createElement(tag);
    if(tag==='input'){chosenInput=elem;elem.click=()=>{};}
    return elem;
  };
  click('[data-action="import-data"]');
  Object.defineProperty(chosenInput,'files',{configurable:true,value:[{size:1024}]});
  await chosenInput.onchange();
  assert.ok(notice.some(msg=>msg.includes('backup valido')),'Backup con riferimenti errati non rifiutato');
  assert.equal(stored().sites[0].name,'Villa Rossi da backup','Import errato ha modificato i dati');
  document.createElement=createElement;


  // Acconto artigiano superiore al maturato: non sottrarre il credito agli altri debiti.
  click('[data-nav="pagamenti"]');
  click('[data-pay-person="p1"]');
  setValue('description','Acconto anticipato demo');
  setValue('payAmount','5000');
  await finishForm();
  click('[data-nav="pagamenti"]');
  click('[data-payment-filter="tutti"]');
  const marcoRow=[...document.querySelectorAll('.payment-row')].find(x=>x.textContent.includes('Marco Bianchi'));
  assert.ok(marcoRow);
  assert.match(marcoRow.textContent,/0\s*€/,'Il saldo Marco doveva azzerarsi, non diventare negativo');
  const ediRow=[...document.querySelectorAll('.payment-row')].find(x=>x.textContent.includes('Edil Rossi S.r.l.'));
  assert.ok(ediRow&&ediRow.textContent.includes('560'),'Il credito di Marco non deve cancellare il debito di Edil Rossi');
  // Reset degli esempi e controllo dei dati modello.
  click('[data-action="reset"]');
  assert.equal(stored().sites[0].name,'Ristrutturazione Villa Rossi');
  assert.equal(stored().payables.length,3,'Le fatture demo non sono tornate al reset');
  assert.equal(stored().leases.length,2,'I contratti esempio non sono tornati al reset');
  assert.deepEqual(scriptErrors.map(e=>e.message),[],'Errori runtime non previsti');
  console.log('OK: UI, cantieri e giorni, leasing, DDT, fatture e scadenze, pagamenti parziali, costi unici, backup/import e ripristino.');
  dom.window.close();
})().catch(e=>{console.error(e);process.exitCode=1;dom.window.close();});