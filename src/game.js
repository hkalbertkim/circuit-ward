import {levels} from './levels.js';
import {evaluate,solutions,combinations} from './engine.js';
import {readMeter,powerState,testpoints} from './power-lab.js';
import {createNotebook,recordMeasurement,recordReplacement,compareEvidence} from './diagnosis-notebook.js';
const $=id=>document.getElementById(id);
const key='circuit-ward-progress-v1';
let saved={};try{saved=JSON.parse(localStorage.getItem(key)||'{}')||{}}catch{}
let index=Math.max(0,Math.min(levels.length-1,Math.trunc(Number(new URLSearchParams(location.search).get('case')||1))-1||0)),selected={},activeSlot=0,report=null,judging=new URLSearchParams(location.search).has('judge'),attempts=0;
const level=()=>levels[index];
let meterMode="dcv",red="vin",black="gnd",lead="red",energized=false,reading=null,notebook=createNotebook();
selected={...(level().initial||{})};
const item=id=>level().slots.find(s=>s.id===id)?.parts.find(p=>p.id===selected[id]);
const metricRange=n=>String(Number(n.toFixed(5)));
const html=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const partCategories={battery:'DC SOURCE',resistor:'RESISTANCE / RAIL',contact:'CONNECTION',fan:'AIRFLOW',mount:'MOUNT',power:'POWER CONTROL'};
function partCategory(type){return html(partCategories[type]||'SALVAGE PART')}
function board(){
 const l=level(),on=report?.pass===true;
 if(l.kind==='power'){
  renderPowerBoard();
 }else if(l.kind==='thermal'){
 const f=item('fan'),mount=item('mount'),p=item('power');
 $('board').className='board '+(on?'active':'');
 $('board').innerHTML='<svg viewBox="0 0 520 270" role="img" aria-label="Fictional cooling assembly schematic"><defs><pattern id="fins" width="7" height="7" patternUnits="userSpaceOnUse"><path d="M0 0V7" stroke="#8b9b92" stroke-width="3"/></pattern></defs><rect x="70" y="42" width="370" height="184" rx="12" fill="#30473a" stroke="#698775" stroke-width="2"/><path d="M78 62h345v143H78z" fill="none" stroke="#6b9470" stroke-dasharray="2 5"/><rect x="85" y="56" width="280" height="154" rx="8" fill="#4b5650" stroke="#98a69a"/><rect x="94" y="66" width="262" height="135" fill="url(#fins)" opacity=".65"/><rect x="172" y="109" width="104" height="58" rx="5" fill="#334238" stroke="#b0c2a6" stroke-width="2"/><text x="224" y="132" text-anchor="middle" class="board-label">CORE</text><text x="224" y="151" text-anchor="middle" fill="#dfebd7" font-size="12">'+l.watts+' W</text>'+[0,1,2,3,4].map(i=>'<rect x="380" y="'+(65+i*29)+'" width="42" height="22" rx="3" fill="#242e28" stroke="#80977c"/>').join('')+'<text x="401" y="220" text-anchor="middle" class="board-label">BOARD</text><rect x="40" y="70" width="27" height="128" rx="4" fill="#66736c"/><path d="M75 226h200v12H75z" fill="#bda15d"/><rect x="446" y="112" width="24" height="38" rx="3" fill="#89978a"/><path d="M470 128h20v82h-30" stroke="'+(p?'#b0eb9d':'#9e7664')+'" stroke-width="3" fill="none" stroke-dasharray="'+(p?'0':'5 4')+'"/><text x="490" y="224" text-anchor="end" class="board-label">'+(p?'POWER':'NO POWER')+'</text>'+(f?'<g transform="translate(225 137)"><circle r="76" fill="#18231e" stroke="#b4c7b1" stroke-width="3"/><g class="rotor" fill="#839f87">'+[0,72,144,216,288].map(a=>'<path transform="rotate('+a+')" d="M0 0Q-24-62 5-62Q41-59 0 0Z"/>').join('')+'</g><circle r="17" fill="#c4d4ba"/><circle r="8" fill="#455c47"/></g>':'<circle cx="225" cy="137" r="76" fill="none" stroke="#e8bb72" stroke-dasharray="7 7"/><text x="225" y="95" text-anchor="middle" fill="#e8bb72" font-size="12">MISSING FAN</text>')+(mount?'<path d="M111 55L339 219M339 55L111 219" stroke="'+(mount.secure?'#e8bb72':'#ff8c78')+'" stroke-width="5" opacity=".8"/>':'')+'<text x="72" y="28" class="board-label">COOLING ASSEMBLY · EDUCATIONAL MODEL</text><text x="445" y="252" text-anchor="end" class="board-label">'+(on?'LOAD TEST PASSED':'INSTALL PARTS TO TEST')+'</text></svg>';
 }else{
 const source=item('source'),res=item('resistor'),ct=item('contact');
 const wire=on?'#b0eb9d':'#739082';
 $('board').className='board '+(on?'active':'');
 $('board').innerHTML='<svg viewBox="0 0 520 270" role="img" aria-label="Low voltage series circuit schematic"><rect x="45" y="40" width="430" height="190" rx="13" fill="#233c30" stroke="#5a7e68" stroke-width="2"/><path d="M125 104V79H210M310 79H394V194H295M245 194H125V142" fill="none" stroke="'+wire+'" stroke-width="4" stroke-linecap="round"/><circle cx="125" cy="104" r="4" fill="#d3c491"/><circle cx="125" cy="142" r="4" fill="#d3c491"/><path d="M101 114h48m-39 17h30" stroke="'+(source?'#e2d4ab':'#8c9b90')+'" stroke-width="4"/><text x="125" y="171" class="board-label" text-anchor="middle">'+(source?source.volts+' V':'SOURCE')+'</text><path d="M210 79l9-14 12 28 12-28 12 28 12-28 12 28 12-28 11 14h8" stroke="'+(res?'#e8bb72':'#7d8e83')+'" stroke-width="3" fill="none" stroke-linejoin="round"/><text x="260" y="58" text-anchor="middle" class="board-label">'+(res?res.ohms+' Ω':'SERIES PATH')+'</text><circle cx="394" cy="136" r="32" fill="'+(on?'#d5e89833':'#192822')+'" stroke="'+(on?'#d5e898':'#8ca293')+'" stroke-width="2"/><path d="M379 121l30 30m0-30-30 30" stroke="'+(on?'#e1f7a3':'#8ca293')+'" stroke-width="3"/><text x="394" y="182" class="board-label" text-anchor="middle">LOAD</text><circle cx="245" cy="194" r="5" fill="#d1c39c"/><circle cx="295" cy="194" r="5" fill="#d1c39c"/><path d="M245 194L295 '+(ct&&!ct.open?'194':'175')+'" stroke="'+(ct&&!ct.open?'#d1c39c':'#8da499')+'" stroke-width="3"/><text x="270" y="218" class="board-label" text-anchor="middle">CONTACT</text><text x="46" y="28" class="board-label">LOW VOLTAGE · SERIES MODEL</text><text x="474" y="252" text-anchor="end" class="board-label">'+(on?'CIRCUIT RESTORED':'POWER OFF')+'</text></svg>';
 }
 $('bench-state').textContent=l.kind==='power'?(energized?(on?'POWER · PASS':'VIRTUAL POWER ON'):'VIRTUAL POWER OFF'):on?'LOAD TEST PASSED':report?'TEST COMPLETE':'POWER OFF';
}
function renderPowerBoard(){
 const labels=[['VIN',55,78],['BUS',170,78],['STBY',285,78],['EN',400,78],['OUT',465,185],['GND',55,215]];
 const live=energized?'#a9dba2':'#668073';
 $('board').className='board';
 $('board').innerHTML='<svg viewBox="0 0 520 260" role="img" aria-label="Fictional functional power map with selectable test points"><rect x="15" y="22" width="490" height="216" rx="13" fill="#263d30" stroke="#60806a"/><path d="M55 78H170H285H400V185H465M55 215H465" fill="none" stroke="'+live+'" stroke-width="3"/><rect x="83" y="56" width="60" height="44" rx="5" fill="#3c5144" stroke="#c7bc8d"/><text x="113" y="82" text-anchor="middle" class="board-label">PATH</text><rect x="199" y="55" width="59" height="46" rx="5" fill="#394a40" stroke="#c7bc8d"/><text x="228" y="81" text-anchor="middle" class="board-label">REG</text><rect x="316" y="54" width="57" height="48" rx="5" fill="#27332e" stroke="#c7bc8d"/><text x="344" y="81" text-anchor="middle" class="board-label">CTRL</text><path d="M170 78v52m-17 0h34m-34 10h34m-17 0v75" stroke="#c7bc8d" stroke-width="3" fill="none"/><text x="160" y="160" text-anchor="end" class="board-label">FILTER</text><rect x="383" y="124" width="34" height="44" rx="4" fill="#25322a" stroke="#b4c6ac"/><text x="376" y="150" text-anchor="end" class="board-label">GATE</text>'+labels.map(([n,x,y])=>{const k=n.toLowerCase(),isRed=red===k,isBlack=black===k;return '<g class="board-pad" data-pad="'+k+'" role="button" tabindex="0" aria-label="Place '+lead+' probe at '+n+'"><circle cx="'+x+'" cy="'+y+'" r="19" fill="transparent"/>'+(isBlack?'<circle cx="'+x+'" cy="'+y+'" r="13" fill="none" stroke="#c0c6c1" stroke-width="2"/>':'')+(isRed?'<circle cx="'+x+'" cy="'+y+'" r="10" fill="none" stroke="#ff8c78" stroke-width="2"/>':'')+'<circle cx="'+x+'" cy="'+y+'" r="6" fill="#e5c77d" stroke="#18231c" stroke-width="2"/><text x="'+x+'" y="'+(y-18)+'" text-anchor="middle" class="board-label">'+n+'</text></g>'}).join('')+'<text x="30" y="248" class="board-label">ISOLATED TRAINING BOARD · NO REAL BATTERY</text></svg>';
}
function sampleMeter(){
 if(level().kind!=='power')return;
 reading=readMeter(level(),selected,{mode:meterMode,red,black,energized});
 notebook=recordMeasurement(notebook,{...reading,mode:meterMode,red,black,energized});
 if(reading.beep){try{const a=new (window.AudioContext||window.webkitAudioContext)();const o=a.createOscillator(),g=a.createGain();o.frequency.value=950;g.gain.value=.045;o.connect(g);g.connect(a.destination);o.start();o.stop(a.currentTime+.12);o.onended=()=>a.close();}catch{}}
 renderMeter();
}
function renderMeter(){
 const el=$('meter-lab');if(level().kind!=='power'){el.hidden=true;return;}el.hidden=false;
 const modeLabel={dcv:'DC V',ohm:'Ω',continuity:'Continuity'};
 const choices=[['dcv','V⎓'],['ohm','Ω'],['continuity','Continuity']];
 const evidence=compareEvidence(notebook);
 el.innerHTML='<div class="meter-shell"><div class="meter-head"><div><b>VIRTUAL MULTIMETER</b><small>Isolated model · readings kept for this case session</small></div><button class="ghost" id="power-toggle" aria-pressed="'+energized+'">'+(energized?'⏻ Power ON':'⏻ Power OFF')+'</button></div><div class="meter-lcd" aria-live="polite"><small>'+modeLabel[meterMode]+' · '+(energized?'LIVE':'DISCONNECTED')+'</small><strong>'+html(reading?.display||'— —')+'</strong></div><div class="meter-modes">'+choices.map(([id,label])=>'<button class="ghost '+(meterMode===id?'meter-picked':'')+'" data-mode="'+id+'" aria-pressed="'+(meterMode===id)+'">'+label+'</button>').join('')+'</div><div class="probe-leads"><button class="probe red '+(lead==='red'?'lead-active':'')+'" data-lead="red" aria-pressed="'+(lead==='red')+'">RED / VΩ · '+red.toUpperCase()+'</button><button class="probe black '+(lead==='black'?'lead-active':'')+'" data-lead="black" aria-pressed="'+(lead==='black')+'">BLACK / COM · '+black.toUpperCase()+'</button></div><div class="point-grid">'+testpoints.map(p=>'<button class="test-point '+(red===p.id?'has-red ':'')+(black===p.id?'has-black':'')+'" data-node="'+p.id+'" title="'+html(p.description)+'">'+p.name+'</button>').join('')+'</div><button id="meter-read" class="primary meter-read">TAKE READING</button><p class="meter-note" aria-live="polite">'+html(reading?.note||'Choose a meter mode, select a lead and tap a gold test point on the board or below. Resistance and continuity require power OFF.')+'</p><div class="evidence-strip" aria-live="polite"><strong>'+(evidence.state==='COMPARED'?'BEFORE / AFTER':evidence.state==='REMEASURE'?'RECHECK THE SAME POINTS':'RECORD ORIGINAL READINGS')+'</strong><span>'+(evidence.pairs.length?html(evidence.pairs[0].before.display+' → '+evidence.pairs[0].after.display):evidence.state==='REMEASURE'?'Use the same mode, probes and power condition.':'Measure before replacing parts.')+'</span></div><details class="notebook"><summary>Evidence notebook ('+notebook.measurements.length+')</summary>'+[...notebook.measurements].reverse().map(n=>'<div class="note-row"><span>'+html((n.partRevision===notebook.currentRevision?'CURRENT':'HISTORY R'+n.partRevision)+' · '+n.mode+' · '+n.red.toUpperCase()+' − '+n.black.toUpperCase()+' · '+(n.energized?'ON':'OFF'))+'</span><b>'+html(n.display)+'</b></div>').join('')+'</details><p class="meter-safety">Training only. No live AC, current-jack mode, or real battery repair. Real boards may retain charge; low resistance alone does not identify a failed part.</p></div>';
}
function render(){
 const l=level();document.querySelector('.workspace').classList.toggle('power-workspace',l.kind==='power');
 const cost=l.slots.reduce((n,s)=>n+(item(s.id)?.cost||0),0);
 const tutorial=$('tutorial');
 if(tutorial){try{if(localStorage.getItem(key+'-tutorial')==='1')tutorial.hidden=true}catch{}}
 if(!tutorial){
  const main=$('main'),ticket=$('ticket');
  const guide=document.createElement('section');guide.id='tutorial';guide.className='tutorial';guide.setAttribute('aria-label','Quick start');
  guide.innerHTML='<div class="tutorial-kicker">FIRST NIGHT ON CALL</div><div><strong>Three moves, one less haunted gadget.</strong><span>Read the ticket → choose compatible salvage → run the model diagnostics. On power cases, measure first and keep the virtual supply off for Ω / continuity.</span></div><button class="tutorial-dismiss" type="button">Got it</button>';
  main.insertBefore(guide,ticket);guide.querySelector('button').addEventListener('click',()=>{guide.hidden=true;try{localStorage.setItem(key+'-tutorial','1')}catch{}});
  try{if(localStorage.getItem(key+'-tutorial')==='1')guide.hidden=true}catch{}
 }
 const completed=levels.filter(x=>saved[x.id]?.pass).length;
 $('progress-count').textContent=completed+'/'+levels.length;$('progress-bar').style.width=100*completed/levels.length+'%';
 let chapter='';$('missions').innerHTML=levels.map((x,i)=>{const title=x.chapter!==chapter?'<div class="chapter">'+html(x.chapter)+'</div>':'';chapter=x.chapter;return title+'<button data-case="'+i+'" class="mission '+(i===index?'current ':'')+(saved[x.id]?.pass?'done':'')+'" '+(i===index?'aria-current="step"':'')+'><span class="n">'+x.id+'</span><span>'+html(x.name)+'</span><span class="state">'+(saved[x.id]?.pass?'✓':'·')+'</span></button>'}).join('');
 $('ticket').innerHTML=(judging?'<div class="judge-banner">JUDGE MODE · Direct access to every case. Actual model calculations; no physical hardware claims. <button class="ghost" id="judge-demo">Open GPU case</button></div>':'')+'<div class="ticket"><div class="ticket-top"><div><div class="eyebrow">CASE '+l.id+' / '+html(l.chapter)+'</div><h1>'+html(l.name)+'</h1></div><div class="budget '+(cost>l.budget?'over':'')+'"><small>REPAIR CREDITS</small><strong>'+cost+' / '+l.budget+'</strong></div></div><p>'+html(l.brief)+'</p>'+(l.story?'<div class="story-note">'+html(l.story)+'</div>':'')+'</div>';
 $('slots').innerHTML=l.slots.map((s,i)=>'<button class="slot '+(i===activeSlot?'selected':'')+'" data-slot="'+i+'" aria-pressed="'+(i===activeSlot)+'"><small>'+html(s.label)+'</small><strong class="'+(item(s.id)?'':'empty')+'">'+html(item(s.id)?.label||'Select part…')+'</strong></button>').join('');
 const slot=l.slots[activeSlot];$('slot-hint').textContent=slot.label.toUpperCase();
 $('parts').innerHTML=slot.parts.map(p=>'<button class="part '+(selected[slot.id]===p.id?'chosen':'')+'" data-part="'+html(p.id)+'" '+(l.kind==='power'&&energized?'disabled title="Disconnect virtual power first" ':'')+'aria-pressed="'+(selected[slot.id]===p.id)+'"><span class="part-type">'+partCategory(slot.type)+'</span><strong>'+html(p.label)+'</strong><small>'+html(p.detail)+'</small><span class="part-price">'+p.cost+' credits</span></button>').join('');
 $('test-status').textContent=report?(report.pass?'PASS':report.ready?'CHECK FAILED':'INCOMPLETE'):'STANDBY';
 $('results').innerHTML=report?.metrics?.length?report.metrics.map(m=>'<div class="metric '+(m.ok?'':'bad')+'"><div class="metric-top"><span>'+html(m.label)+'</span><b>'+m.value.toFixed(m.decimals)+' <small>'+m.unit+'</small></b></div><div class="range">TARGET '+metricRange(m.min)+'–'+metricRange(m.max)+' '+m.unit+'</div><div class="meter"><span style="width:'+Math.max(2,Math.min(100,100*m.value/(m.max||1)))+'%"></span></div></div>').join(''):'<div class="standby"><span class="standby-mark">⌁</span><b>Ready for repair</b><span>'+(l.kind==='power'?'Inspect the original board with the meter before buying parts.':'Install all three parts, then measure or run diagnostics.')+'</span></div>';
 const evidenceEarned=report?.pass&&l.kind==='power'&&compareEvidence(notebook).state==='COMPARED';
 const resultRibbon=$('bench-result');resultRibbon.hidden=!report;
 resultRibbon.className='bench-result '+(report?.pass?'revived':'needs-check');
 resultRibbon.innerHTML=report?'<strong>'+(report.pass?'CASE CLOSED · DEVICE REVIVED':'CHECK REQUIRED')+'</strong><span>'+(report.pass?html('Score '+report.score+(evidenceEarned?' · Evidence verified':'')):html(report.issues[0]||'Inspect the measurements.'))+'</span>':'';

 const quip=report?.pass?'The gremlin has been downgraded to a harmless rattle.':report?'The bench is not judging you. It is asking for one better clue.':'';
 $('outcome').innerHTML=report?'<div class="outcome '+(report.pass?'':'fail')+'"><h3>'+ (report.pass?'✓ DEVICE REVIVED':'! CHECK REQUIRED')+'</h3><p class="quip">'+quip+'</p>'+(evidenceEarned?'<p class="evidence-award">✓ BEFORE / AFTER VERIFIED</p>':'')+'<p>'+(report.pass?'Score '+report.score+' · '+report.cost+' credits · '+attempts+' test attempt'+(attempts===1?'':'s'):html(report.issues[0]||'Inspect the values.'))+'</p>'+(report.pass?(l.lesson?'<p class="lesson">'+html(l.lesson)+'</p>':''):'<ul>'+report.issues.slice(1).map(x=>'<li>'+html(x)+'</li>').join('')+'</ul>')+(report.pass&&index<levels.length-1?'<button class="primary" id="next">NEXT CASE →</button>':'')+'</div>':'';
 $('proof-body').innerHTML='<h4>Model</h4><p>'+(l.kind==='dc'?'Ideal DC series path. <code>I = max(0, V − Vf) / (Rload + Rseries + Rcontact)</code>. Check load voltage/current, resistor dissipation, supply capacity and polarity.':l.kind==='power'?'Isolated DC training board: source current is limited, <code>R = Rload ∥ Rleak; I = min(V/(Rpath+R), Ilimit); Vbus = I×R</code>. Standby and enable stages are simplified ideal logic. No real charging, switching waveforms, or mains.':'Educational thermal model. <code>Tcore = Tamb + P × θ0 / (1 + effective airflow / scale)</code>. Board has a separate coverage term. Secure mount, voltage, current, clearance and control are mandatory.')+'</p><p>Enumerated configurations for this case: <b>'+combinations(l).length+'</b>. Feasible safe solutions: <b>'+solutions(l).length+'</b>. These are model checks, not real device certification.</p><p>Run <code>npm test</code> from the source to reproduce the engine checks. No network or account required for the game. Completed cases and best scores are stored in this browser. The current repair and its readings reset when you reopen a case or refresh.</p>'+(l.reference?'<p>Inspired by a <a target="_blank" rel="noopener noreferrer" href="'+html(l.reference)+'">real repair case</a>. Fictional board and parameters; no original footage copied.</p>':'')+(judging?'<button class="ghost challenge" id="safe-example">Load a safe configuration</button> <button class="ghost challenge" id="bad-example">Load an unsafe configuration</button>':'');
 board();renderMeter();
}
function placeProbe(node){if(lead==='red')red=node;else black=node;reading=null;renderPowerBoard();renderMeter();}
document.addEventListener('keydown',e=>{const pad=e.target.closest?.('[data-pad]');if(pad&&(e.key==='Enter'||e.key===' ')){e.preventDefault();placeProbe(pad.dataset.pad);document.querySelector('[data-pad='+pad.dataset.pad+']')?.focus();}});
function clearMeter(){meterMode='dcv';red='vin';black='gnd';lead='red';energized=false;reading=null;notebook=createNotebook();}
function openCase(i){index=i;selected={...(level().initial||{})};activeSlot=0;report=null;attempts=0;clearMeter();render();}
function test(save){report=evaluate(level(),selected);if(save){attempts++;if(report.pass){const id=level().id;saved[id]={pass:true,best:Math.max(saved[id]?.best||0,report.score),cost:report.cost};try{localStorage.setItem(key,JSON.stringify(saved))}catch{}}}render()}
document.addEventListener('click',e=>{
 if(e.target.closest?.('.tutorial-dismiss')){const guide=$('tutorial');if(guide){guide.hidden=true;try{localStorage.setItem(key+'-tutorial','1')}catch{}}return;}
 const pad=e.target.closest('[data-pad]');if(pad){placeProbe(pad.dataset.pad);return;}
 const b=e.target.closest('button');if(!b)return;
 if(b.dataset.case!==undefined){openCase(Number(b.dataset.case));return}
 if(b.dataset.slot!==undefined){activeSlot=Number(b.dataset.slot);render();return}
 if(b.dataset.part!==undefined){if(level().kind==='power'&&energized)return;const slot=level().slots[activeSlot];if(!slot.parts.some(p=>p.id===b.dataset.part))return;const componentId=slot.id;if(level().kind==='power')notebook=recordReplacement(notebook,{componentId,oldPartId:selected[componentId],newPartId:b.dataset.part},level(),selected);selected[componentId]=b.dataset.part;report=null;reading=null;if(activeSlot<level().slots.length-1)activeSlot++;render();return}
 if(b.dataset.mode){meterMode=b.dataset.mode;reading=null;renderMeter();return}
 if(b.dataset.lead){lead=b.dataset.lead;renderPowerBoard();renderMeter();return}
 if(b.dataset.node){placeProbe(b.dataset.node);return}
 switch(b.id){
 case'judge':judging=!judging;$('judge').textContent=judging?'Exit judge mode':'Judge mode';render();if(judging)$('proof').open=true;break;
 case'judge-demo':openCase(7);break;
 case'measure':if(level().kind==='power'){sampleMeter();}else test(false);break;
 case'meter-read':sampleMeter();break;
 case'power-toggle':energized=!energized;report=null;reading=null;render();break;
 case'run':if(level().kind==='power'){energized=true;reading=null;}test(true);break;
 case'reset':selected={...(level().initial||{})};activeSlot=0;report=null;attempts=0;clearMeter();render();break;
 case'next':openCase(index+1);break;
 case'safe-example':clearMeter();selected={...solutions(level())[0]};report=null;render();break;
 case'bad-example':clearMeter();selected={...combinations(level()).find(x=>!evaluate(level(),x).pass)};report=null;render();break;
 }
});
render();
