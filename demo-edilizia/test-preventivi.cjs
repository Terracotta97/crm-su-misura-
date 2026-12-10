'use strict';
/* Regressioni: preventivi davvero nello stesso gestionale e negli stessi dati demo. */
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const {JSDOM,VirtualConsole}=require('jsdom');
const html=fs.readFileSync(path.join(__dirname,'index.html'),'utf8');
const moduleJs=fs.readFileSync(path.join(__dirname,'integrated-preventivi.js'),'utf8');
const v=new VirtualConsole(),runtimeErrors=[];
v.on('jsdomError',e=>runtimeErrors.push(e.message));
const dom=new JSDOM(html,{url:'https://demo.example/demo-edilizia/',runScripts:'dangerously',virtualConsole:v});
const w=dom.window,d=w.document;
w.scrollTo=()=>{};
w.alert=s=>{throw Error('Alert inatteso: '+s);};
w.confirm=()=>true;
w.eval(moduleJs);
function click(query){const el=d.querySelector(query);assert.ok(el,'Non trovato: '+query);el.click();return el;}
function fill(name,val){const f=d.getElementById('modalForm');assert.ok(f,'Form non aperto');const el=f.elements.namedItem(name);assert.ok(el,'Campo '+name+' mancante');el.value=String(val);el.dispatchEvent(new w.Event('change',{bubbles:true}));}
async function submit(){const f=d.getElementById('modalForm');assert.ok(f);assert.equal(f.reportValidity(),true,'Form non valido');click('#modalForm button[type=submit]');await new Promise(r=>setTimeout(r,0));assert.equal(d.getElementById('modalForm'),null,'Salvataggio non ha chiuso il popup');}
function data(){let raw=w.localStorage.getItem('edilia-demo-v1');return raw?JSON.parse(raw):w.GTCRM.getState();}
function fmt(x){return Number(x.toFixed(2));}
(async()=>{
  assert.ok(d.querySelector('button[data-nav=preventivi]'),'La voce Preventivi non è nel menu');
  assert.equal(typeof w.GTQuotes.price,'function');
  click('[data-nav=preventivi]');
  assert.match(d.getElementById('content').textContent,/Archivio preventivi/);
  assert.equal(data().quotes.length,0);

  // Creare un preventivo e modificarne i dati senza aprire una finestra.
  click('[data-qaction=quick-new]');
  assert.equal(d.getElementById('modalForm'),null,'La bozza rapida non deve aprire un popup');
  function quick(field,value){
    const el=d.querySelector('[data-qhead="'+field+'"]');assert.ok(el,'Campo diretto mancante: '+field);
    el.value=String(value);el.dispatchEvent(new w.Event('input',{bubbles:true}));return el;
  }
  function quickPos(field,value){
    const el=d.querySelector('[data-qpos="0"][data-qkey="'+field+'"]');
    assert.ok(el,'Campo posizione diretta mancante: '+field);
    el.value=String(value);el.dispatchEvent(new w.Event('input',{bubbles:true}));return el;
  }
  quick('number','GT-2026-001');
  quick('name','Fornitura infissi Villa Rossi');
  quick('client','Famiglia Rossi');
  quick('vat_mode','auto_addons');
  assert.match(d.querySelector('[data-gtq-save-indicator]').textContent,/Salvato automaticamente/);
  let q=data().quotes[0];assert.ok(q);assert.equal(q.number,'GT-2026-001');
  assert.equal(d.querySelector('[data-qhead="name"]').value,'Fornitura infissi Villa Rossi');

  click('[data-qaction=quick-pos]');
  assert.equal(d.getElementById('modalForm'),null,'La posizione rapida non deve aprire un popup');
  quickPos('supplier','D&V');
  quickPos('description','Finestra scorrevole 1200×1500');
  quickPos('cost','1000');
  quickPos('supplier_discount','20');
  quickPos('quantity','2');
  quickPos('pricing_mode','percent');
  quickPos('markup','30');
  quickPos('extra_desc_0','Posa in opera');
  quickPos('extra_amount_0','120');
  quickPos('extra_mode_0','each');
  q=data().quotes[0];assert.equal(q.positions.length,1);
  let p=q.positions[0];
  let calc=w.GTQuotes.price(p);
  assert.equal(calc.net,1600,'Netto fornitore: 1000 - 20% × 2 = 1600');
  assert.equal(calc.supply,2080,'Ricarico 30% su fornitura netta');
  assert.equal(calc.extras,240,'Posa 120 euro per ciascuna delle 2 unità');
  assert.equal(calc.total,2320);
  let vat=w.GTQuotes.vat(q);assert.equal(vat.subtotal,2320);
  assert.equal(vat.vat,481.6,'IVA 22% sulle forniture e 10% sulle pose');
  assert.equal(vat.gross,2801.6);

  // Modifica prezzi direttamente e mantieni anche i dettagli avanzati disponibili.
  quickPos('pricing_mode','fixed');
  quickPos('markup_eur','200');
  q=data().quotes[0];assert.equal(w.GTQuotes.price(q.positions[0]).supply,1800);
  quickPos('pricing_mode','target');
  quickPos('target_price','2400');
  q=data().quotes[0];assert.equal(w.GTQuotes.price(q.positions[0]).supply,2400);
  click('[data-qposition="0"]');
  assert.ok(d.getElementById('modalForm'),'Il dettaglio avanzato resta accessibile');
  click('#cancelModal');

  // Salva & riapri la stessa offerta dal menu; non un link Python esterno.
  click('[data-qaction=back]');
  assert.match(d.getElementById('content').textContent,/Archivio preventivi/);
  const search=d.querySelector('#gtq-search');
  assert.ok(search,'Manca ricerca rapida archivio');
  search.value='nessun cliente';search.dispatchEvent(new w.Event('input',{bubbles:true}));
  assert.equal(d.querySelector('[data-quote-search]').hidden,true);
  search.value='rossi';search.dispatchEvent(new w.Event('input',{bubbles:true}));
  assert.equal(d.querySelector('[data-quote-search]').hidden,false);
  click('[data-qopen="'+q.id+'"]');
  assert.match(d.getElementById('content').textContent,/Posizioni e prezzi/);
  assert.equal(d.querySelector('[data-qhead="client"]').value,'Famiglia Rossi');

  // Preventivo accettato -> nuovo cantiere, nessun costo fittizio.
  const statusField=quick('status','accettato');
  statusField.dispatchEvent(new w.Event('change',{bubbles:true}));
  let before=data(),countSites=before.sites.length,countEntries=before.entries.length;
  click('[data-qaction=create-site]');
  let after=data(),site=after.sites.find(s=>s.quoteId===q.id);
  assert.ok(site,'Cantiere non creato dal preventivo');
  assert.equal(after.sites.length,countSites+1);
  assert.equal(after.entries.length,countEntries,'La creazione del cantiere non deve aggiungere spese');
  assert.equal(after.quotes[0].siteId,site.id);
  assert.equal(site.contract,2640,'Contratto usa imponibile (2400 + 240), non IVA');

  // Riapri Cantieri: il cantiere nuovo deve essere visibile dentro lo stesso CRM.
  click('[data-nav=cantieri]');
  assert.match(d.getElementById('content').textContent,/Fornitura infissi Villa Rossi/);
  click('[data-nav=preventivi]');

  // Duplicare l'offerta deve lasciar intatto il cantiere originale e creare una bozza.
  click('[data-qaction=copy]');
  after=data();assert.equal(after.quotes.length,2);
  assert.equal(after.quotes[1].status,'bozza');assert.equal(after.quotes[1].siteId,'');
  assert.equal(after.quotes[0].siteId,site.id);

  // Anteprima PDF dimostrativo azionabile, senza fingere il PDF tecnico originale.
  let printed=false;w.print=()=>{printed=true;};
  click('[data-qaction=preview]');
  assert.ok(d.querySelector('#gtqPrintModal'));
  assert.match(d.querySelector('.gtq-paper').textContent,/FAC-SIMILE DIMOSTRATIVO/);
  click('#gtqPrint');assert.ok(printed);
  click('#gtqCancel');

  // Il backup dell'insieme dei dati include anche i preventivi.
  click('[data-nav=dashboard]');
  assert.equal(data().quotes.length,2);
  assert.equal(typeof data().quotes[1].positions[0].cost,'string');
  assert.equal(d.getElementById('modalForm'),null,'Non devono restare modali aperti');

  assert.deepEqual(runtimeErrors,[],'Errori runtime browser');
  dom.window.close();
  console.log('OK: compilazione rapida in pagina, salvataggio automatico, ricerca archivio, prezzi/IVA, stampa e cantiere collegato.');
})().catch(err=>{console.error(err);process.exitCode=1;});
