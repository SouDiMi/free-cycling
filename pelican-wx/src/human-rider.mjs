import * as T from 'three';
import {addAnimeStyle,toon} from './anime-rider-style.mjs';
import {makeSleevedLimb,sleeveProfile,trouserProfile} from './rider-cloth-skin.mjs';

const vec = (x=0,y=0,z=0) => new T.Vector3(x,y,z);
const clamp = T.MathUtils.clamp;
const damp = T.MathUtils.damp;
export const HUMAN_RIG = Object.freeze({ thigh:0.355, shin:0.365, upperArm:0.282, forearm:0.263, pedalTop:0.012 });
const a=vec(), b=vec();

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
  model.name='Free Cycling / anime traveler';
  root.add(model);
  const ball=new T.SphereGeometry(1,14,9);
  const shirt=toon(0x405586,{side:T.DoubleSide});
  const sleeve=toon(0x405586), cuff=toon(0x546a9b), tee=toon(0xefe2cb);
  const denim=toon(0xc0a585), rubber=toon(0xe6dbca), canvas=toon(0x28364b);
  const skin=toon(0xf2bd96), dark=toon(0x253044), ink=toon(0x454f67);
  const hitMeshes=[];
  function mesh(parent,geometry,material,x,y,z,sx,sy,sz,hit=true) {
    const obj=new T.Mesh(geometry,material);
    obj.position.set(x,y,z);obj.scale.set(sx,sy,sz);obj.castShadow=true;
    parent.add(obj);
    if(hit)hitMeshes.push(obj);
    return obj;
  }
  const ellipse=(parent,material,...args)=>mesh(parent,ball,material,...args);
  const torso=new T.Group(), face=new T.Group();
  model.add(torso,face);
  ellipse(torso,denim,0,0,0,0.119,0.092,0.163);
  const anime=addAnimeStyle(torso,face,mesh,ellipse,{shirt,tee,skin,dark,ink});
  const knot=new T.Object3D();
  model.add(knot);
  const limbs=[-1,1].map((s)=>({
    s, hip:vec(), knee:vec(), ankle:vec(), shoulder:vec(), elbow:vec(), wrist:vec(),
    solePoint:vec(), gripPoint:vec(), extend:vec(), legBend:vec(1,0,s*0.19), armBend:vec(-0.1,-0.96,s*0.68),
    trouser:makeSleevedLimb(model,mesh,[denim],trouserProfile),
    arm:makeSleevedLimb(model,mesh,[sleeve,cuff,skin],sleeveProfile),
    palm:ellipse(model,skin,0,0,0,0.047,0.034,0.037),
    boot:new T.Group(),
  }));
  for(const L of limbs) {
    model.add(L.boot);
    ellipse(L.boot,rubber,0.005,0.014,0,0.119,0.014,0.051);
    ellipse(L.boot,canvas,0.002,0.038,0,0.109,0.029,0.050);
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
    anime.update(dt,ctx.speed);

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
      L.trouser.update(L.hip,L.knee,L.ankle);

      torsoPoint(L.shoulder,0,0.374,L.s*0.170);
      L.gripPoint.copy(grips[side]);
      const g=L.gripPoint;
      L.extend.set(0.075,-0.075+Math.sin(t*2.6)*0.037+airborne*0.045,L.s*0.478).add(L.shoulder);
      L.wrist.copy(g).lerp(L.extend,k);
      solveContact(L.shoulder,L.wrist,HUMAN_RIG.upperArm,HUMAN_RIG.forearm,L.armBend,L.elbow);
      L.arm.update(L.shoulder,L.elbow,L.wrist);
      L.palm.position.copy(L.wrist);
    }
  }
  return {...reference, update, knot, hitMeshes, human:{model,legacy,cameraReference:reference.head,torso,face,limbs,wind:anime.state,clothes:anime.over,hair:anime.strands}};
}

const upZ=vec(0,0,1);
