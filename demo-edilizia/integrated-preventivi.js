(function(){
'use strict';
const C=window.GTCRM;
if(!C)throw new Error('CRM non pronto');
const esc=C.esc;
const euro=n=>new Intl.NumberFormat('it-IT',{style:'currency',currency:'EUR',minimumFractionDigits:2,maximumFractionDigits:2}).format(Number(n)||0);
const amount=x=>{let y=Number(String(x==null?'':x).replace(',','.'));return Number.isFinite(y)?y:0;};
const round=x=>Math.round((Number(x)+Number.EPSILON)*100)/100;
let current=null,filter='tutti';
function data(){let v=C.getState();if(!Array.isArray(v.quotes))v.quotes=[];return v;}
function get(id){return data().quotes.find(x=>x.id===id);}
function price(p){
 let qty=Math.max(1,Math.trunc(amount(p.quantity))||1),
 discount=Math.max(0,Math.min(100,amount(p.supplier_discount))),
 netUnit=round(amount(p.cost)*(1-discount/100)),
 net=round(netUnit*qty);
 let extras=round((p.variables||[]).reduce((sum,v)=>sum+round(amount(v.amount)*(v.mode==='each'?qty:1)),0));
 let mode=p.pricing_mode||'percent',sale=0;
 if(mode==='fixed')sale=round(net+amount(p.markup_eur));
 else if(mode==='target')sale=round(amount(p.target_price));
 else sale=round(net*(1+amount(p.markup)/100));
 return {net:net,netUnit:netUnit,extras:extras,supply:sale,total:round(sale+extras)};
}
function vat(q){
 let ps=(q.positions||[]).map(price);
 let supply=round(ps.reduce((n,x)=>n+x.supply,0)),extras=round(ps.reduce((n,x)=>n+x.extras,0));
 let subtotal=round(supply+extras),base10=0,base22=0,tax10=0,tax22=0,rate=amount(q.vat==null?22:q.vat);
 let mode=q.vat_mode||'auto_addons',iva=0;
 if(mode==='auto_addons'){base22=supply;base10=extras;tax22=round(base22*.22);tax10=round(base10*.10);iva=round(tax22+tax10);}
 else if(mode==='manual10'){
   if(q.manual_10_base==null||String(q.manual_10_base).trim()==='')return {error:'Inserisci la base imponibile manuale al 10%.'};
   base10=amount(q.manual_10_base);if(base10<0||base10+0.001<extras)return {error:'La base al 10% deve includere le voci extra senza conteggiarle due volte.'};
   base22=supply;tax22=round(base22*.22);tax10=round(base10*.10);subtotal=round(supply+base10);iva=round(tax22+tax10);
 }else if(mode==='mixed'){
   if(q.significant_goods_value==null||String(q.significant_goods_value).trim()==='')return {error:'Inserisci il valore di vendita dei beni significativi.'};
   let goods=Number(q.significant_goods_value);
   if(!Number.isFinite(goods)||goods<0||goods>subtotal)return {error:'Valore beni significativi superiore all’imponibile o non valido.'};
   let service=round(subtotal-goods);base10=round(service+Math.min(service,goods));base22=round(subtotal-base10);
   tax10=round(base10*.10);tax22=round(base22*.22);iva=round(tax10+tax22);
 }else if(mode==='standard'){if(rate<0||rate>100)return {error:'Aliquota IVA non valida.'};iva=round(subtotal*rate/100);}
 else return {error:'Modalità IVA sconosciuta.'};
 return {supply:supply,extras:extras,subtotal:subtotal,vat:iva,gross:round(subtotal+iva),base10:base10,base22:base22,tax10:tax10,tax22:tax22};
}
function ready(q){
 if(!q||!q.positions.length)throw Error('Inserisci almeno una posizione.');
 for(let i=0;i<q.positions.length;i++){
  let p=q.positions[i];if(p.ocr_review_required&&!p.ocr_verified)throw Error('Posizione '+(i+1)+': dati OCR da confermare.');
  if(price(p).supply<=0)throw Error('Posizione '+(i+1)+': prezzo di vendita mancante.');
 }
 let t=vat(q);if(t.error)throw Error(t.error);return t;
}
function stateLabel(s){return {bozza:'Bozza',inviato:'Inviato',accettato:'Accettato',rifiutato:'Rifiutato'}[s]||'Bozza';}
function row(q){
 let t=vat(q),site=C.getSite(q.siteId);
 return '<div class="gtq-row"><div><button class="link strong" data-qopen="'+esc(q.id)+'">'+esc(q.name||'Preventivo')+'</button>'+
 '<div class="tiny muted">'+esc(q.client||'Cliente')+' · '+esc(q.number||'Senza numero')+'</div></div>'+
 '<div class="small">'+esc(q.date||'—')+'</div><div class="small">'+esc(site?site.name:'Non collegato')+'</div>'+
 '<span class="pill '+(q.status==='accettato'?'done':'')+'">'+stateLabel(q.status)+'</span>'+
 '<div class="money strong">'+(t.error?'Verifica IVA':euro(t.gross))+'</div>'+
 '<div class="gtq-actions"><button class="btn primary small" data-qopen="'+esc(q.id)+'">Apri</button><button class="btn small" data-qcopy="'+esc(q.id)+'">Duplica</button></div></div>';
}
function list(){
 let all=data().quotes,items=all.filter(q=>filter==='tutti'||q.status===filter).slice().sort((a,b)=>(b.updated||b.date||'').localeCompare(a.updated||a.date||''));
 let accepted=all.filter(q=>q.status==='accettato');
 return C.header('Preventivi','Offerte e posizioni nel medesimo CRM, collegate ai cantieri.',
 '<button class="btn primary" data-qaction="new">＋ Nuovo preventivo</button><button class="btn" data-qaction="import">Importa offerte JSON</button>')+
 '<div class="gtq-info"><b>Gestione integrata:</b> offerte, cantieri, documenti e backup nello stesso programma. L’importazione specialistica dei PDF fornitori, l’OCR e il layout tecnico originale richiedono ancora la migrazione del backend Python.</div>'+
 '<div class="cards">'+C.stat('Preventivi',all.length,'Offerte in archivio')+
 C.stat('Accettati',accepted.length,'Pronti per i cantieri')+
 C.stat('Imponibile accettato',euro(accepted.reduce((n,q)=>n+(vat(q).subtotal||0),0)),'Non è un incasso')+
 C.stat('Collegati ai cantieri',all.filter(q=>!!q.siteId).length,'Collegamento diretto')+'</div>'+
 '<div class="filterbar">'+[['tutti','Tutti'],['bozza','Bozze'],['inviato','Inviati'],['accettato','Accettati'],['rifiutato','Rifiutati']].map(x=>
 '<button class="filter '+(filter===x[0]?'active':'')+'" data-qfilter="'+x[0]+'">'+x[1]+'</button>').join('')+'</div>'+
 '<section class="panel"><div class="panel-head"><h2>Archivio preventivi</h2><span class="tiny muted">'+items.length+' offerte</span></div>'+
 '<div class="gtq-row gtq-head"><span>Offerta / cliente</span><span>Data</span><span>Cantiere</span><span>Stato</span><span>Totale</span><span>Azioni</span></div>'+
 (items.map(row).join('')||'<div class="empty-state">Non ci sono ancora preventivi. Crea un’offerta oppure importa un JSON dall’archivio originale.</div>')+'</section>'+
 '<div class="gtq-info">I preventivi originali salvati nella cartella privata <b>dati/</b> del PC non sono presenti nel repository GitHub e non vengono copiati automaticamente. Usa soltanto dati fittizi nella demo pubblica.</div>';
}
function posRow(p,i){
 let t=price(p);
 return '<div class="gtq-position"><div><div class="tiny muted">POSIZIONE '+(i+1)+' · '+esc(p.supplier||'Fornitore')+'</div>'+
 '<h3>'+esc(p.custom_name||p.description||'Articolo')+'</h3><p class="tiny muted">Quantità '+Math.max(1,Math.trunc(amount(p.quantity))||1)+
 (p.width&&p.height?' · '+esc(p.width)+' × '+esc(p.height)+' mm':'')+'</p></div>'+
 '<div class="money strong">'+euro(t.total)+'<div class="tiny muted">Extra: '+euro(t.extras)+'</div></div>'+
 '<div class="gtq-actions"><button class="btn small" data-qposition="'+i+'">Modifica</button>'+
 '<button class="btn small" data-qduppos="'+i+'">Duplica</button>'+
 '<button class="btn small warn" data-qdelpos="'+i+'">Elimina</button></div></div>';
}
function detail(){
 let q=get(current);if(!q){current=null;return list();}
 let tax=vat(q),site=C.getSite(q.siteId);
 return C.header('Preventivo · '+esc(q.number||q.name),esc(q.name||'Offerta')+' · '+esc(q.client||'Cliente')+' · '+stateLabel(q.status),
 '<button class="btn" data-qaction="back">← Archivio</button><button class="btn" data-qaction="edit">Modifica dati</button>'+
 '<button class="btn primary" data-qaction="preview">Anteprima / PDF</button>')+
 '<div class="gtq-info">Questa è una sezione interna del CRM: puoi registrare le offerte, calcolare prezzi e IVA, allegare PDF e collegarle ai cantieri. <b>La stampa è un fac-simile semplificato, non il PDF tecnico originale.</b></div>'+
 '<div class="cards">'+C.stat('Imponibile',tax.error?'Verifica IVA':euro(tax.subtotal),'Importo di vendita')+
 C.stat('IVA',tax.error?'Verifica IVA':euro(tax.vat),esc(q.vat_mode||'auto_addons'))+
 C.stat('Totale offerta',tax.error?'Verifica IVA':euro(tax.gross),'IVA inclusa')+
 C.stat('Posizioni',q.positions.length,'Articoli e serramenti')+'</div>'+
 (tax.error?'<div class="gtq-warning">'+esc(tax.error)+'</div>':'')+
 '<section class="panel"><div class="panel-head"><h2>Posizioni dell’offerta</h2><button class="btn primary" data-qaction="add-pos">＋ Aggiungi posizione</button></div>'+
 (q.positions.map(posRow).join('')||'<div class="empty-state">Aggiungi almeno una posizione con fornitore, quantità e prezzo.</div>')+'</section>'+
 '<div class="gtq-grid"><section class="gtq-box"><h2>Cantiere associato</h2><p>'+esc(site?site.name:'Nessun cantiere collegato')+'</p>'+
 '<div class="gtq-actions"><button class="btn small" data-qaction="edit">Collega / modifica</button>'+
 (q.status==='accettato'&&!q.siteId?'<button class="btn primary small" data-qaction="create-site">Crea cantiere da preventivo</button>':'')+'</div>'+
 '<p class="tiny muted">L’importo contrattuale è copiato soltanto su conferma. Nessuna spesa automatica.</p></section>'+
 '<section class="gtq-box"><h2>PDF fornitori e documenti</h2><p>Allega file originali all’offerta.</p>'+C.attachmentActions('quote',q.id)+
 '<div class="gtq-actions"><button class="btn small" data-qaction="export">↓ Esporta JSON</button>'+
 '<button class="btn small" data-qaction="copy">Duplica</button>'+
 '<button class="btn small warn" data-qaction="delete">Elimina</button></div></section></div>'+
 '<div class="gtq-warning">Import automatico PDF D&V, Stollar, PAIL, Silvelox, ritaglio disegni e impaginazione originale: ancora da portare dal motore Python.</div>';
}
function render(){return current?detail():list();}
function headerForm(id){
 let q=id?get(id):null;
 let body='<div class="form-row">'+C.f('Numero offerta','number','text',q?q.number:'','maxlength="64"')+
 C.f('Data offerta','date','date',q?q.date:C.localDate(new Date()),'required')+'</div>'+
 C.f('Oggetto','name','text',q?q.name:'','required maxlength="160"')+
 C.f('Cliente','client','text',q?q.client:'','required maxlength="160"')+
 '<div class="form-row">'+C.selectField('Stato','status',[['bozza','Bozza'],['inviato','Inviato'],['accettato','Accettato'],['rifiutato','Rifiutato']],q?q.status:'bozza')+
 C.selectField('Cantiere','siteId',[['','Non collegato']].concat(C.siteOpts()),q?(q.siteId||''):'')+'</div>'+
 C.selectField('Modalità IVA','vat_mode',[['auto_addons','Forniture 22% + extra 10%'],['standard','Aliquota unica'],['manual10','22% fornitura + base 10% manuale'],['mixed','Beni significativi']],q?q.vat_mode:'auto_addons')+
 '<div class="form-row">'+C.f('IVA unica (%)','vat','number',q?q.vat:22,'min="0" max="100" step="0.01"')+
 C.f('Base 10% manuale (€)','manual_10_base','number',q?(q.manual_10_base||0):0,'min="0" step="0.01"')+
 C.f('Beni significativi (€)','significant_goods_value','number',q?(q.significant_goods_value||0):0,'min="0" step="0.01"')+'</div>'+
 '<p class="tiny muted">Le aliquote devono essere verificate dal consulente fiscale.</p>'+
 '<div class="formgroup"><label for="qnotes">Note / condizioni</label><textarea class="field wide" id="qnotes" name="notes" rows="2">'+esc(q?q.notes||'':'')+'</textarea></div>';
 C.modal(q?'Modifica offerta':'Nuovo preventivo',body,d=>{
  let client=String(d.get('client')||'').trim(),name=String(d.get('name')||'').trim();
  if(!client||!name){alert('Cliente e oggetto obbligatori.');return;}
  let values={name:name,client:client,date:String(d.get('date')||''),number:String(d.get('number')||'').trim(),
   status:String(d.get('status')||'bozza'),siteId:String(d.get('siteId')||''),vat_mode:String(d.get('vat_mode')||'auto_addons'),
   vat:String(d.get('vat')||22),manual_10_base:String(d.get('manual_10_base')||0),
   significant_goods_value:String(d.get('significant_goods_value')||0),notes:String(d.get('notes')||''),updated:new Date().toISOString()};
  if(q){Object.assign(q,values);data().attachments.forEach(a=>{if(a.ownerType==='quote'&&a.ownerId===q.id)a.siteId=q.siteId||'';});}
  else {q=Object.assign({id:C.uid(),positions:[],created:new Date().toISOString()},values);data().quotes.push(q);}
  C.save();current=q.id;C.closeModal();C.go('preventivi');C.notify('✓ Preventivo salvato nel CRM');
 },q?'Salva modifiche':'Crea preventivo');
}
function positionForm(index){
 let q=get(current);if(!q)return;
 let p=index==null?null:q.positions[index],x=p||{},vars=x.variables||[];
 let extras=[0,1,2].map(i=>{
  let v=vars[i]||{};
  return '<div class="form-row">'+C.f('Voce aggiuntiva '+(i+1),'extra_desc_'+i,'text',v.name||v.description||'','maxlength="100"')+
   C.f('Importo extra (€)','extra_amount_'+i,'number',v.amount||0,'min="0" step="0.01"')+
   C.selectField('Tipo','extra_mode_'+i,[['total','Totale posizione'],['each','Per unità']],v.mode||'total')+'</div>';
 }).join('');
 let body='<div class="form-row">'+C.selectField('Fornitore','supplier',[['D&V','D&V'],['Stollar','Stollar'],['PAIL','PAIL'],['Silvelox','Silvelox'],['Altro','Altro']],x.supplier||'D&V')+
 C.f('N. posizione','index','text',x.index||String(q.positions.length+1),'maxlength="30"')+'</div>'+
 C.f('Descrizione','description','text',x.description||x.custom_name||'','required maxlength="220"')+
 '<div class="form-row">'+C.f('Larghezza mm','width','number',x.width||0,'min="0"')+
 C.f('Altezza mm','height','number',x.height||0,'min="0"')+
 C.f('Quantità','quantity','number',x.quantity||1,'required min="1" step="1"')+'</div>'+
 '<div class="form-row">'+C.f('Prezzo fornitore unitario (€)','cost','number',x.cost||0,'required min="0" step="0.01"')+
 C.f('Sconto fornitore (%)','supplier_discount','number',x.supplier_discount||0,'min="0" max="100" step="0.01"')+'</div>'+
 '<div class="form-row">'+C.selectField('Prezzo vendita','pricing_mode',[['percent','Ricarico %'],['fixed','Ricarico fisso €'],['target','Prezzo obiettivo €']],x.pricing_mode||'percent')+
 C.f('Ricarico %','markup','number',x.markup==null?30:x.markup,'step="0.01"')+
 C.f('Ricarico fisso €','markup_eur','number',x.markup_eur||0,'step="0.01"')+
 C.f('Prezzo obiettivo €','target_price','number',x.target_price||0,'min="0" step="0.01"')+'</div>'+
 '<h3 style="font-size:14px">Posa, materiali e altre voci</h3>'+
 '<p class="tiny muted">Come nel gestionale originale, il ricarico si applica alla fornitura e non agli extra.</p>'+extras+
 '<div class="formgroup"><label for="qtech">Specifiche tecniche</label><textarea class="field wide" id="qtech" name="technical_description" rows="3">'+esc(x.technical_description||'')+'</textarea></div>';
 C.modal(p?'Modifica posizione':'Nuova posizione',body,d=>{
  let qty=Number(d.get('quantity')),cost=Number(d.get('cost')),disc=Number(d.get('supplier_discount')||0);
  if(!Number.isInteger(qty)||qty<1||!Number.isFinite(cost)||cost<0||disc<0||disc>100){alert('Quantità, prezzo e sconto non validi.');return;}
  let extra=[];
  for(let i=0;i<3;i++){let name=String(d.get('extra_desc_'+i)||'').trim(),a=Number(d.get('extra_amount_'+i)||0);if(!Number.isFinite(a)||a<0||(!name&&a>0)){alert('Completa le voci extra.');return;}if(name||a)extra.push({name:name,amount:String(a),mode:String(d.get('extra_mode_'+i)||'total')});}
  let values={supplier:String(d.get('supplier')),index:String(d.get('index')||''),description:String(d.get('description')||'').trim(),
   width:String(d.get('width')||0),height:String(d.get('height')||0),quantity:String(qty),cost:String(cost),supplier_discount:String(disc),
   pricing_mode:String(d.get('pricing_mode')),markup:String(d.get('markup')||0),markup_eur:String(d.get('markup_eur')||0),
   target_price:String(d.get('target_price')||0),variables:extra,technical_description:String(d.get('technical_description')||'')};
  if(!values.description){alert('Descrivi la posizione.');return;}
  if(values.pricing_mode==='target'&&amount(values.target_price)<=0){alert('Prezzo obiettivo non valido.');return;}
  if(p){Object.assign(p,values);p.ocr_review_required=false;p.ocr_verified=true;}
  else q.positions.push(Object.assign({id:C.uid(),ocr_review_required:false,ocr_verified:true},values));
  q.updated=new Date().toISOString();C.save();C.closeModal();C.render();C.notify('✓ Posizione salvata');
 },p?'Salva posizione':'Aggiungi posizione');
}
function copy(id){
 let q=get(id);if(!q)return;let clone=JSON.parse(JSON.stringify(q));
 Object.assign(clone,{id:C.uid(),name:(q.name||'Preventivo')+' — copia',number:'',siteId:'',status:'bozza',updated:new Date().toISOString()});
 delete clone.createdSiteId;data().quotes.push(clone);C.save();current=clone.id;C.go('preventivi');C.notify('✓ Preventivo duplicato');
}
function createSite(){
 let q=get(current);if(!q||q.status!=='accettato'||q.siteId)return;let tax;
 try{tax=ready(q);}catch(e){alert(e.message);return;}
 if(!confirm('Creare un nuovo cantiere dal preventivo accettato, con contratto iniziale '+euro(tax.subtotal)+' IVA esclusa?'))return;
 let site={id:C.uid(),createdAt:C.localDate(new Date()),name:q.name,client:q.client,city:'',address:'',contract:tax.subtotal,
  variations:0,start:C.localDate(new Date()),end:'',status:'in_corso',progress:0,chief:'',note:'Da preventivo '+(q.number||q.name),quoteId:q.id};
 data().sites.push(site);q.siteId=site.id;q.createdSiteId=site.id;q.updated=new Date().toISOString();
 data().attachments.forEach(a=>{if(a.ownerType==='quote'&&a.ownerId===q.id)a.siteId=site.id;});
 C.save();C.render();C.notify('✓ Cantiere creato e collegato all’offerta');
}
function remove(){
 let q=get(current);if(!q)return;
 if(q.createdSiteId){alert('Il preventivo ha già generato un cantiere: non può essere eliminato.');return;}
 if(data().attachments.some(a=>a.ownerType==='quote'&&a.ownerId===q.id)){alert('Rimuovi prima gli allegati: non saranno cancellati automaticamente.');return;}
 if(!confirm('Eliminare il preventivo?'))return;
 data().quotes=data().quotes.filter(x=>x.id!==q.id);current=null;C.save();C.render();C.notify('✓ Preventivo eliminato');
}
function exportJson(){
 let q=get(current);if(!q)return;let blob=new Blob([JSON.stringify(q,null,2)],{type:'application/json'});
 let url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='preventivo-'+String(q.number||q.id).replace(/[^a-zA-Z0-9_-]/g,'_')+'.json';
 document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
 C.notify('✓ File JSON esportato');
}
function importJson(){
 let inp=document.createElement('input');inp.type='file';inp.accept='application/json,.json';inp.multiple=true;
 inp.onchange=async function(){
  let files=Array.from(inp.files||[]);if(!files.length)return;
  if(files.length>30){alert('Al massimo 30 file.');return;}
  let jobs=[];
  try{for(const file of files){if(file.size>2e6)throw Error('File troppo grande.');
    let obj=JSON.parse(await file.text());let arr=Array.isArray(obj)?obj:[obj];
    for(const job of arr){if(!job||!Array.isArray(job.positions)||!job.positions.length)throw Error('Archivio preventivi non valido.');jobs.push(job);}
  }if(jobs.length>100)throw Error('Troppe offerte.');}
  catch(e){alert('Importazione annullata: '+e.message);return;}
  if(!confirm('Importare '+jobs.length+' offerte nella DEMO locale? PDF originali non inclusi. Non caricare dati aziendali riservati in una demo pubblica.'))return;
  for(const raw of jobs){let q=JSON.parse(JSON.stringify(raw));q.originalArchiveId=raw.id||'';q.id=C.uid();q.siteId='';q.status='bozza';q.updated=new Date().toISOString();data().quotes.push(q);}
  C.save();current=null;C.render();C.notify('✓ Offerte importate. PDF originali da migrare.');
 };inp.click();
}
function preview(){
 let q=get(current);if(!q)return;let t;
 try{t=ready(q);}catch(e){alert(e.message);return;}
 let body=q.positions.map((p,i)=>{
  let v=price(p),qty=Math.max(1,Math.trunc(amount(p.quantity))||1);
  return '<div class="gtq-print-item"><h3>Posizione '+(i+1)+' · '+esc(p.description||p.custom_name||'')+'</h3>'+
   '<p>'+esc(p.supplier||'')+' · '+(p.width&&p.height?esc(p.width)+' × '+esc(p.height)+' mm · ':'')+'Quantità '+qty+'</p>'+
   '<div class="gtq-print-line"><span>Fornitura</span><b>'+euro(v.supply)+'</b></div>'+
   (p.variables||[]).filter(x=>amount(x.amount)>0).map(x=>'<div class="gtq-print-line"><span>'+esc(x.name||x.description||'Extra')+'</span><b>'+euro(amount(x.amount)*(x.mode==='each'?qty:1))+'</b></div>').join('')+
   (p.technical_description?'<p>'+esc(p.technical_description)+'</p>':'')+'</div>';
 }).join('');
 let paper='<article class="gtq-paper"><header><h1>GLOBAL TECHNOLOGY</h1><p>EDILIZIA · IMPIANTI · INFISSI</p></header>'+
 '<h2>PREVENTIVO '+esc(q.number||'—')+'</h2><p><b>Cliente:</b> '+esc(q.client)+'<br><b>Oggetto:</b> '+esc(q.name)+'<br><b>Data:</b> '+esc(q.date||'')+'</p>'+
 body+'<div class="gtq-print-total"><h3>Riepilogo</h3><div class="gtq-print-line"><span>Imponibile</span><b>'+euro(t.subtotal)+'</b></div>'+
 '<div class="gtq-print-line"><span>IVA</span><b>'+euro(t.vat)+'</b></div>'+
 '<div class="gtq-print-line"><b>Totale offerta</b><b>'+euro(t.gross)+'</b></div></div>'+
 (q.notes?'<p>'+esc(q.notes)+'</p>':'')+
 '<p class="gtq-disclaimer">FAC-SIMILE DIMOSTRATIVO. PDF tecnico originale e disegni non ancora integrati. Verificare sempre le aliquote IVA.</p></article>';
 document.getElementById('modal-root').innerHTML='<div class="modal" id="gtqPrintModal"><div class="dialog" style="width:min(900px,100%)" role="dialog" aria-modal="true" aria-label="Anteprima preventivo">'+
 '<div class="dialog-h"><h2>Anteprima preventivo · '+esc(q.number||q.name)+'</h2><button class="close" type="button" id="gtqClose">×</button></div>'+
 '<div class="dialog-b">'+paper+'</div><div class="dialog-f"><button class="btn" type="button" id="gtqCancel">Chiudi</button>'+
 '<button class="btn primary" type="button" id="gtqPrint">Stampa / Salva PDF</button></div></div></div>';
 document.getElementById('gtqClose').onclick=C.closeModal;
 document.getElementById('gtqCancel').onclick=C.closeModal;
 document.getElementById('gtqPrint').onclick=()=>window.print();
}
document.addEventListener('click',function(ev){
 let el=ev.target.closest('[data-qopen],[data-qcopy],[data-qposition],[data-qduppos],[data-qdelpos],[data-qfilter],[data-qaction]');
 if(!el)return;
 if(el.dataset.qopen){current=el.dataset.qopen;C.go('preventivi');return;}
 if(el.dataset.qcopy){copy(el.dataset.qcopy);return;}
 if(el.dataset.qfilter){filter=el.dataset.qfilter;C.render();return;}
 if(el.dataset.qposition!==undefined){positionForm(Number(el.dataset.qposition));return;}
 if(el.dataset.qduppos!==undefined){let q=get(current),i=Number(el.dataset.qduppos);if(q&&q.positions[i]){let p=JSON.parse(JSON.stringify(q.positions[i]));p.id=C.uid();q.positions.splice(i+1,0,p);q.updated=new Date().toISOString();C.save();C.render();}return;}
 if(el.dataset.qdelpos!==undefined){let q=get(current),i=Number(el.dataset.qdelpos);if(q&&q.positions[i]&&confirm('Eliminare questa posizione?')){q.positions.splice(i,1);q.updated=new Date().toISOString();C.save();C.render();}return;}
 let a=el.dataset.qaction;
 if(a==='new')headerForm();
 else if(a==='import')importJson();
 else if(a==='back'){current=null;C.render();}
 else if(a==='edit')headerForm(current);
 else if(a==='add-pos')positionForm(null);
 else if(a==='preview')preview();
 else if(a==='create-site')createSite();
 else if(a==='export')exportJson();
 else if(a==='copy')copy(current);
 else if(a==='delete')remove();
});
window.GTQuotes={render:render,price:price,vat:vat,ready:ready};
if(window.location.hash==='#preventivi')C.go('preventivi');
})();