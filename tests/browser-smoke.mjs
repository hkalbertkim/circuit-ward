import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {levels} from '../src/levels.js';
import {solutions} from '../src/engine.js';
const app=process.env.CW_URL||'http://127.0.0.1:18747';
const endpoint=process.env.CDP_ENDPOINT||'http://127.0.0.1:52034';
const version=await (await fetch(endpoint+'/json/version')).json();
const ws=new WebSocket(version.webSocketDebuggerUrl);
await new Promise((resolve,reject)=>{ws.addEventListener('open',resolve,{once:true});ws.addEventListener('error',reject,{once:true});});
let n=0;const pending=new Map(),errors=[];
ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.id&&pending.has(m.id)){const p=pending.get(m.id);pending.delete(m.id);m.error?p.reject(Error(m.error.message)):p.resolve(m.result);}if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.text+' '+(m.params.exceptionDetails.exception?.description||''));});
function send(method,params={},sessionId){const id=++n;return new Promise((resolve,reject)=>{pending.set(id,{resolve,reject});ws.send(JSON.stringify({id,method,params,...(sessionId?{sessionId}:{})}));});}
let context,target,session;
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function ev(expression){const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true},session);if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value;}
async function click(sel){const rect=await ev(`(()=>{const e=document.querySelector(${JSON.stringify(sel)});if(!e||e.disabled)throw Error('Not actionable: '+${JSON.stringify(sel)});e.scrollIntoView({block:'center'});const r=e.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()`);await send('Input.dispatchMouseEvent',{type:'mousePressed',button:'left',clickCount:1,...rect},session);await send('Input.dispatchMouseEvent',{type:'mouseReleased',button:'left',clickCount:1,...rect},session);await wait(90);}
const lcd=()=>ev("document.querySelector('.meter-lcd strong')?.textContent");
const status=()=>ev("document.querySelector('#test-status')?.textContent");
try{
 await fs.mkdir('artifacts',{recursive:true});
 context=(await send('Target.createBrowserContext')).browserContextId;
 target=(await send('Target.createTarget',{url:'about:blank',browserContextId:context})).targetId;
 session=(await send('Target.attachToTarget',{targetId:target,flatten:true})).sessionId;
 await send('Page.enable',{},session);await send('Runtime.enable',{},session);
 await send('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false},session);
 await send('Page.navigate',{url:app+'/?case=13&judge=1'},session);
 for(let i=0;i<50;i++){if(await ev("Boolean(document.querySelector('#meter-read'))"))break;await wait(100)}
 assert.equal(await ev("document.querySelectorAll('.mission').length"),15);
 assert.match(await ev("document.querySelector('h1').textContent"),/Missing Rail/);
 await ev("window.scrollTo(0,0)");await wait(150);
 assert.equal(await ev("document.querySelector('#meter-read').getBoundingClientRect().bottom<=innerHeight"),true,'meter reading control must be above fold at desktop');
 assert.equal(await ev("document.querySelectorAll('.part svg').length"),0,'no decorative component SVG');
 await fs.writeFile('artifacts/night-shift-start-desktop.png',Buffer.from((await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false},session)).data,'base64'));
 await click('[data-mode="ohm"]');await click('[data-pad="bus"]');await click('#meter-read');assert.equal(await lcd(),'0.50 Ω');
 await click('[data-mode="continuity"]');await click('#meter-read');assert.equal(await lcd(),'BEEP');
 await click('#power-toggle');await click('#meter-read');assert.equal(await lcd(),'LOCK');assert.equal(await ev("document.querySelectorAll('.part:not([disabled])').length"),0);
 await click('[data-mode="dcv"]');await click('#meter-read');assert.equal(await lcd(),'0.20 V');
 await click('#run');assert.equal(await status(),'CHECK FAILED');
 await click('#power-toggle');await click('[data-slot="1"]');await click('[data-part="donor-module"]');await click('#meter-read');assert.equal(await lcd(),'0.00 V');
 await click('[data-mode="ohm"]');await click('#meter-read');assert.equal(await lcd(),'120.00 Ω');assert.match(await ev("document.querySelector('.evidence-strip').textContent"),/0.50 Ω → 120.00 Ω/);
 await click('#power-toggle');await click('[data-mode="dcv"]');await click('#meter-read');assert.equal(await lcd(),'11.98 V');
 await click('#run');assert.equal(await status(),'PASS');assert.match(await ev("document.querySelector('#outcome').textContent"),/DEVICE REVIVED/);assert.match(await ev("document.querySelector('#outcome').textContent"),/BEFORE \/ AFTER VERIFIED/);assert.match(await ev("document.querySelector('#bench-result').textContent"),/CASE CLOSED/);
 await ev("window.scrollTo(0,0)");await wait(100);
 await fs.writeFile('artifacts/power-lab-desktop.png',Buffer.from((await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false},session)).data,'base64'));
 assert.equal(await ev("document.documentElement.scrollWidth<=window.innerWidth"),true);
 assert.equal(await ev("document.querySelector('#results').textContent.includes('00000000000')"),false);
 await click('[data-case="13"]');await click('[data-slot="2"]');await click('[data-part="donor-control"]');await click('#run');assert.equal(await status(),'CHECK FAILED');assert.match(await ev("document.querySelector('#outcome').textContent"),/Protected bus|Output rail/);
 await click('#power-toggle');await click('[data-slot="0"]');await click('[data-part="service-path"]');await click('#run');assert.equal(await status(),'PASS');
 await click('[data-case="14"]');await click('[data-slot="2"]');await click('[data-part="donor-control"]');await click('#run');assert.equal(await status(),'PASS');
 await click('[data-case="7"]');assert.equal(await ev("document.querySelector('#meter-lab').hidden"),true);
 await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true},session);
 await click('[data-case="12"]');await ev("window.scrollTo(0,0)");await wait(150);
 assert.equal(await ev("document.documentElement.scrollWidth<=window.innerWidth+1"),true);assert.equal(await ev("document.querySelector('#meter-lab').getBoundingClientRect().top<innerHeight"),true,'mobile meter starts in first viewport');await fs.writeFile('artifacts/night-shift-start-mobile.png',Buffer.from((await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false},session)).data,'base64'));
 await ev("document.querySelector('#meter-lab').scrollIntoView({block:'start'})");await wait(100);
 await fs.writeFile('artifacts/power-lab-mobile.png',Buffer.from((await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false},session)).data,'base64'));
 // Every authored case: actual reset, selection of a feasible configuration and diagnostic click.
 await send('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false},session);
 const allCases=[];
 for(const [i,l] of levels.entries()){
   await click('[data-case="'+i+'"]');
   assert.equal(await ev("document.querySelector('h1').textContent"),l.name);
   await click('#reset');
   const config=solutions(l)[0];assert.ok(config,l.id+' has feasible configuration');
   for(const [slotIndex,slot] of l.slots.entries()){
     await click('[data-slot="'+slotIndex+'"]');
     await click('[data-part="'+config[slot.id]+'"]');
   }
   await click('#run');
   assert.equal(await status(),'PASS',l.id+' actual UI repair');
   assert.equal(await ev("document.documentElement.scrollWidth<=window.innerWidth+1"),true,l.id+' no horizontal overflow');
   allCases.push(l.id);
 }
 assert.equal(allCases.length,15);
 assert.deepEqual(errors,[]);
 console.log(JSON.stringify({passed:true,cases:15,allCasesPassed:allCases,browser:version.Browser,checks:['real UI navigation','probe readings before/after','continuity','powered resistance interlock','powered replacement lock','short case repair','double-fault failure/recovery','tablet repair','desktop meter action above fold','no decorative part SVG','matched baseline evidence','visible repair ribbon','mobile meter starts above fold','mobile overflow','no JS exceptions'],screenshots:['artifacts/night-shift-start-desktop.png','artifacts/night-shift-start-mobile.png','artifacts/power-lab-desktop.png','artifacts/power-lab-mobile.png']},null,2));
}finally{if(context)await send('Target.disposeBrowserContext',{browserContextId:context}).catch(()=>{});ws.close();}
