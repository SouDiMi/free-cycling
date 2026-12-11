import * as T from 'three';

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
const ramp=new T.DataTexture(new Uint8Array([38,104,178,248]),4,1,T.RedFormat);
ramp.minFilter=ramp.magFilter=T.NearestFilter;
ramp.needsUpdate=true;
export const toon=(color,extra={})=>new T.MeshToonMaterial({color,gradientMap:ramp,...extra});

export function addAnimeStyle(torso,face,mesh,ellipse,palette) {
  const {shirt,tee,skin,dark,ink}=palette;
  const textureless=new T.SphereGeometry(1,20,14);
  const sculpt=textureless.clone();
  const p=sculpt.attributes.position;
  for(let i=0;i<p.count;i++){
    const y=p.getY(i);
    const jaw=T.MathUtils.lerp(0.61,1,T.MathUtils.smoothstep(y,-1,-0.35));
    p.setZ(i,p.getZ(i)*jaw);
    p.setX(i,p.getX(i)*(y<0?1.02:0.98)+Math.max(0,-y)*0.10);
  }
  sculpt.computeVertexNormals();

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
  ellipse(torso,tee,0.016,0.237,0,0.107,0.208,0.139);
  ellipse(torso,tee,0.044,0.369,0,0.079,0.065,0.098);
  ellipse(torso,skin,0.019,0.467,0,0.049,0.064,0.053);
  for(const side of [-1,1]){
    const collar=ellipse(torso,shirt,0.039,0.423,side*0.058,0.074,0.023,0.047);
    collar.rotation.z=side*0.08-0.28;
  }
  const dims=[
    [0.054,0.124,0.160],[0.117,0.124,0.169],[0.191,0.129,0.168],
    [0.274,0.132,0.173],[0.366,0.119,0.184],[0.432,0.081,0.107],
  ];

  mesh(face,sculpt,skin,-0.003,-0.009,0,0.093,0.111,0.078);
  const headBack=ellipse(face,dark,-0.051,0.030,0,0.073,0.097,0.083);
  headBack.rotation.z=-0.34;
  ellipse(face,dark,-0.019,0.070,0,0.106,0.061,0.082);
  // Nose, eyes, eyebrows are small neutral shape accents; no face animation.
  const nose=mesh(face,new T.IcosahedronGeometry(1,1),skin,0.086,-0.021,0,0.020,0.023,0.017);
  nose.rotation.z=0.25;
  const eyeWhite=toon(0xf1e4d1), iris=toon(0x493225);
  for(const side of [-1,1]){
    ellipse(face,skin,-0.006,-0.016,side*0.072,0.024,0.030,0.013);
    const sclera=ellipse(face,eyeWhite,0.077,0.003,side*0.041,0.008,0.011,0.021);
    const pupil=ellipse(face,iris,0.080,0.003,side*0.041,0.007,0.011,0.009);
    const brow=ellipse(face,ink,0.075,0.027,side*0.043,0.010,0.004,0.023);
    for(const piece of [sclera,pupil,brow])piece.rotation.y=-side*0.46;
  }
  ellipse(face,toon(0xa86b62),0.084,-0.061,0,0.003,0.002,0.020);

  const lockGeo=new T.SphereGeometry(1,12,9);
  const lockPos=lockGeo.attributes.position;
  for(let i=0;i<lockPos.count;i++){
    const y=lockPos.getY(i), shape=0.18+0.82*(1-(y+1)*0.5);
    lockPos.setXYZ(i,lockPos.getX(i)*shape,y+1,lockPos.getZ(i)*shape);
  }
  lockGeo.computeVertexNormals();
  const strands=[
    [0.049,0.078,-0.042,0.031,0.054,0.033,-0.99,0.72],
    [0.043,0.084,0.001,0.038,0.061,0.043,-0.41,-0.72],
    [-0.009,0.094,0.039,0.037,0.056,0.038,-0.60,-0.72],
    [-0.042,0.079,0.055,0.038,0.055,0.033,-0.66,-1.08],
    [-0.047,0.083,-0.039,0.033,0.050,0.031,-0.73,0.70],
    [-0.072,0.045,0.027,0.032,0.057,0.028,-1.31,-0.62],
    [-0.077,0.047,-0.032,0.031,0.050,0.028,-1.38,0.58],
    [0.058,0.072,-0.041,0.028,0.034,0.034,2.54,0.51],
  ].map(([x,y,z,sx,sy,sz,pitch,roll],i)=>{
    const o=mesh(face,lockGeo,i%3===1?ink:dark,x,y,z,sx,sy,sz,false);
    // Positive z rotates the up-axis toward the back (-x).
    o.rotation.set(roll,0,-pitch*0.57+0.31,'ZXY');
    return {o,roll,base:o.rotation.z,i};
  });

  function update(dt,speed) {
    stepRiderWind(state,speed,dt);
    const {amount,phase}=state;
    for(let j=0;j<dims.length;j++){
      const [y,rx,rz]=dims[j];
      const pin=Math.pow(1-j/5,2.3);
      for(let i=0;i<rings;i++){
        const a=0.41+(tau-0.82)*i/(rings-1),ca=Math.cos(a),sa=Math.sin(a);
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
