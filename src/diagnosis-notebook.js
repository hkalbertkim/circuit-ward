// Adapted from actual Kiro CLI diagnosis-notebook proposal; see .kiro/specs.
import {testpoints} from "./power-lab.js";
const validProbe=id=>testpoints.some(p=>p.id===id);
export function createNotebook() {
  return {measurements:[],replacements:[],currentRevision:0};
}
export function recordMeasurement(nb,m) {
  if(!m||m.valid!==true||!Number.isFinite(m.value)||!['dcv','ohm','continuity'].includes(m.mode))return nb;
  if(!validProbe(m.red)||!validProbe(m.black)||typeof m.energized!=='boolean')return nb;
  if(m.mode!=='dcv'&&(m.energized||m.value<0))return nb;
  const expected=m.mode==='dcv'?m.value.toFixed(2)+' V':m.mode==='ohm'?m.value.toFixed(2)+' Ω':m.value<2?'BEEP':'NO BEEP';
  if(m.display!==expected)return nb;
  return {...nb,measurements:[...nb.measurements,{mode:m.mode,red:m.red,black:m.black,energized:Boolean(m.energized),value:m.value,display:m.display,partRevision:nb.currentRevision}]};
}
export function recordReplacement(nb,r,level,selected) {
  const slot=level?.kind==='power'&&level.slots.find(s=>s.id===r?.componentId);
  if(!slot||!selected||selected[slot.id]!==r.oldPartId||!slot.parts.some(p=>p.id===r.oldPartId)||!slot.parts.some(p=>p.id===r.newPartId)||r.oldPartId===r.newPartId)return nb;
  const revisionAfter=nb.currentRevision+1;
  return {...nb,currentRevision:revisionAfter,replacements:[...nb.replacements,{...r,revisionAfter}]};
}
export function compareEvidence(nb) {
  const baseline=nb.measurements.filter(m=>m.partRevision===0);
  const current=nb.measurements.filter(m=>m.partRevision===nb.currentRevision);
  if(!nb.currentRevision)return {state:'BASELINE',pairs:[],baselineCount:baseline.length,currentCount:0};
  const same=(a,b)=>a.mode===b.mode&&a.red===b.red&&a.black===b.black&&a.energized===b.energized;
  const pairs=[];
  for(const after of current){
    const before=baseline.find(m=>same(m,after));
    if(before&&before.display!==after.display&&Math.abs(before.value-after.value)>1e-8&&!pairs.some(p=>same(p.after,after)))pairs.push({before,after});
  }
  return {state:pairs.length?'COMPARED':'REMEASURE',pairs,baselineCount:baseline.length,currentCount:current.length};
}
