import {evaluatePower} from './power-lab.js';
// Educational models, not a prediction of temperatures on real hardware.
export function evaluate(level, selected) {
  if(level.kind==='power')return evaluatePower(level,selected);
  const parts=level.slots.map(slot=>({slot,part:slot.parts.find(p=>p.id===selected[slot.id])}));
  const missing=parts.filter(x=>!x.part).map(x=>x.slot.label);
  if(missing.length)return {ready:false,pass:false,cost:0,metrics:[],issues:['Install: '+missing.join(', ')]};
  const p=Object.fromEntries(parts.map(x=>[x.slot.id,x.part]));
  const cost=parts.reduce((n,x)=>n+x.part.cost,0), issues=[];
  if(cost>level.budget)issues.push('Repair exceeds budget.');
  const metrics=[];
  const m=(label,value,unit,min,max,decimals=1)=>{const ok=Number.isFinite(value)&&value>=min-1e-8&&value<=max+1e-8;metrics.push({label,value,unit,min,max,ok,decimals});if(!ok)issues.push(label+' outside required range.');};
  if(level.kind==='dc'){
    // Ideal DC source, one resistive load and a series protection resistor.
    const source=p.source.volts, load=level.load, vf=level.vf??0;
    const resistance=load+p.resistor.ohms+(p.contact?.ohms??0);
    const current=p.contact?.open?0:Math.max(0,source-vf)/Math.max(0.001,resistance);
    const loadV=level.vf!==undefined?(current>0?vf:0):current*load;
    const power=current*current*p.resistor.ohms;
    m('Load current',current*1000,'mA',level.iMin,level.iMax,1);
    m('Load voltage',loadV,'V',level.vMin,level.vMax,2);
    m('Resistor power',power,'W',0,p.resistor.watts,3);
    m('Supply current',current*1000,'mA',0,p.source.limit,1);
    if(p.source.polarity===-1)issues.push('Reverse polarity: unsafe.');
  } else {
    const fan=p.fan, mount=p.mount, supply=p.power;
    const connected=supply.volts===fan.volts&&supply.amps>=fan.amps&&mount.secure;
    const effective=connected?fan.airflow*mount.efficiency:0;
    // Fixed heat load, airflow-dependent resistance; arbitrary training coefficients.
    const theta=level.baseTheta/(1+effective/level.airScale);
    const gpu=level.ambient+level.watts*theta;
    const vrm=level.ambient+level.vrmWatts*level.vrmTheta/(1+effective*mount.coverage/level.airScale);
    m('Core temperature',gpu,'°C',level.ambient,level.maxCore,1);
    m('Board temperature',vrm,'°C',level.ambient,level.maxBoard,1);
    m('Fan current',fan.amps,'A',0,supply.amps,2);
    if(supply.volts!==fan.volts)issues.push('Fan voltage mismatch.');
    if(!mount.secure)issues.push('Fan mounting is not secure.');
    if(!connected)issues.push('Cooling path incomplete.');
    if(mount.clearance<fan.size)issues.push('Fan exceeds available clearance.');
    if(level.needControl&&!supply.control)issues.push('Temperature-responsive fan control missing.');
  }
  return {ready:true,pass:issues.length===0,cost,metrics,issues,score:issues.length?0:Math.min(100,Math.round(72+28*(1-cost/Math.max(1,level.budget))))};
}
export function combinations(level) {
  return level.slots.reduce((rows,slot)=>rows.flatMap(row=>slot.parts.map(part=>({...row,[slot.id]:part.id}))),[{}]);
}
export function solutions(level){return combinations(level).filter(c=>evaluate(level,c).pass)}
