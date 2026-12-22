// Carga la extensión real y sirve mock.html en la URL del ABC vía intercepción (no hay tráfico al sitio real).
const puppeteer=require('puppeteer-core'),fs=require('fs'),path=require('path');
const EXT=path.resolve(__dirname,'..');
const MOCK=fs.readFileSync(path.join(EXT,'test','mock.html'),'utf8');
const EJ=fs.readFileSync(path.join(EXT,'ejemplo.json'),'utf8');
const DJ=fs.readFileSync(path.join(EXT,'ejemplo_dejayam.json'),'utf8');
const FG=fs.readFileSync(path.join(EXT,'ejemplo_fines2_gestion.json'),'utf8');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',pipe:true,enableExtensions:true,args:['--no-sandbox']});
 await b.installExtension(EXT);
 const p=await b.newPage(); let external=0;
 await p.setRequestInterception(true);
 p.on('request',r=>{ if(r.url().startsWith('https://misaplicaciones5.abc.gob.ar/')) r.respond({status:200,contentType:'text/html; charset=utf-8',body:MOCK}); else {external++; r.abort();} });
 await p.goto('https://misaplicaciones5.abc.gob.ar/SistemaProvincialTitulos/jsps/administracionEstabTitulos.jsp');
 await p.waitForFunction(()=>document.getElementById('abcx-host'),{timeout:8000});
 console.log('panel inyectado por la extensión real: OK');
 const sr=(sel)=>p.evaluate(s=>document.getElementById('abcx-host').shadowRoot.querySelector(s).click(),sel);
 await p.evaluate(t=>{const ta=document.getElementById('abcx-host').shadowRoot.querySelector('#abcx-json');ta.value=t;ta.dispatchEvent(new Event('input'));},EJ);
 await sleep(600);
 await p.click('#m-nuevo'); await sleep(700);
 await sr('#b-doc'); await sr('#b-bus'); await p.waitForFunction(()=>document.getElementById('alumnoDatos').style.display===''); await sr('#b-alu'); await sleep(300);
 console.log('fecha:',await p.$eval('#fechaNacimientoAbm',e=>e.value),'plan:',await p.$eval('#idOfertaAbm',e=>e.value));
 console.log('puente MAIN world (jQuery de la página):',await p.evaluate(()=>JSON.stringify(window.__jq)));
 await p.click('#m-cerrar'); await p.click('#m-notas'); await sleep(1000);
 await sr('#b-fill'); await sleep(400);
 console.log('notas con valor (incluye 1 ya cargada):',await p.evaluate(()=>[...document.querySelectorAll('[id^=nuevoDecimal]')].filter(e=>e.value).length),'clics:',await p.evaluate(()=>JSON.stringify(window.__clicks)),'submits:',await p.evaluate(()=>window.__submits));
 // DEJAyAM con la extensión real
 await p.evaluate(t=>{const ta=document.getElementById('abcx-host').shadowRoot.querySelector('#abcx-json');ta.value=t;ta.dispatchEvent(new Event('input'));},DJ);
 await sleep(600); await p.click('#m-notas-dj'); await sleep(1000); await sr('#b-fill'); await sleep(500);
 console.log('DEJAyAM: textuales APROBADO tildados:',await p.evaluate(()=>[...document.querySelectorAll('[id^=checkTextual]')].filter(e=>e.checked&&document.getElementById(e.id.replace('checkTextual','nuevoTextual')).value==='APROBADO').length),
   'decimales:',await p.evaluate(()=>[...document.querySelectorAll('[id^=nuevoDecimal]')].filter(e=>/^\d+\.\d\d$/.test(e.value)).length),
   'clics:',await p.evaluate(()=>JSON.stringify(window.__clicks)),'submits:',await p.evaluate(()=>window.__submits));
 // FINES 2 Gestión con la extensión real
 await p.evaluate(t=>{const ta=document.getElementById('abcx-host').shadowRoot.querySelector('#abcx-json');ta.value=t;ta.dispatchEvent(new Event('input'));},FG);
 await sleep(600); await p.click('#m-notas-g'); await sleep(1000); await sr('#b-fill'); await sleep(500);
 console.log('Gestión: textuales APROBADO:',await p.evaluate(()=>[...document.querySelectorAll('[id^=checkTextual]')].filter(e=>e.checked&&document.getElementById(e.id.replace('checkTextual','nuevoTextual')).value==='APROBADO').length),
   'decimales 2°-3°:',await p.evaluate(()=>[...document.querySelectorAll('[id^=nuevoDecimal]')].filter(e=>/^\d+\.\d\d$/.test(e.value)).length),
   'id 26742:',await p.evaluate(()=>document.getElementById('nuevoDecimal26742')&&document.getElementById('nuevoDecimal26742').value),
   'clics:',await p.evaluate(()=>JSON.stringify(window.__clicks)),'submits:',await p.evaluate(()=>window.__submits));
 // persistencia en chrome.storage.local
 await p.reload(); await p.waitForFunction(()=>document.getElementById('abcx-host')); await sleep(800);
 console.log('JSON restaurado desde chrome.storage tras recargar:',await p.evaluate(()=>document.getElementById('abcx-host').shadowRoot.querySelector('#abcx-json').value.length>100));
 console.log('requests externos bloqueados:',external);
 await b.close();})().catch(e=>{console.error(e);process.exit(1)});
