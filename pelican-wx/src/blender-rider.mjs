import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {unzlibSync} from 'three/addons/libs/fflate.module.js';

function base64(b){
 const lut=new Int16Array(128).fill(-1),alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
 for(let i=0;i<alphabet.length;i++)lut[alphabet.charCodeAt(i)]=i;
 const n=(b.length*3>>2)-(b.endsWith('==')?2:b.endsWith('=')?1:0),v=new Uint8Array(n);
 for(let i=0,j=0;i<b.length;i+=4){
  const bits=(lut[b.charCodeAt(i)]<<18)|(lut[b.charCodeAt(i+1)]<<12)|
    (Math.max(0,lut[b.charCodeAt(i+2)])<<6)|Math.max(0,lut[b.charCodeAt(i+3)]);
  v[j++]=bits>>16; if(j<n)v[j++]=bits>>8; if(j<n)v[j++]=bits;
 }
 return v;
}
function unpack(pack){
 const a=unzlibSync(base64(pack)),v=new DataView(a.buffer,a.byteOffset,a.byteLength);
 if(v.getUint32(0,true)!==0x52414346)throw Error('Rider package magic');
 const end=12+v.getUint32(4,true),count=v.getUint32(8,true),maps=[];
 if(count>64||end>a.byteLength)throw Error('Rider image count/geometry size');
 for(let i=0,p=end;i<count;i++){
  const w=v.getUint32(p,true),h=v.getUint32(p+4,true);
  if(w<1||h<1||w>512||h>512||p+8+w*h*4>a.byteLength)throw Error('Rider image bounds');
  const tex=new T.DataTexture(a.slice(p+8,p+8+w*h*4),w,h,T.RGBAFormat);
  tex.flipY=false;tex.generateMipmaps=false;tex.minFilter=tex.magFilter=T.LinearFilter;
  tex.needsUpdate=true;maps.push(tex);p+=8+w*h*4;
 }
 return {glb:a.slice(12,end).buffer,maps};
}
export function loadVerifiedRider(pack){
 // Packed GLB JSON is always ASCII. This handles game runtimes without browser text APIs.
 if(typeof globalThis.TextDecoder!=='function'){
  globalThis.TextDecoder=class {decode(bytes){let s=''; for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192));return s;}};
 }
 const {glb,maps}=unpack(pack);
 const loader=new GLTFLoader();
 loader.register(parser=>({name:'Free Cycling offline textures',loadTexture(i){
  const spec=parser.json.textures[i],tex=maps[spec.source];
  if(!tex)throw Error('Missing rider texture '+i);
  const sampler=parser.json.samplers?.[spec.sampler]||{};
  const wrap=n=>n===33071?T.ClampToEdgeWrapping:n===33648?T.MirroredRepeatWrapping:T.RepeatWrapping;
  tex.wrapS=wrap(sampler.wrapS);tex.wrapT=wrap(sampler.wrapT);
  tex.name=parser.json.images?.[spec.source]?.name||'rider';
  return Promise.resolve(tex);
 }}));
 return loader.parseAsync(glb,'');
}

const v=()=>new T.Vector3(),q=()=>new T.Quaternion();
const xAxis=new T.Vector3(1,0,0),yAxis=new T.Vector3(0,1,0),zAxis=new T.Vector3(0,0,1);
const fixedYaw=q().setFromAxisAngle(yAxis,-Math.PI/2);
const scale=.915;
function tuneMobileCloth(scene){
 const visited=new Set();
 scene.traverse(o=>{
  if(!o.isMesh)return;
  const geometry=o.geometry;
  const mats=Array.isArray(o.material)?o.material:[o.material];
  for(const material of mats){
   const n=material.name||'';
   if(n.includes('Body_00_SKIN')&&!visited.has(geometry)){
    const pos=geometry.attributes.position,old=geometry.index;
    if(old){
     const keep=[];
     const exposed=i=>pos.getY(i)>1.43 || Math.abs(pos.getX(i))>.372;
     for(let k=0;k<old.count;k+=3){
      const a=old.getX(k),b=old.getX(k+1),c=old.getX(k+2);
      if(exposed(a)||exposed(b)||exposed(c))keep.push(a,b,c);
     }
     geometry.setIndex(keep);
    }
    visited.add(geometry);
   }
   if(/twill|sand chinos|shirt \/|warm cotton/i.test(n)){
    // Blender exports sheenColor independently of its weight. Keep the
    // outdoor light from turning washed cotton into near-white satin.
    if(material.sheen!==undefined){material.sheen=.12;material.sheenColor.copy(material.color);}
    if(!geometry.attributes.uv){
     const pos=geometry.attributes.position,uv=new Float32Array(pos.count*2);
     for(let j=0;j<pos.count;j++){
      uv[2*j]=pos.getX(j)*5+pos.getZ(j)*3;uv[2*j+1]=pos.getY(j)*6;
     }
     geometry.setAttribute('uv',new T.BufferAttribute(uv,2));
    }
    material.normalScale?.set(.16,.16);
    material.roughness=.84;
    if(material.roughnessMap){material.roughnessMap=null;}
    material.needsUpdate=true;
   }
  }
 });
}

export function fitRider(scene,human){
 tuneMobileCloth(scene);
 const holder=new T.Group(),parent=human.model.parent;
 holder.name='Blue traveler · rigged Blender asset';
 holder.scale.setScalar(scale);holder.quaternion.copy(fixedYaw);holder.add(scene);
 parent.add(holder);holder.updateMatrixWorld(true);
 const get=n=>{const b=scene.getObjectByName('J_Bip_'+n);if(!b?.isBone)throw Error('Missing rider bone '+n);return b;};
 const hip=get('C_Hips'),head=get('C_Head'),legGroups=[],armGroups=[];
 const rebase=v();hip.getWorldPosition(rebase);holder.worldToLocal(rebase);
 const hinge=(b,n)=>({bone:b,base:b.quaternion.clone(),dir:n.position.clone().normalize()});
 for(const k of ['L','R']){
  const bone=n=>get(k+'_'+n);
  const u=bone('UpperArm'),l=bone('LowerArm'),w=bone('Hand'),f=bone('Middle1');
  armGroups.push([hinge(u,l),hinge(l,w),hinge(w,f)]);
  const a=bone('UpperLeg'),b=bone('LowerLeg'),c=bone('Foot'),d=bone('ToeBase');
  legGroups.push([hinge(a,b),hinge(b,c),hinge(c,d)]);
  // A relaxed grip around the bar; pose knobs belong to the display rig only.
  for(const finger of ['Index','Middle','Ring','Little']){
   for(const [i,angle] of [[1,.39],[2,.60],[3,.31]]){
    const joint=bone(finger+i);
    const child=joint.children.find(n=>n.isBone);
    if(child){
     const from=child.getWorldPosition(v()).sub(joint.getWorldPosition(v())).normalize();
     const toward=new T.Vector3(0,-1,0);
     const axis=v().crossVectors(from,toward);
     if(axis.lengthSq()>.01){axis.normalize().applyQuaternion(joint.getWorldQuaternion(q()).invert());joint.rotateOnAxis(axis,angle*1.25);}
     joint.updateWorldMatrix(false,true);
    }
   }
  }
 }
 const headBase=head.quaternion.clone();
 const morphs=[];
 scene.traverse(o=>{
  if(!o.isMesh)return;
  o.castShadow=true;o.receiveShadow=false;o.frustumCulled=false;
  const i=o.morphTargetDictionary;
  if(i&&i.RideWind!==undefined)morphs.push([o.morphTargetInfluences,i.RideWind,i.RideWaveA,i.RideWaveB]);
 });
 if(!morphs.length)throw Error('Rider wind shapes absent');
 const pos=v(),end=v(),dir=v(),rest=v(),toFoot=v(),hand=v(),pivot=v();
 const correction=q(),pitchQuat=q(),yawQuat=q();
 const set=(j,a,b)=>{
  const {bone,base,dir:restDir}=j;
  parent.localToWorld(pos.copy(a));parent.localToWorld(end.copy(b));
  bone.parent.worldToLocal(pos);bone.parent.worldToLocal(end);
  bone.position.copy(pos);
  dir.subVectors(end,pos).normalize();
  rest.copy(restDir).applyQuaternion(base);
  if(dir.lengthSq()>.5)bone.quaternion.copy(correction.setFromUnitVectors(rest,dir)).multiply(base);
  else bone.quaternion.copy(base);
  bone.updateWorldMatrix(false,false);
 };
 function update(mode){
  const {torso,face,wind,limbs}=human;
  holder.quaternion.copy(torso.quaternion).multiply(fixedYaw);
  holder.position.copy(torso.position).sub(pivot.copy(rebase).multiplyScalar(scale).applyQuaternion(holder.quaternion));
  holder.updateWorldMatrix(true,true);
  // In first person the old camera stays put, without rendering the rider through it.
  holder.visible=mode!=='pov';
  if(!holder.visible)return;
  const {amount,phase}=wind;
  for(const [w,a,b,c] of morphs){w[a]=amount;w[b]=amount*Math.sin(phase);w[c]=amount*Math.cos(phase);}
  for(let i=0;i<limbs.length;i++){
   const L=limbs[i],A=armGroups[i],B=legGroups[i];
   set(A[0],L.shoulder,L.elbow);set(A[1],L.elbow,L.wrist);
   hand.subVectors(L.wrist,L.elbow).normalize().multiplyScalar(.075).add(L.wrist);
   set(A[2],L.wrist,hand);
   set(B[0],L.hip,L.knee);set(B[1],L.knee,L.ankle);
   toFoot.set(.115,-.051,0).applyAxisAngle(zAxis,L.boot.rotation.z).add(L.ankle);
   set(B[2],L.ankle,toFoot);
  }
  head.quaternion.copy(headBase).multiply(yawQuat.setFromAxisAngle(yAxis,face.rotation.y*.55))
   .multiply(pitchQuat.setFromAxisAngle(xAxis,face.rotation.z*.34));
  head.updateWorldMatrix(false,false);
 }
 return {holder,update,morphs:morphs.length};
}
export function installRiderAsset(human,pack){
 human.renderAsset={status:'loading'};
 return loadVerifiedRider(pack).then(({scene})=>{
  const draw=fitRider(scene,human);
  human.renderAsset={status:'ready',...draw};
  human.model.visible=false;
 }).catch(error=>{
  human.renderAsset={status:'fallback',message:String(error)};
  human.model.visible=true;
  console.warn('[Free Cycling] Rider asset fallback:',String(error));
 });
}