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

  click('[data-qaction=new]');
  fill('number','GT-2026-001');fill('name','Fornitura infissi Villa Rossi');
  fill('client','Famiglia Rossi');fill('vat_mode','auto_addons');
  await submit();
  let q=data().quotes[0];assert.ok(q);assert.equal(q.number,'GT-2026-001');
  assert.match(d.getElementById('content').textContent,/Fornitura infissi Villa Rossi/);

  click('[data-qaction=add-pos]');
  fill('supplier','D&V');fill('description','Finestra scorrevole 1200×1500');
  fill('cost','1000');fill('supplier_discount','20');fill('quantity','2');
  fill('pricing_mode','percent');fill('markup','30');
  fill('extra_desc_0','Posa in opera');fill('extra_amount_0','120');fill('extra_mode_0','each');
  await submit();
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

  // Modifica la stessa posizione senza perdere il collegamento.
  click('[data-qposition="0"]');fill('pricing_mode','fixed');fill('markup_eur','200');await submit();
  q=data().quotes[0];assert.equal(w.GTQuotes.price(q.positions[0]).supply,1800);
  click('[data-qposition="0"]');fill('pricing_mode','target');fill('target_price','2400');await submit();
  q=data().quotes[0];assert.equal(w.GTQuotes.price(q.positions[0]).supply,2400);

  // Salva & riapri la stessa offerta dal menu; non un link Python esterno.
  click('[data-qaction=back]');
  assert.match(d.getElementById('content').textContent,/Archivio preventivi/);
  click('[data-qopen="'+q.id+'"]');
  assert.match(d.getElementById('content').textContent,/Posizioni dell’offerta/);

  // Preventivo accettato -> nuovo cantiere, nessun costo fittizio.
  click('[data-qaction=edit]');fill('status','accettato');await submit();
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

  assert.deepEqual(runtimeErrors,[],'Errori runtime browser');
  dom.window.close();
  console.log('OK: Preventivi integrati, preventivo/posizioni/ricarichi/IVA, stampa PDF demo, cantiere e archivio CRM condiviso.');
})().catch(err=>{console.error(err);process.exitCode=1;});
