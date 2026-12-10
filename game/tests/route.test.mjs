import test from 'node:test';
import assert from 'node:assert/strict';
import {ROUTE_LENGTH as L,sampleRoute as sample} from '../assets/scripts/core/route.ts';
test('clamp, phases, crest and reveal',()=>{
  assert.deepEqual(sample(-5),sample(0)); assert.deepEqual(sample(NaN),sample(0));
  assert.deepEqual(sample(Infinity),sample(L));
  assert.deepEqual([0,150,300].map(d=>sample(d).segment),[0,1,2]);
  assert.equal(sample(275).reveal,0); assert.equal(sample(L).reveal,1);
  assert.ok(sample(275).y>sample(L).y+6);
  assert.ok(sample(145).yaw>.4 && sample(245).yaw<-.4);
});
test('sampled centreline agrees with unit tangent, slope and yaw',()=>{
  let length=0;
  for(let i=0;i<L;i++){
    const a=sample(i), b=sample(i+1), m=sample(i+.5);
    const dx=b.x-a.x, dy=b.y-a.y,dz=b.z-a.z;
    length+=Math.hypot(dx,dy,dz);
    assert.ok(dz>.85 && Math.abs(m.slope)<.14);
    assert.ok(Math.abs(Math.atan2(dx,dz)-m.yaw)<.0001);
    assert.ok(Math.abs(dy-m.slope)<.0001);
    assert.ok(b.reveal>=a.reveal && Math.abs(b.yaw-a.yaw)<.018);
    assert.deepEqual(sample(i+.5),m);
  }
  assert.ok(Math.abs(length-L)<.01);
});
