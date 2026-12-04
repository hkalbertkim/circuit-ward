import test from 'node:test';
import assert from 'node:assert/strict';
import {powerLevels,powerState,readMeter} from '../src/power-lab.js';
import {evaluate,solutions,combinations} from '../src/engine.js';
const [short,twist,tablet]=powerLevels;
const replace=(l,changes)=>({...l.initial,...changes});
const read=(l,c,mode,red,black,energized)=>readMeter(l,c,{mode,red,black,energized});
test('shorted rail: equivalent resistance and current limiting are calculated',()=>{
 const s=powerState(short,short.initial);
 assert.equal(s.current,.4);assert.equal(s.limited,true);assert.ok(s.volts.bus<.3);
 const m=read(short,short.initial,'ohm','bus','gnd',false);assert.ok(Math.abs(m.value-1/(1/120+1/.5))<1e-9);
 assert.equal(read(short,short.initial,'continuity','bus','gnd',false).beep,true);
 const good=replace(short,{rail:'donor-module'});assert.ok(evaluate(short,good).pass);assert.ok(read(short,good,'ohm','bus','gnd',false).value>100);
});
test('meter blocks powered resistance/continuity; voltage is red minus black',()=>{
 for(const mode of ['ohm','continuity'])assert.equal(read(short,short.initial,mode,'bus','gnd',true).display,'LOCK');
 const good=replace(short,{rail:'donor-module'}),f=read(short,good,'dcv','bus','gnd',true);
 assert.ok(f.value>11);assert.equal(read(short,good,'dcv','gnd','bus',true).value,-f.value);
 assert.equal(read(short,good,'dcv','bus','gnd',false).value,0);
 assert.equal(read(short,good,'ohm','en','gnd',false).valid,false);
});
test('double-fault story: controller replacement alone cannot restore the output',()=>{
 const c=replace(twist,{controller:'donor-control'});
 assert.equal(powerState(twist,c).volts.en,3.3);assert.equal(powerState(twist,c).volts.out,0);assert.equal(evaluate(twist,c).pass,false);
 const both={...c,path:'service-path'};assert.equal(evaluate(twist,both).pass,true);
});
test('tablet: healthy standby but disabled output; compatible controller restores',()=>{
 const s=powerState(tablet,tablet.initial);
 assert.equal(s.volts.stby,3.3);assert.equal(s.volts.en,0);assert.equal(s.volts.out,0);
 assert.equal(evaluate(tablet,replace(tablet,{controller:'donor-control'})).pass,true);
});
test('never accept bypass, omitted required filter, blank controller, or budget overrun',()=>{
 for(const l of powerLevels){const good=solutions(l)[0];assert.ok(good);for(const bad of [{path:'bypass'},{rail:'no-filter'},{controller:'blank-control'}])assert.equal(evaluate(l,{...good,...bad}).pass,false);assert.equal(evaluate({...l,budget:-1},good).pass,false);}
});
test('all power missions solvable and initial states genuinely fail; every combination deterministic',()=>{
 for(const l of powerLevels){assert.equal(evaluate(l,l.initial).pass,false);assert.ok(solutions(l).length>=2);for(const c of combinations(l)){const a=evaluate(l,c);assert.deepEqual(a,evaluate(l,c));assert.ok(a.metrics.every(m=>Number.isFinite(m.value)));}}
});
