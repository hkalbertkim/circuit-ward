import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createNotebook,recordMeasurement,recordReplacement,compareEvidence} from '../src/diagnosis-notebook.js';
const sample=(value,extra={})=>({valid:true,mode:'dcv',red:'bus',black:'gnd',energized:true,value,display:value.toFixed(2)+' V',...extra});
const swap=(n,oldPartId='original',newPartId='donor')=>recordReplacement(n,{componentId:'rail',oldPartId,newPartId});
test('baseline remains historical after a repair',()=>{
 const a=recordMeasurement(createNotebook(),sample(.20)),b=swap(a),c=recordMeasurement(b,sample(11.98));
 assert.equal(a.currentRevision,0);assert.equal(c.currentRevision,1);assert.equal(c.measurements[0].partRevision,0);
 assert.equal(compareEvidence(c).state,'COMPARED');assert.equal(compareEvidence(c).pairs[0].before.display,'0.20 V');assert.equal(compareEvidence(c).pairs[0].after.display,'11.98 V');
});
test('no replacement cannot earn evidence',()=>assert.equal(compareEvidence(recordMeasurement(recordMeasurement(createNotebook(),sample(.2)),sample(11.98))).state,'BASELINE'));
test('missing original or current reading',()=>{
 assert.equal(compareEvidence(swap(recordMeasurement(createNotebook(),sample(.2)))).state,'REMEASURE');
 assert.equal(compareEvidence(recordMeasurement(swap(createNotebook()),sample(11.98))).state,'REMEASURE');
});
test('exact probes, mode, supply match required',()=>{
 const a=swap(recordMeasurement(createNotebook(),sample(.2)));
 for(const extra of [{red:'vin'},{black:'en'},{energized:false},{mode:'ohm',energized:false}])assert.equal(compareEvidence(recordMeasurement(a,sample(11.98,extra))).pairs.length,0);
});
test('locked, invalid, nonfinite readings excluded',()=>{
 const n=createNotebook();for(const m of [sample(1,{valid:false}),sample(Infinity),sample(1,{mode:'ohm'}),sample(1,{mode:'continuity'})])assert.equal(recordMeasurement(n,m),n);
});
test('same part does not change revision; final swap requires remeasurement',()=>{
 let n=swap(recordMeasurement(createNotebook(),sample(.2)));assert.equal(swap(n,'donor','donor'),n);
 n=recordMeasurement(n,sample(11.98));assert.equal(compareEvidence(n).state,'COMPARED');n=swap(n,'donor','other');assert.equal(compareEvidence(n).state,'REMEASURE');n=recordMeasurement(n,sample(11.95));assert.equal(compareEvidence(n).state,'COMPARED');
});
test('unchanged reading is not evidence of change',()=>assert.equal(compareEvidence(recordMeasurement(swap(recordMeasurement(createNotebook(),sample(.2))),sample(.2))).state,'REMEASURE'));
