// Adapted from actual Kiro CLI diagnosis-notebook proposal; see .kiro/specs.
export function createNotebook() {
  return {measurements:[],replacements:[],currentRevision:0};
}
export function recordMeasurement(nb,m) {
  if(!m.valid||!Number.isFinite(m.value)||!['dcv','ohm','continuity'].includes(m.mode))return nb;
  if(m.energized&&m.mode!=='dcv')return nb;
  return {...nb,measurements:[...nb.measurements,{mode:m.mode,red:m.red,black:m.black,energized:Boolean(m.energized),value:m.value,display:m.display,partRevision:nb.currentRevision}]};
}
export function recordReplacement(nb,r) {
  if(r.oldPartId===r.newPartId)return nb;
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
