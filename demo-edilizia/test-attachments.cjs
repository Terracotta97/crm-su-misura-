'use strict';
/* Test indipendenti di persistenza, anteprima, download e backup degli allegati.
 * IndexedDB simulato condiviso tra due sessioni JSDOM, come dopo il reload della pagina.
 */
const fs=require('fs');
const assert=require('node:assert/strict');
const {Blob:NodeBlob}=require('node:buffer');
const {JSDOM,VirtualConsole}=require('jsdom');
const {indexedDB}=require('fake-indexeddb');
const html=fs.readFileSync(__dirname+'/index.html','utf8');
const errors=[];
const v=new VirtualConsole();
v.on('jsdomError',e=>errors.push(e.message));
let downloadedName='',lastBlob=null,filePickerPromise=null,alerts=[];
function wait(ms=30){return new Promise(resolve=>setTimeout(resolve,ms));}
function makeDom(saved){
 const dom=new JSDOM(html,{
   url:'https://demo-allegati.global-technology.test/',
   runScripts:'dangerously',
   pretendToBeVisual:true,
   virtualConsole:v,
   beforeParse(window){
     window.indexedDB=indexedDB;
     window.Blob=NodeBlob;
     window.FileReader=class {
       async readAsDataURL(blob){
         try{const b=Buffer.from(await blob.arrayBuffer());this.result='data:'+(blob.type||'application/octet-stream')+';base64,'+b.toString('base64');if(this.onload)this.onload();}
         catch(e){this.error=e;if(this.onerror)this.onerror();}
       }
       async readAsText(blob){
         try{this.result=await blob.text();if(this.onload)this.onload();}
         catch(e){this.error=e;if(this.onerror)this.onerror();}
       }
     };
     if(saved)window.localStorage.setItem('edilia-demo-v1',saved);
   }
 });
 dom.window.scrollTo=()=>{};
 dom.window.alert=(txt)=>{alerts.push(String(txt));};
 dom.window.confirm=()=>true;
 dom.window.URL.createObjectURL=(blob)=>{lastBlob=blob;return 'blob:demo-foto';};
 dom.window.URL.revokeObjectURL=()=>{};
 dom.window.HTMLAnchorElement.prototype.click=function(){downloadedName=this.download;};
 return dom;
}
function click(doc,q){const el=doc.querySelector(q);assert.ok(el,'Non trovato: '+q);el.click();return el;}
function store(win){const s=JSON.parse(win.localStorage.getItem('edilia-demo-v1'));assert.ok(s);return s;}
function fakeFile(name,type,text){
 const f=new NodeBlob([text],{type:type});
 Object.defineProperty(f,'name',{value:name,configurable:true});
 return f;
}
async function dbGet(id){
 return new Promise((resolve,reject)=>{
  const req=indexedDB.open('edilia-demo-attachments',1);
  req.onerror=()=>reject(req.error);
  req.onsuccess=()=>{
   const db=req.result;
   const tr=db.transaction('files','readonly');
   const get=tr.objectStore('files').get(id);
   get.onsuccess=()=>{resolve(get.result);};
   get.onerror=()=>reject(get.error);
   tr.oncomplete=()=>db.close();
  };
 });
}
function installPicker(win,file){
 const proto=win.HTMLInputElement.prototype;
 const orig=proto.click;
 proto.click=function(){
   if(this.type==='file'&&this.multiple){
     Object.defineProperty(this,'files',{configurable:true,value:[file]});
     filePickerPromise=Promise.resolve(this.onchange());
     return;
   }
   return orig.call(this);
 };
 return ()=>{proto.click=orig;};
}
(async()=>{
 // Carica un PDF di prova sul cantiere, non dati aziendali.
 let dom=makeDom();
 const pdf=fakeFile('bolla-145.pdf','application/pdf','%PDF-1.4 esempio pdf test');
 const restore=installPicker(dom.window,pdf);
 click(dom.window.document,'[data-nav="documenti"]');
 click(dom.window.document,'[data-upload-kind="site"]');
 assert.ok(filePickerPromise,'Il pulsante Allega non apre la selezione file');
 await filePickerPromise;
 restore();
 let state=store(dom.window);
 assert.equal(state.attachments.length,1,'Metadata file non salvati nel browser');
 let meta=state.attachments[0];
 assert.equal(meta.ownerType,'site');
 assert.equal(meta.name,'bolla-145.pdf');
 const storedBlob=await dbGet(meta.id);
 assert.ok(storedBlob,'PDF non salvato in IndexedDB');
 assert.equal(await storedBlob.text(),'%PDF-1.4 esempio pdf test','Contenuto PDF alterato');
 assert.match(dom.window.document.getElementById('content').textContent,/bolla-145.pdf/);
 const saved=dom.window.localStorage.getItem('edilia-demo-v1');
 dom.window.close();
 // Riapertura (nuovo DOM) con IndexedDB persistente e localStorage recuperato.
 dom=makeDom(saved);
 click(dom.window.document,'[data-nav="documenti"]');
 assert.match(dom.window.document.getElementById('content').textContent,/bolla-145.pdf/,'Documento sparito dopo riapertura');
 click(dom.window.document,'[data-preview-file="'+meta.id+'"]');
 await wait();
 assert.ok(dom.window.document.querySelector('#filePreviewModal iframe'),'Anteprima PDF non disponibile');
 click(dom.window.document,'#closeFilePreview');
 click(dom.window.document,'[data-download-file="'+meta.id+'"]');
 await wait();
 assert.equal(downloadedName,'bolla-145.pdf','Download non funziona');

 // Export deve includere bytes e non soltanto il nome file.
 click(dom.window.document,'[data-nav="dashboard"]');
 click(dom.window.document,'[data-action="export-data"]');
 await wait(100);
 assert.match(downloadedName,/global-technology-demo-completa-.*\.json/,'Backup completo non creato');
 assert.ok(lastBlob);
 const payload=JSON.parse(await lastBlob.text());
 assert.equal(payload.formatVersion,3);
 assert.equal(payload.files.length,1,'Il PDF non è nel backup');
 assert.equal(payload.files[0].id,meta.id);
 assert.ok(payload.files[0].dataURL.includes(Buffer.from('%PDF-1.4 esempio pdf test').toString('base64')));
 // Reset seguito da import e recupero dei byte PDF.
 click(dom.window.document,'[data-action="reset"]');
 assert.equal(store(dom.window).attachments.length,0);
 const doc=dom.window.document;
 const create=doc.createElement.bind(doc);
 let chosenInput;
 doc.createElement=function(tag){
   const el=create(tag);
   if(tag==='input'){
     chosenInput=el;
     el.click=()=>{};
   }
   return el;
 };
 click(doc,'[data-action="import-data"]');
 assert.ok(chosenInput);
 const file=fakeFile('backup.json','application/json',JSON.stringify(payload));
 Object.defineProperty(chosenInput,'files',{configurable:true,value:[file]});
 await chosenInput.onchange();
 await wait(100);
 const restored=store(dom.window);
 assert.equal(restored.attachments.length,1,'Import non ha ricreato la lista documenti');
 assert.equal(restored.attachments[0].name,'bolla-145.pdf');
 const restoredBlob=await dbGet(restored.attachments[0].id);
 assert.ok(restoredBlob);
 assert.equal(await restoredBlob.text(),'%PDF-1.4 esempio pdf test','Il PDF ripristinato differisce dall’originale');
 doc.createElement=create;
 click(doc,'[data-nav="documenti"]');
 click(doc,'[data-download-file="'+restored.attachments[0].id+'"]');
 await wait();
 assert.equal(downloadedName,'bolla-145.pdf','Download dopo restore non riuscito');
 // File non ammessi: devono essere rifiutati senza registrazioni fantasma.
 const before=store(dom.window).attachments.length;
 const invalid=fakeFile('rischioso.html','text/html','<script>alert(1)</script>');
 const unpatch=installPicker(dom.window,invalid);
 click(doc,'[data-upload-kind="site"]');
 await filePickerPromise;
 unpatch();
 assert.equal(store(dom.window).attachments.length,before,'File HTML non valido registrato erroneamente');
 assert.ok(alerts.some(s=>s.includes('Formato non supportato')),'Errore di validazione non mostrato');
 assert.deepEqual(errors,[],'Errori runtime: '+JSON.stringify(errors));
 dom.window.close();
 console.log('OK: upload PDF, IndexedDB persistente dopo riapertura, anteprima, download, backup con bytes, ripristino e file non ammessi.');
})().catch(err=>{console.error(err);process.exitCode=1;});
