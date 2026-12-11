import * as T from 'three';

const vec = (x=0,y=0,z=0) => new T.Vector3(x,y,z);
const up = vec(0,1,0);
const clamp = T.MathUtils.clamp;
const damp = T.MathUtils.damp;
export const HUMAN_RIG = Object.freeze({ thigh:0.355, shin:0.365, upperArm:0.282, forearm:0.263, pedalTop:0.012 });
const a=vec(), b=vec(), c=vec();

// Measured lengths are kept whenever the anchor is reachable. The short
// extension fallback keeps visual contact on an extreme pose, not player state.
export function solveContact(start,end,lenA,lenB,bend,joint) {
  a.subVectors(end,start);
  const actual = a.length();
  if(actual < 1e-6){joint.copy(start).addScaledVector(bend,lenA);return;}
  a.multiplyScalar(1/actual);
  b.copy(bend).addScaledVector(a,-a.dot(bend));
  if(b.lengthSq()<1e-8) {
    b.set(Math.abs(a.y)<0.9?0:1,Math.abs(a.y)<0.9?1:0,0);
    b.addScaledVector(a,-a.dot(b));
  }
  b.normalize();
  const d=clamp(actual,Math.abs(lenA-lenB)+1e-5,lenA+lenB-1e-5);
  const along=(lenA*lenA-lenB*lenB+d*d)/(2*d);
  joint.copy(start).addScaledVector(a,along*actual/d).addScaledVector(b,Math.sqrt(Math.max(0,lenA*lenA-along*along)));
}

export function createHumanRider(reference,saddle) {
  const {root}=reference;
  const legacy=new T.Group();
  legacy.name='Reference rig: camera and collectible anchors';
  legacy.add(...root.children.slice());
  legacy.visible=false;
  root.add(legacy);

  const model=new T.Group();
  model.name='Free Cycling / traveler prototype';
  root.add(model);
  const ball=new T.SphereGeometry(1,14,9);
  const tube=new T.CylinderGeometry(0.77,1,1,10);
  const mat=color=>new T.MeshStandardMaterial({color,roughness:0.86});
  const jacket=mat(0xad5636), sleeve=mat(0x92442b), cloth=mat(0x403f38);
  const denim=mat(0x2d3c48), rubber=mat(0x25292c), canvas=mat(0xe3d8be);
  const skin=mat(0xba8769), hair=mat(0x3d2d26), lid=mat(0xcfa34e), strap=mat(0x5b4e3a);
  const glass=mat(0x282729);
  const hitMeshes=[];
  function mesh(parent,geometry,material,x,y,z,sx,sy,sz,hit=true) {
    const obj=new T.Mesh(geometry,material);
    obj.position.set(x,y,z);obj.scale.set(sx,sy,sz);obj.castShadow=true;
    parent.add(obj);
    if(hit)hitMeshes.push(obj);
    return obj;
  }
  const ellipse=(parent,material,...args)=>mesh(parent,ball,material,...args);
  const limb=(material,r)=>mesh(model,tube,material,0,0,0,r,1,r);
  function setLimb(m,from,to,r) {
    c.subVectors(to,from);
    const n=c.length();
    m.position.copy(from).lerp(to,0.5);
    m.quaternion.setFromUnitVectors(up,c.multiplyScalar(1/Math.max(n,1e-6)));
    m.scale.set(r,n+0.022,r);
  }
  const torso=new T.Group(), face=new T.Group();
  model.add(torso,face);
  ellipse(torso,denim,0,0,0,0.119,0.092,0.163);
  ellipse(torso,jacket,0.012,0.235,0,0.117,0.265,0.168);
  ellipse(torso,jacket,0.011,0.37,0,0.112,0.111,0.194);
  ellipse(torso,cloth,0.014,0.457,0,0.073,0.055,0.087);
  ellipse(torso,skin,0.024,0.51,0,0.048,0.065,0.053);
  const pack=ellipse(torso,strap,-0.117,0.24,0,0.053,0.152,0.108);
  pack.rotation.x=-0.15;
  const sling=ellipse(torso,strap,0.113,0.26,0,0.011,0.154,0.017);
  sling.rotation.x=-0.46;
  const knot=new T.Object3D();
  model.add(knot);
  ellipse(face,hair,-0.025,0.029,0,0.087,0.089,0.074);
  ellipse(face,skin,0.014,-0.006,0,0.080,0.084,0.068);
  ellipse(face,skin,0.081,-0.005,0,0.027,0.023,0.020);
  const helmet=ellipse(face,lid,-0.005,0.068,0,0.109,0.057,0.090);
  const specs=[];
  for(const s of [-1,1]){
    ellipse(face,skin,-0.002,-0.017,s*0.063,0.024,0.029,0.014);
    specs.push(ellipse(face,glass,0.063,0.016,s*0.044,0.019,0.022,0.029));
  }

  const limbs=[-1,1].map((s)=>({
    s, hip:vec(), knee:vec(), ankle:vec(), shoulder:vec(), elbow:vec(), wrist:vec(),
    solePoint:vec(), gripPoint:vec(), extend:vec(), legBend:vec(1,0,s*0.19), armBend:vec(-0.1,-0.96,s*0.68),
    thigh:limb(denim,0.072), shin:limb(denim,0.053), elbowBall:ellipse(model,sleeve,0,0,0,0.047,0.046,0.046),
    upper:limb(jacket,0.055), fore:limb(sleeve,0.045),
    palm:ellipse(model,skin,0,0,0,0.047,0.034,0.037),
    boot:new T.Group(),
  }));
  for(const L of limbs) {
    model.add(L.boot);
    ellipse(L.boot,rubber,0,0.018,0,0.119,0.018,0.052);
    ellipse(L.boot,canvas,-0.017,0.045,0,0.105,0.033,0.050);
  }
  const torsoPoint=(out,x,y,z)=>out.set(x,y,z).applyMatrix4(torso.matrix);
  const neckPos=vec();
  let spread=0;

  function update(dt,ctx) {
    reference.update(dt,ctx);
    const {t,crankAngle,pedal,airborne,trick,accel,grips,pedals}=ctx;
    // Same envelope as the pinned rider; only the visible gesture changes.
    spread=damp(spread,trick,5,dt);
    const k=T.MathUtils.smoothstep(spread,0,1);
    torso.position.copy(saddle);
    torso.position.y+=0.122 - Math.abs(Math.sin(crankAngle))*0.009*pedal + airborne*0.021 + trick*0.027;
    torso.rotation.set(Math.sin(crankAngle)*0.032*pedal,0,-0.43+trick*0.19-clamp(accel,-3,3)*0.012);
    torso.updateMatrix();
    torsoPoint(neckPos,0.014,0.511,0);
    knot.position.copy(neckPos);
    face.position.copy(neckPos);
    face.position.y+=0.065;
    face.rotation.copy(reference.head.rotation);
    helmet.visible=ctx.helmet;
    for(const lens of specs)lens.visible=ctx.glasses;

    for(const L of limbs){
      const side=L.s<0?'L':'R';
      torsoPoint(L.hip,0,-0.006,L.s*0.110);
      const p=pedals[side], pitch=-0.08+Math.sin(-crankAngle+(L.s>0?0:Math.PI)+0.6)*0.12;
      L.solePoint.copy(p);
      L.boot.position.copy(L.solePoint);
      L.boot.position.y+=HUMAN_RIG.pedalTop;
      L.boot.rotation.z=pitch;
      L.ankle.set(-0.061,0.083,0).applyAxisAngle(upZ,pitch).add(L.boot.position);
      solveContact(L.hip,L.ankle,HUMAN_RIG.thigh,HUMAN_RIG.shin,L.legBend,L.knee);
      setLimb(L.thigh,L.hip,L.knee,0.072);
      setLimb(L.shin,L.knee,L.ankle,0.053);

      torsoPoint(L.shoulder,0,0.374,L.s*0.170);
      L.gripPoint.copy(grips[side]);
      const g=L.gripPoint;
      L.extend.set(0.075,-0.075+Math.sin(t*2.6)*0.037+airborne*0.045,L.s*0.478).add(L.shoulder);
      L.wrist.copy(g).lerp(L.extend,k);
      solveContact(L.shoulder,L.wrist,HUMAN_RIG.upperArm,HUMAN_RIG.forearm,L.armBend,L.elbow);
      setLimb(L.upper,L.shoulder,L.elbow,0.055);
      setLimb(L.fore,L.elbow,L.wrist,0.045);
      L.elbowBall.position.copy(L.elbow);
      L.palm.position.copy(L.wrist);
    }
  }
  return {...reference, update, knot, hitMeshes, human:{model,legacy,cameraReference:reference.head,limbs}};
}

const upZ=vec(0,0,1);
