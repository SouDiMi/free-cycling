import * as T from 'three';
import {addHead} from './rider-head-sculpt.mjs';

// Pure, bounded wind response. Speed is supplied by the game in metres/sec.
export function riderWindTarget(speed) {
  const v=Number.isFinite(speed)?Math.max(0,speed):0;
  const u=T.MathUtils.clamp((v-0.55)/11.95,0,1);
  return u*u*(3-2*u);
}
export function stepRiderWind(state,speed,dt) {
  if(!Number.isFinite(dt)||dt<=0)return;
  const goal=riderWindTarget(speed), elapsed=Math.min(dt,0.05);
  state.amount=T.MathUtils.damp(state.amount,goal,goal>state.amount?3.7:2.15,elapsed);
  state.phase=(state.phase+elapsed*(3.2+state.amount*7.5))%(Math.PI*2);
}
const tau=Math.PI*2, rings=19;
const ramp=new T.DataTexture(new Uint8Array([79,140,202,253]),4,1,T.RedFormat);
ramp.minFilter=ramp.magFilter=T.NearestFilter;
ramp.needsUpdate=true;
export const toon=(color,extra={})=>new T.MeshToonMaterial({color,gradientMap:ramp,...extra});

export function addAnimeStyle(torso,face,mesh,ellipse,palette) {
  const {shirt,tee,skin,dark,ink}=palette;
  const state={amount:0,phase:0};
  const shirtShell=new T.BufferGeometry();
  const data=new Float32Array(6*rings*3);
  const verts=new T.BufferAttribute(data,3).setUsage(T.DynamicDrawUsage);
  shirtShell.setAttribute('position',verts);
  const index=[];
  for(let y=0;y<5;y++)for(let n=0;n<rings-1;n++){
    const a=y*rings+n,b=a+1,c=a+rings,d=c+1;
    index.push(a,c,b,b,c,d);
  }
  shirtShell.setIndex(index);
  const over=mesh(torso,shirtShell,shirt,0,0,0,1,1,1,false);
  // Large enough for every flexed silhouette; keep it usable by the hit test.
  shirtShell.boundingSphere=new T.Sphere(new T.Vector3(-0.035,0.22,0),0.55);
  // Core tee plus neckline remain visible through the open shirt.
  ellipse(torso,tee,0.030,0.228,0,0.106,0.211,0.143);
  ellipse(torso,tee,0.044,0.369,0,0.079,0.065,0.098);
  ellipse(torso,skin,0.019,0.467,0,0.049,0.064,0.053);
  for(const side of [-1,1]){
    const collar=ellipse(torso,shirt,0.039,0.423,side*0.058,0.074,0.023,0.047);
    collar.rotation.z=side*0.08-0.28;
  }
  const dims=[
    [0.038,0.124,0.165,.78],[0.111,0.128,0.169,.73],[0.191,0.130,0.172,.66],
    [0.274,0.132,0.175,.61],[0.366,0.121,0.184,.51],[0.432,0.081,0.111,.46],
  ];

  const strands=addHead(face,mesh,ellipse,toon,{skin,dark,ink});

  function update(dt,speed) {
    stepRiderWind(state,speed,dt);
    const {amount,phase}=state;
    for(let j=0;j<dims.length;j++){
      const [y,rx,rz,opening]=dims[j];
      const pin=Math.pow(1-j/5,2.3);
      for(let i=0;i<rings;i++){
        const a=opening+(tau-2*opening)*i/(rings-1),ca=Math.cos(a),sa=Math.sin(a);
        const side=Math.abs(sa), tail=Math.max(0,-ca);
        const pulse=Math.sin(phase-a*2.5-j*0.40)+0.32*Math.cos(phase*2+a);
        const spread=amount*pin;
        verts.setXYZ(j*rings+i,
          0.009+rx*ca-spread*(0.036+0.14*tail+0.018*pulse),
          y+spread*(0.034+0.073*tail+0.024*pulse),
          rz*sa+sa*spread*(0.02+0.012*pulse)+(side*pin*0.004*Math.sin(i*0.95)));
      }
    }
    verts.needsUpdate=true;
    shirtShell.computeVertexNormals();
    for(const {o,roll,base,i} of strands){
      o.rotation.x=roll+amount*0.105*Math.sin(phase*1.15+i*0.7);
      o.rotation.z=base+amount*(0.33+0.08*Math.sin(phase*1.35+i*0.53));
    }
  }
  update(0,0);
  return {update,state,over,strands};
}
