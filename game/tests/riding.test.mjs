import test from 'node:test';
import assert from 'node:assert/strict';
import { createRideState, stepRide } from '../assets/scripts/core/riding.ts';

const base = { pedal:false, brake:false, steer:0, cruiseEnabled:true };
const advance = (state, input, n, grade=0) => {
  for(let i=0;i<n;i++) state=stepRide(state,{...base,...input},grade,1/60);
  return state;
};
const moving = () => advance(createRideState(),{pedal:true},60);
test('no startup ghost input, including a downhill start',()=>{
  const s=createRideState(); assert.deepEqual(advance(s,{},600,-0.1),s);
  assert.deepEqual(advance(s,{brake:true,pedal:true},10),s);
});
test('automatic cruising covers a roughly 400m route in 90 seconds',()=>{
  const s=advance(moving(),{},89*60); assert.ok(s.distance>390 && s.distance<425);
  assert.ok(s.speed>4.5 && s.speed<4.8); assert.equal(s.pedaling,true);
});
test('switch off, coast, then resume from held crank phase',()=>{
  const s=moving(), c=advance(s,{cruiseEnabled:false},20);
  assert.ok(c.speed<s.speed && c.speed>0); assert.ok(c.wheelAngle>s.wheelAngle);
  assert.equal(c.crankAngle,s.crankAngle); assert.equal(c.pedaling,false);
  assert.ok(advance(c,{pedal:true,cruiseEnabled:false},1).crankAngle>c.crankAngle);
  assert.equal(advance(c,{},1).pedaling,true);
});
test('braking wins and stopped cruise waits for rider',()=>{
  const s=moving(), b=advance(s,{brake:true,pedal:true},120);
  assert.equal(b.speed,0); assert.equal(b.started,false); assert.equal(b.crankAngle,s.crankAngle);
  assert.equal(advance(b,{},120).distance,b.distance);
});
test('grade affects coasting, steering bounded, simulation deterministic',()=>{
  const s=moving(), off={cruiseEnabled:false};
  assert.ok(advance(s,off,20,-0.05).speed>advance(s,off,20,0.05).speed);
  assert.equal(advance(s,{steer:20},300).lateral,2.2);
  assert.equal(advance(s,{steer:-20},300).lateral,-2.2);
  assert.deepEqual(advance(s,{},120),advance(s,{},120));
  assert.deepEqual(stepRide(s,base,0,NaN),s);
});
