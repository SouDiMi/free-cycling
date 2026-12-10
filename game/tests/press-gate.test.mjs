import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createPressGate} from '../assets/scripts/pressGate.ts';
test('long hold then touch→synthetic click changes a discrete control only once',()=>{
 const g=createPressGate();
 assert.equal(g.begin(0,140,238),true);
 assert.equal(g.begin(1100,140,238),false);
 g.release(1400,140,238);
 assert.equal(g.begin(1405,139,239),false);
 g.release(1409,139,239);
 assert.equal(g.begin(1660,140,238),true);
});
test('distinct button or location is independent; cancellation permits later input',()=>{
 const a=createPressGate(), b=createPressGate();
 assert.equal(a.begin(0,0,0),true);a.release(6,0,0);
 assert.equal(b.begin(9,0,0),true);
 assert.equal(a.begin(12,15,0),true);a.release(60,15,0);
 assert.equal(a.begin(200,15,0),true);
});
