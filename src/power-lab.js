// An isolated, fictional DC training board. Not an actual laptop/tablet schematic.
// Input resistance and current limiting are lumped models; converter/EC stages
// are idealized functional states. No mains, battery charging, or live repair.
const path=(id,label,ohms,protectedPath,cost,detail)=>({id,label,ohms,protectedPath,cost,detail});
const modulePart=(id,label,leak,converter,filter,cost,detail)=>({id,label,leak,converter,filter,cost,detail});
const ctrl=(id,label,works,firmware,cost,detail)=>({id,label,works,firmware,cost,detail});
function powerCase(o){
 const originalPath=path('original-path','Original protection path',o.pathR,true,0,'As received — measure before replacing');
 const originalModule=modulePart('original-module','Original rail module',o.leak,o.converter!==false,true,0,'As received — condition unknown');
 const originalCtrl=ctrl('original-control','Original controller',o.controller!==false,o.firmware!==false,0,'As received — condition unknown');
 return {...o,kind:'power',chapter:'Power detectives',initial:{path:'original-path',rail:'original-module',controller:'original-control'},slots:[
 {id:'path',label:'Input protection',type:'contact',parts:[originalPath,path('rated-path','Rated protection module',.2,true,3,'Compatible replacement'),path('service-path','Verified donor module',.4,true,2,'Compatible salvage'),path('bypass','Unprotected jumper',.02,false,0,'Unsafe: protection removed')]},
 {id:'rail',label:'Standby rail / filter',type:'resistor',parts:[originalModule,modulePart('rated-module','Matched rail module',Infinity,true,true,4,'Correct filter and converter'),modulePart('donor-module','Tested donor module',Infinity,true,true,3,'Correct rating, verified'),modulePart('no-filter','Filter omitted',Infinity,true,false,0,'May appear to start; stability not accepted')]},
 {id:'controller',label:'Power / charge control',type:'power',parts:[originalCtrl,ctrl('new-control','Programmed replacement',true,true,5,'Compatible logic and firmware'),ctrl('donor-control','Tested donor controller',true,true,4,'Matching firmware'),ctrl('blank-control','Blank replacement',true,false,2,'No compatible firmware')]}
 ]};
}
export const powerLevels=[
 powerCase({id:'13',name:'The Case of the Missing Rail',brief:'A bargain notebook arrived with no power light. Inspect the input and standby rails before buying parts. The seller called it an easy fix.',sourceV:12,currentLimit:.4,pathR:.2,leak:.5,baseLoad:120,standbyMin:4.5,outMin:6,outputV:5,budget:7,story:'A small failed component can pull down an entire supply. A low reading is evidence, not a verdict.',lesson:'The input was current-limited by a low-resistance leakage path. A matched replacement restores the rail; the game rejects removing a required filter even when steady-state voltage looks healthy.',reference:'https://www.youtube.com/shorts/e-focqDsjhY'}),
 powerCase({id:'14',name:'The Controller That Was Not Enough',brief:'No lights, no boot. A new controller sounds promising, but there may be more than one fault. Test the rails and the enable signal.',sourceV:12,currentLimit:.4,pathR:180,leak:Infinity,baseLoad:120,standbyMin:4.5,outMin:6,outputV:5,budget:9,controller:false,story:'A replacement chip is not a magic spell. The meter gets the last word.',lesson:'This fictional board had two independent faults: an excessive input-path resistance and a controller failure. Replacing only the controller can leave the downstream rail below its operating threshold. The source video ended without a confirmed repair; this resolution is an invented teaching exercise.',reference:'https://www.youtube.com/shorts/pjAOb_davDk'}),
 powerCase({id:'15',name:'The Tablet That Would Not Wake',brief:'A tablet went flat and stopped responding. Does input power reach the logic, and does the charge-control stage enable the output? Diagnose the isolated training board.',sourceV:5,currentLimit:.25,pathR:.2,leak:Infinity,baseLoad:100,standbyMin:4.1,outMin:4.3,outputV:3.8,budget:7,controller:false,story:'The charging icon is missing. The detective has arrived.',lesson:'Input and standby power were present, but the controller did not enable the modeled output. A verified compatible controller restores it. This is a functional power-path analogy, not a real battery-charging circuit.',reference:'https://www.youtube.com/shorts/tGPiARCicAM'})
];
export const testpoints=[
 {id:'gnd',name:'GND',description:'Common reference'},
 {id:'vin',name:'VIN',description:'Bench source input'},
 {id:'bus',name:'BUS',description:'After protection'},
 {id:'stby',name:'STBY',description:'Standby supply'},
 {id:'en',name:'EN',description:'Enable signal'},
 {id:'out',name:'OUT',description:'Switched output'}
];
export function powerState(level,selected,energized=true){
 const p=Object.fromEntries(level.slots.map(s=>[s.id,s.parts.find(x=>x.id===selected[s.id])]));
 if(Object.values(p).some(x=>!x))return null;
 const req=1/(1/level.baseLoad+(Number.isFinite(p.rail.leak)?1/p.rail.leak:0));
 const total=p.path.ohms+req;
 const demand=level.sourceV/total;
 const current=energized?Math.min(demand,level.currentLimit):0;
 const vin=energized?Math.min(level.sourceV,current*total):0;
 const bus=current*req;
 const stby=p.rail.converter&&bus>=level.standbyMin?3.3:0;
 const en=p.controller.works&&p.controller.firmware&&stby>=3.15?3.3:0;
 const out=en>=3&&bus>=level.outMin?level.outputV:0;
 return {p,req,total,current,limited:energized&&demand>level.currentLimit,volts:{gnd:0,vin,bus,stby,en,out}};
}
export function evaluatePower(level,selected){
 const s=powerState(level,selected);
 if(!s)return {ready:false,pass:false,cost:0,metrics:[],issues:['Install all three modules.']};
 const {p,volts,current,limited}=s;
 const cost=Object.values(p).reduce((a,b)=>a+b.cost,0),issues=[],metrics=[];
 const m=(label,value,unit,min,max,decimals=2)=>{const ok=Number.isFinite(value)&&value>=min-1e-8&&value<=max+1e-8;metrics.push({label,value,unit,min,max,ok,decimals});if(!ok)issues.push(label+' outside target range.');};
 m('Input voltage',volts.vin,'V',level.sourceV*.9,level.sourceV*1.05);
 m('Protected bus',volts.bus,'V',level.sourceV*.9,level.sourceV*1.05);
 m('Standby rail',volts.stby,'V',3.15,3.45);
 m('Enable signal',volts.en,'V',3,3.45);
 m('Output rail',volts.out,'V',level.outputV*.95,level.outputV*1.05);
 m('Input current',current*1000,'mA',0,level.currentLimit*1000*.95,1);
 if(limited)issues.push('Bench supply is current-limited.');
 if(!p.path.protectedPath)issues.push('Input protection bypassed: unsafe.');
 if(!p.rail.filter)issues.push('Required filter missing. DC voltage alone cannot establish stability.');
 if(!p.controller.firmware)issues.push('Controller firmware is incompatible or absent.');
 if(cost>level.budget)issues.push('Repair exceeds budget.');
 return {ready:true,pass:issues.length===0,cost,metrics,issues,score:issues.length?0:Math.min(100,Math.round(72+28*(1-cost/Math.max(1,level.budget))))};
}
export function readMeter(level,selected,{mode='dcv',red='bus',black='gnd',energized=false}={}){
 const s=powerState(level,selected,energized);
 if(!s||!testpoints.some(p=>p.id===red)||!testpoints.some(p=>p.id===black))return {display:'—',note:'Install modules and choose two test points.',valid:false};
 if(mode==='dcv'){
  const value=s.volts[red]-s.volts[black];
  return {value,display:value.toFixed(2)+' V',valid:true,note:energized?'Voltage difference: red minus black.':'Virtual power is disconnected; this model has no stored charge.'};
 }
 if(!['ohm','continuity'].includes(mode))return {display:'—',valid:false,note:'Unsupported mode.'};
 if(energized)return {display:'LOCK',valid:false,note:'Disconnect virtual power before resistance or continuity measurements.'};
 const pair=[red,black].sort().join(':');
 const paths={'bus:gnd':s.req,'bus:vin':s.p.path.ohms,'gnd:vin':s.total};
 if(red!==black&&!(pair in paths))return {display:'N/A',valid:false,note:'This simplified model does not represent resistance through active IC pins.'};
 const value=red===black?0:paths[pair];
 const beep=value<2;
 return {value,display:mode==='continuity'?(beep?'BEEP':'NO BEEP'):value.toFixed(2)+' Ω',valid:true,beep:mode==='continuity'&&beep,note:mode==='continuity'?'Training meter threshold: below 2 Ω beeps. No beep does not prove an open circuit.':'Equivalent resistance with the virtual supply disconnected; compare with this board’s reference, not a universal short threshold.'};
}
