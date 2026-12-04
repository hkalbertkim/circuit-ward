import test from 'node:test';import assert from 'node:assert/strict';
import {evaluate,solutions,combinations} from '../src/engine.js';import {levels} from '../src/levels.js';
for(const l of levels){
 test(l.id+' '+l.name+' has a feasible safe repair',()=>{assert.ok(solutions(l).length>0);});
 test(l.id+' rejects empty and at least one unsafe configuration',()=>{assert.equal(evaluate(l,{}).pass,false);assert.ok(combinations(l).some(x=>!evaluate(l,x).pass));});
 test(l.id+' finite metrics and consistent budget / safety for all configurations',()=>{for(const c of combinations(l)){const e=evaluate(l,c);assert.ok(e.metrics.every(x=>Number.isFinite(x.value)));if(e.pass){assert.ok(e.cost<=l.budget);assert.ok(e.metrics.every(x=>x.ok));assert.equal(e.issues.length,0)}}});
}
test('GPU has multiple feasible alternatives and salvage works',()=>{const l=levels[7];assert.ok(solutions(l).length>=2);assert.ok(evaluate(l,{fan:'cpu',mount:'ties',power:'board'}).pass);assert.equal(evaluate(l,{fan:'cpu',mount:'loose',power:'board'}).pass,false);assert.equal(evaluate(l,{fan:'cpu',mount:'narrow',power:'board'}).pass,false);assert.equal(evaluate(l,{fan:'cpu',mount:'ties',power:'usb'}).pass,false)});
test('Ohm law known-value case',()=>{const l=levels[0],r=evaluate(l,{source:'a',resistor:'r0-0.25',contact:'clean'});assert.ok(Math.abs(r.metrics[0].value-3000/24.1)<1e-9);});
test('temperature model known-value case',()=>{const l=levels[7],r=evaluate(l,{fan:'cpu',mount:'ties',power:'board'});assert.ok(Math.abs(r.metrics[0].value-(26+175*.85/(1+68*.88/28)))<1e-9)});
