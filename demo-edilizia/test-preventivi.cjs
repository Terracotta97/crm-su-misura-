'use strict';
/* Il modulo Preventivi lancia il gestionale Python originale sulla rete locale.
 * Non deve presentare funzioni cloud inesistenti e non deve contenere codice privato.
 */
const fs=require('node:fs');
const assert=require('node:assert/strict');
const path=require('node:path');
const {JSDOM,VirtualConsole}=require('jsdom');
const main=fs.readFileSync(path.join(__dirname,'index.html'),'utf8');
const quote=fs.readFileSync(path.join(__dirname,'preventivi','index.html'),'utf8');
const errors=[];
const v=new VirtualConsole();
v.on('jsdomError',e=>errors.push(e.message));
const dom=new JSDOM(quote,{url:'https://demo-azienda.test/demo-edilizia/preventivi/',runScripts:'dangerously',virtualConsole:v});
const {document}=dom.window;
const input=document.getElementById('serverUrl');
assert.ok(input,'Indirizzo gestionale mancante');
const status=document.getElementById('message');
let target='';
dom.window.HTMLAnchorElement.prototype.click=function(){target=this.href;};
function action(button,url){
  input.value=url;target='';
  document.getElementById(button).click();
  return {msg:status.textContent,target};
}
assert.match(document.title,/Global Technology/);
assert.match(main,/<button data-nav="preventivi"><span class="glyph">▣<\/span> Preventivi<\/button>/);
assert.doesNotMatch(main,/<a class="nav-extra"[^>]*>[^<]*Preventivi/,'Il menu non deve più aprire una pagina esterna');
assert.match(quote,/applicazione originale/i);
assert.match(quote,/NON|non sincronizza automaticamente/i);
assert.doesNotMatch(quote,/fetch\s*\(\s*['"]\/api/,'Il modulo non può chiamare un backend API inesistente');
const ok=action('openServer','http://127.0.0.1:8768/');
assert.equal(ok.target,'http://127.0.0.1:8768/','Non si apre il server locale');
const office=action('saveServer','http://192.168.1.45:8768/');
assert.match(office.msg,/salvato/i);
assert.equal(dom.window.localStorage.getItem('global-technology-preventivi-server-url'),'http://192.168.1.45:8768/');
assert.equal(action('openServer','http://10.1.0.20:8768/').target,'http://10.1.0.20:8768/');
assert.equal(action('openServer','http://172.16.0.20:8768/').target,'http://172.16.0.20:8768/');
assert.equal(action('openServer','https://preventivi.example.com/').target,'https://preventivi.example.com/');
for(const bad of [
 'javascript:alert(1)',
 'file:///etc/passwd',
 'http://example.com:8768/',
 'http://localhost:9000/',
 'http://foo:password@192.168.1.45:8768/',
 'http://192.168.1.45:8768/api/delete'
]){
  const failed=action('openServer',bad);
  assert.equal(failed.target,'','Accettato indirizzo non sicuro: '+bad);
  assert.ok(status.className==='error','Manca il messaggio per indirizzo non valido: '+bad);
}

/* La voce Preventivi è ora una VERA pagina del menu laterale nella demo. */
const mainDom=new JSDOM(main,{url:'https://demo-azienda.test/demo-edilizia/',runScripts:'dangerously',virtualConsole:v});
mainDom.window.scrollTo=()=>{};
const screen=mainDom.window.document;
const menu=screen.querySelector('button[data-nav="preventivi"]');
assert.ok(menu,'Voce Preventivi non presente come pagina del menu');
menu.click();
assert.match(screen.getElementById('content').textContent,/Gestionale preventivi originale|gestionale preventivi originale/i,'Pagina Preventivi non visualizzata');
assert.ok(menu.classList.contains('active'),'Il menu Preventivi non risulta selezionato');
assert.ok(screen.getElementById('preventivi-server-url'),'Campo indirizzo del programma mancante nella pagina di menu');
assert.match(screen.getElementById('content').textContent,/Importazione e lettura PDF dei fornitori/i);
assert.match(screen.getElementById('content').textContent,/I prossimi passi per metterlo online/i);
let launched='';
mainDom.window.HTMLAnchorElement.prototype.click=function(){launched=this.href;};
const address=screen.getElementById('preventivi-server-url');
address.value='http://192.168.1.80:8768/';
screen.querySelector('[data-action="save-preventivi-address"]').click();
assert.equal(mainDom.window.localStorage.getItem('global-technology-preventivi-server-url'),'http://192.168.1.80:8768/');
assert.match(screen.getElementById('preventivi-server-status').textContent,/salvato/i);
screen.querySelector('[data-nav="dashboard"]').click();
menu.click();
assert.equal(screen.getElementById('preventivi-server-url').value,'http://192.168.1.80:8768/','Indirizzo non ricordato dopo la navigazione');
screen.querySelector('[data-action="open-preventivi-original"]').click();
assert.equal(launched,'http://192.168.1.80:8768/','Pulsante di accesso non funziona');
screen.getElementById('preventivi-server-url').value='javascript:alert(1)';
launched='';
screen.querySelector('[data-action="open-preventivi-original"]').click();
assert.equal(launched,'','URL non sicuro accettato');
assert.ok(screen.getElementById('preventivi-server-status').classList.contains('error'),'Manca errore per indirizzo non valido');
mainDom.window.close();

assert.equal(document.querySelector('.back').getAttribute('href'),'../');
assert.deepEqual(errors,[],'Errori del browser simulato');
dom.window.close();
console.log('OK: Preventivi come pagina del menu, collegamento all’app Python originale, IP LAN, salvataggio indirizzo e blocco URL non consentiti.');
