import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

export const CLOUD_ROUTE = Object.freeze({
  name:'Cloud-Tide Gorge', loop:720, cleft:[0,147], reveal:[147,224], bridge:[224,438], overlook:[478,584]
});
const LOOP=CLOUD_ROUTE.loop, TAU=2*Math.PI;
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const clamp=T.MathUtils.clamp, s=(x,a,b)=>T.MathUtils.smoothstep(x,a,b);
const mod=(x,n)=>((x%n)+n)%n;
const rand=(seed)=>()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
export function gorgeBeat(d){
 const x=mod(d,LOOP);
 return x<147?'cleft':x<224?'reveal':x<438?'bridge':x<478?'approach':x<584?'overlook':'return';
}
const stoneGrades=['#344852','#596b6c','#888b79','#c39e73'].map(x=>new T.Color(x));
function terrainGeom(v,c,idx){
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(v,3));
 g.setAttribute('color',new T.Float32BufferAttribute(c,3));
 g.setIndex(idx);g.computeVertexNormals();return g;
}
const tint=new T.Color();
function rockPaint(c,h,noise,warm=0,x=0,y=0){
 // Long sediment seams, interrupted by broken ledges. The stripes use course
 // coordinates, so they keep the same direction across neighboring cliffs.
 const bed=y+x*.072+Math.sin(x*.067)*.72;
 const seams=Math.pow(.5+.5*Math.cos(bed*1.23),9);
 const ribs=.5+.5*Math.sin(bed*.41+.4*Math.cos(x*.092));

 tint.copy(stoneGrades[0]).lerp(stoneGrades[1],s(h,.02,.69))
   .lerp(stoneGrades[2],clamp(noise*.36+h*.25,0,.74))
   .lerp(stoneGrades[3],warm*s(h,.27,.95));
 tint.multiplyScalar(.72+.27*noise+.075*ribs-.23*seams);
 c.push(tint.r,tint.g,tint.b);
}

// Water-cut cliff sides. Offset the slot in the middle distance rather than
// blocking the playable road: the older rider/steering equations stay intact.
function wall(side,x0,x1,fadeIn,fadeOut,which){
 const rows=33,cols=Math.round((x1-x0)/2.45)+1,v=[],c=[],idx=[];
 for(let i=0;i<cols;i++){
  const x=T.MathUtils.lerp(x0,x1,i/(cols-1));
  const fade=s(x,x0,x0+fadeIn)*(1-s(x,x1-fadeOut,x1));
  const off=side>0?5.4:4.25;
  const edge=off+1.0*Math.sin(x*.058+side)+.55*Math.cos(x*.128)+
    (side<0?22*s(x,137,181):8*s(x,148,197));
  const peak=(21+6*Math.sin(x*.059)+3*Math.sin(x*.19+side)+5*which)*(.23+.77*fade);
  for(let j=0;j<rows;j++){
   const h=j/(rows-1), strata=Math.sin(h*66+x*.045)*.18+Math.sin(h*17-x*.3)*.24;
   const bulge=.61*Math.sin(x*.47+h*19)+.35*Math.cos(x*.8+h*28);
   const y=-5+h*(peak+5)+(.38*Math.sin(x*.63+h*31))*(h>0?1:0);
   const seam=(.5+.5*Math.sin((y+x*.072)*1.2))**5;
   const z=side*(edge+Math.pow(h,1.95)*23+(1-h)*1.0+bulge+strata+seam*.62+(1-fade)*9);
   v.push(x,y,z);
   rockPaint(c,h,clamp(.51+strata+(side>0?.14:0)+bulge*.15,0,1),side>0?.28:.03,x,y);
   if(i<cols-1&&j<rows-1){
    const k=i*rows+j;
    idx.push(k,k+rows+1,k+rows,k,k+1,k+rows+1);
   }
  }
 }
 return terrainGeom(v,c,idx);
}
function spire(cx,cz,sx,sz,h,lower,seed,bias=0){
 const rng=rand(seed),v=[],c=[],idx=[],rings=19,N=12;
 const rim=Array.from({length:N},()=>.80+rng()*.38);
 for(let j=0;j<rings;j++){
  const f=j/(rings-1), y=lower+f*(h-lower);
  const shrink=f>.84?T.MathUtils.lerp(.76,.14,s(f,.84,1)):1.15-.35*f+.13*Math.sin(f*10+seed);
  const east=Math.sin(f*5.1+seed)*sx*.17+sx*f*bias;
  for(let k=0;k<N;k++){
   const a=k*TAU/N,w=shrink*rim[k]*(.96+.12*Math.sin(j*1.2+k*6.1+seed));
   v.push(cx+east+Math.cos(a)*sx*w,y+Math.sin(a*3.1+seed)*5*(.3+f*.6),cz+Math.sin(a)*sz*w+sz*f*.27);
   rockPaint(c,f,clamp(.52+.16*Math.cos(a)+.21*Math.sin(j*1.7+k*.9)+rng()*.16,0,1),.28,v[v.length-3],v[v.length-2]);
   if(j<rings-1){const i=j*N+k,b=j*N+(k+1)%N;idx.push(i,b+N,b,i,i+N,b+N);}
  }
 }
 for(let k=1;k<N-1;k++)idx.push((rings-1)*N,(rings-1)*N+k,(rings-1)*N+k+1);
 return terrainGeom(v,c,idx);
}
function arch(){
 const v=[],c=[],idx=[],rings=61,N=17;
 for(let j=0;j<rings;j++){
  const t=j/(rings-1),a=t*Math.PI;
  const ct=V(326+19*Math.cos(a),-36+91*Math.pow(Math.sin(a),.91),-29+55*Math.cos(a));
  const refA=V(326+19*Math.cos(a+.003),-36+91*Math.pow(Math.max(0,Math.sin(a+.003)),.91),-29+55*Math.cos(a+.003));
  const refB=V(326+19*Math.cos(a-.003),-36+91*Math.pow(Math.max(0,Math.sin(a-.003)),.91),-29+55*Math.cos(a-.003));
  const f=refA.sub(refB).normalize(),u=V(1,0,0).addScaledVector(f,-f.x).normalize(),z=V().crossVectors(f,u).normalize();
  for(let k=0;k<N;k++){
   const b=k*TAU/N, skew=1+.13*Math.sin(k*3.5+j*.93)+.09*Math.cos(k*7.4+j*.33);
   const r=(8.7+11*Math.cos(a)**4+2*Math.sin(a*9)**2)*skew;
   const p=ct.clone().addScaledVector(u,Math.cos(b)*r*.79).addScaledVector(z,Math.sin(b)*r);
   v.push(p.x,p.y,p.z);
   rockPaint(c,s(p.y,-41,55),clamp(.5+.27*Math.cos(b)+.18*Math.sin(j*1.7+k*.9),0,1),.88,p.x,p.y);
   if(j<rings-1){const i=j*N+k,bn=j*N+(k+1)%N;idx.push(i,bn,bn+N,i,bn+N,i+N);}
  }
 }
 return terrainGeom(v,c,idx);
}

function shelf(x0,x1,edgeWidth,seed){
 const v=[],c=[],ix=[],n=Math.ceil((x1-x0)/3)+1,rows=16;
 for(let i=0;i<n;i++){
  const x=T.MathUtils.lerp(x0,x1,i/(n-1)),a=.55*Math.sin(x*.027)+.27*Math.sin(x*.11+seed);
  const width=edgeWidth+2.2*a;
  for(let j=0;j<rows;j++){
   const k=(j/(rows-1))*2-1,z=k*width,z0=Math.abs(z);
   const h=-.09-22*Math.pow(s(z0,3.7,width),2.1)
     +s(z0,4,7)*(.19*Math.sin(x*.59+z*1.15)+.32*Math.sin(x*.2+z));
   v.push(x,h,z);rockPaint(c,1-s(z0,3.9,width),.52+.16*a+.10*Math.sin(x*.49+z*3),.18);
   if(i<n-1&&j<rows-1){const b=i*rows+j;ix.push(b,b+1,b+rows,b+1,b+rows+1,b+rows);}
  }
 }
 return terrainGeom(v,c,ix);
}

function addStrips(root){
 const rng=rand(165),pix=new Uint8Array(128*64*4);
 for(let y=0;y<64;y++)for(let x=0;x<128;x++){
  const i=(y*128+x)*4, j=76+(rng()-.5)*22 + Math.cos(x*.1)*2 + Math.cos(y*.4+x*.2)*2;
  pix.set([j+2,j+1,j,255],i);
 }
 const map=new T.DataTexture(pix,128,64,T.RGBAFormat);
 map.colorSpace=T.SRGBColorSpace;map.needsUpdate=true;
 map.wrapS=map.wrapT=T.RepeatWrapping;map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;map.generateMipmaps=true;
 const tarmac=new T.MeshStandardMaterial({color:0xb0a794,map,roughness:.98});
 const deckMat=new T.MeshStandardMaterial({color:0x8c8b7f,map,roughness:1});
 function strip(x0,x1,z0,z1,y,mat){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute([x0,y,z0,x1,y,z0,x1,y,z1,x0,y,z1],3));
  g.setAttribute('uv',new T.Float32BufferAttribute([x0*.16,z0*.27,x1*.16,z0*.27,x1*.16,z1*.27,x0*.16,z1*.27],2));
  g.setIndex([0,2,1,0,3,2]);g.computeVertexNormals();
  const q=new T.Mesh(g,mat);q.receiveShadow=true;root.add(q);return q;
 }
 strip(-30,LOOP+24,-3,3,-.025,tarmac);
 strip(218,443,-3.26,3.26,-.071,deckMat);
 const curb=new T.MeshStandardMaterial({color:0xb9a789,roughness:.91});
 const concrete=new T.MeshStandardMaterial({color:0x635d4f,roughness:1});
 const timbers=new T.MeshStandardMaterial({color:0x63503c,roughness:.90});
 const stripe=new T.MeshStandardMaterial({color:0xd0c9a8,roughness:.92});
 for(const side of [-1,1])strip(0,LOOP,side*2.79-.028,side*2.79+.028,-.017,stripe);
 const box=(x,y,z,w,h,d)=>new T.BoxGeometry(w,h,d).translate(x,y,z);
 const pack=(g,m,cast=false)=>{if(!g.length)return;const q=new T.Mesh(mergeGeometries(g),m);q.castShadow=cast;q.receiveShadow=true;root.add(q);for(const x of g)x.dispose();return q;};
 let a=[],b=[],r=[],lamp=[],mark=[];
 for(let x=0;x<=LOOP;x+=9)mark.push(box(x,-.019,0,3.5,.006,.055));
 for(let x=219;x<443;x+=3.8){
  for(const side of [-1,1]){
   a.push(box(x,.420,side*3.1,.14,.90,.20));
   r.push(box(x+1.9,.69,side*3.1,3.84,.045,.043));
  }
 }
 b.push(box(330,-1.09,0,222,2.08,6.41));
 for(let x=243;x<440;x+=32)b.push(box(x,-7,0,3.8,13,5.1));
 for(const side of [-1,1]){
  for(const x of [45,126,191,454,524,566,644]){
   lamp.push(box(x,.54,side*3.02,.19,1.09,.19));a.push(box(x,1.1,side*3.02,.30,.17,.29));
  }
 }
 // Raised lookout sits just off the original travel lanes. No compulsory camera move.
 strip(484,550,-10.4,-2.8,-.065,deckMat);
 b.push(box(517,-1.35,-6.62,66,2.56,7.55));
 for(let x=486;x<=548;x+=4.3){a.push(box(x,.40,-10.2,.19,.94,.24));r.push(box(x+2.11,.695,-10.2,4.55,.06,.062));}
 for(const x of [501,530]){
  a.push(box(x-.84,.205,-8.3,.22,.42,.6),box(x+.84,.205,-8.3,.22,.42,.6));
  r.push(box(x,.46,-8.3,2.10,.11,.63));
 }
 pack(a,curb);pack(b,concrete);pack(r,timbers);pack(mark,stripe);pack(lamp,timbers);
}


// Bake two periodic height scales once. The generated texture is not a disk
// asset; all phones use the same cloud banks and the route's 720 m loop.
function cloudProfile(){
 const size=128, rng=rand(9077);
 const fields=[5,11,23,47].map(n=>({n,a:Float32Array.from({length:n*n},rng)}));
 const sample=({n,a},u,v)=>{
  const x=u*n,y=v*n,ix=Math.floor(x),iy=Math.floor(y),fx=s(x-ix,0,1),fy=s(y-iy,0,1);
  const get=(i,j)=>a[mod(j,n)*n+mod(i,n)];
  return T.MathUtils.lerp(T.MathUtils.lerp(get(ix,iy),get(ix+1,iy),fx),
                         T.MathUtils.lerp(get(ix,iy+1),get(ix+1,iy+1),fx),fy);
 };
 const texels=new Uint8Array(size*size*4);
 for(let j=0;j<size;j++)for(let i=0;i<size;i++){
  const u=(i+.5)/size,v=(j+.5)/size;
  const warp=(sample(fields[0],u+.48,v+.31)-.5)*.08;
  const slow=sample(fields[0],u,v)*.63+sample(fields[1],u+warp,v-warp)*.37;
  const detail=sample(fields[2],u+warp,v-warp)*.71+sample(fields[3],u,v)*.29;
  const k=(j*size+i)*4;
  texels[k]=Math.round(slow*255);texels[k+1]=Math.round(detail*255);texels[k+3]=255;
 }
 const texture=new T.DataTexture(texels,size,size,T.RGBAFormat);
 texture.wrapS=texture.wrapT=T.RepeatWrapping;
 texture.generateMipmaps=true;texture.minFilter=T.LinearMipmapLinearFilter;
 texture.magFilter=T.LinearFilter;texture.needsUpdate=true;
 return texture;
}
function createClouds(scene){
 const u={uOffset:{value:0},uFlow:{value:0},uNight:{value:0},uProfile:{value:cloudProfile()}};
 const g=new T.PlaneGeometry(1710,1410,171,141);g.rotateX(-Math.PI/2);
 const m=new T.ShaderMaterial({uniforms:u,side:T.DoubleSide,
 vertexShader:`
 varying vec3 vWorld;
 varying vec2 vCloudUV;
 uniform float uOffset,uFlow;
 uniform sampler2D uProfile;
 void main(){
  vec4 w=modelMatrix*vec4(position,1.);
  vCloudUV=vec2((w.x+uOffset)/720.,w.z/600.)-vec2(uFlow*.00125,uFlow*.00043);
  vec2 n=texture2D(uProfile,vCloudUV).rg;
  float bank=smoothstep(.27,.74,n.x*.78+n.y*.22);
  w.y+=25.*bank+2.2*(n.y-.5);
  vWorld=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;
 }
 `,
 fragmentShader:`
 varying vec3 vWorld;
 varying vec2 vCloudUV;
 uniform float uNight;
 uniform sampler2D uProfile;
 void main(){
  vec2 n=texture2D(uProfile,vCloudUV).rg;
  float roll=smoothstep(.24,.77,n.r*.69+n.g*.31);
  vec3 N=normalize(cross(dFdx(vWorld),dFdy(vWorld)));
  N*=N.y<0.?-1.:1.;
  float lit=smoothstep(-.12,.95,dot(N,normalize(vec3(-.68,.42,-.48))));
  float ripple=texture2D(uProfile,vCloudUV*3.+vec2(.28,.13)).g-.5;
  vec3 c=mix(vec3(.40,.53,.64),vec3(1.0,.92,.78),clamp(roll*.58+lit*.42+ripple*.10,0.,1.));
  float haze=1.-exp(-length(vWorld-cameraPosition)*.00265);
  c=mix(c,vec3(.70,.78,.81),haze);
  c=mix(c,c*vec3(.23,.33,.55),uNight*.86);
  gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }
 `});
 const mesh=new T.Mesh(g,m);mesh.position.set(130,-39,0);mesh.frustumCulled=false;
 mesh.name='Cloud Gorge / rolling cloud banks';scene.add(mesh);return u;
}

// The underlying surface gives a cheap horizon. These bounded banks are
// sampled through their interior, so their silhouettes and depth follow the
// actual camera ray, not a camera-facing card.
const volumeBanks = [
 // course x, altitude, lateral z, radii x/y/z
 [187,-24,-44,19,10,15], [223,-33,-88,26,14,20],
 [238,-29, 55,25,13,16], [277,-20,-48,26,13,19],
 [321,-28,-107,41,17,29], [389,-27, 44,28,13,23],
 [529,-23,-33,20,12,16], [570,-35,-86,39,18,28]
];
function makeVolumeBanks(scene,night){
 const shell=new T.SphereGeometry(1,16,10);
 const result=volumeBanks.map(([x,y,z,rx,ry,rz],i)=>{
  if(y+ry>-4 || Math.abs(z)-rz<10)throw Error('Cloud bank enters riding or camera corridor');
  const center=V(x,y,z),size=V(rx,ry,rz);
  const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{
   uCenter:{value:center},uSize:{value:size},uNight:night,uSeed:{value:i*1.71},
  },
  vertexShader:`
  varying vec3 vCloudWorld;
  void main(){
   vec4 w=modelMatrix*vec4(position,1.);
   vCloudWorld=w.xyz;
   gl_Position=projectionMatrix*viewMatrix*w;
  }
  `,
  fragmentShader:`
  varying vec3 vCloudWorld;
  uniform vec3 uCenter,uSize;
  uniform float uNight,uSeed;
  float puff(vec3 p,vec3 offset,float r){
   vec3 q=p-offset;
   return 1.-dot(q,q)/(r*r);
  }
  float density(vec3 p){
   float t=max(puff(p,vec3(-.34,-.10,.08),.59),puff(p,vec3(.03,.11,-.15),.68));
   t=max(t,puff(p,vec3(.38,-.08,.17),.52));
   t=max(t,puff(p,vec3(-.11,.29,.26),.46));
   float breakups=sin(p.x*24.+p.y*7.+uSeed)*sin(p.z*24.-p.y*13.+uSeed);
   t+=.065*breakups+.075*sin(p.x*12.+p.z*17.)*sin(p.y*21.-uSeed);
   return smoothstep(.10,.80,t);
  }
  void main(){
   vec3 o=(cameraPosition-uCenter)/uSize;
   vec3 d=normalize((vCloudWorld-cameraPosition)/uSize);
   float b=dot(o,d),disc=b*b-dot(o,o)+1.;
   if(disc<=0.)discard;
   float r=sqrt(disc),entry=max(0.,-b-r),stepLen=(-b+r-entry)/8.;
   if(stepLen<=0.)discard;
   vec3 color=vec3(0.);float alpha=0.;
   for(int i=0;i<8;i++){
    vec3 p=o+d*(entry+(float(i)+.5)*stepLen);
    float den=density(p);
    float a=(1.-exp(-den*stepLen*3.75))*(1.-alpha);
    float key=smoothstep(-.52,.61,p.y-p.x*.36-p.z*.14);
    vec3 lit=mix(vec3(.49,.64,.75),vec3(1.00,.92,.78),key);
    color+=lit*a;alpha+=a;
   }
   if(alpha<.012)discard;
   float distanceFade=1.-smoothstep(211.,303.,length(vCloudWorld-cameraPosition));
   if(distanceFade<.001)discard;
   float haze=1.-exp(-length(vCloudWorld-cameraPosition)*.002);
   vec3 c=mix(color/alpha,vec3(.69,.78,.83),haze*.72);
   c=mix(c,c*vec3(.24,.36,.56),uNight*.86);
   gl_FragColor=vec4(c,alpha*distanceFade);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }
  `});
  const mesh=new T.Mesh(shell,mat);
  mesh.name='Cloud Gorge / compact volume '+i;
  mesh.position.copy(center);mesh.scale.copy(size);scene.add(mesh);
  return {mesh,center,x,y,z,i};
 });
 return {update(k,t){
  for(const {mesh,center,x,y,z,i} of result){
   const dx=mod(x-k+LOOP*.5,LOOP)-LOOP*.5;
   center.set(dx+Math.sin(t*.082+i)*3.8,y+Math.sin(t*.11+i*1.3)*.95,z+Math.cos(t*.077+i)*2.4);
   mesh.position.copy(center);
   mesh.visible=Math.abs(dx)<348;
  }
 }, count:result.length};
}

export function createCloudGorge(scene){
 const groups=[];
 const rockM=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.99});
 const root=new T.Group();root.name='Cloud Gorge route / visual-only';
 addStrips(root);
 const near=[wall(-1,-18,180,22,43,0),wall(1,-10,209,16,39,1),wall(1,444,605,24,37,0),
   wall(-1,594,742,37,25,0),wall(1,611,753,35,29,1),arch(),shelf(-26,225,12,201),shelf(437,744,14,72)];
 for(const q of [
  // Frame the gap with rock at the road edge; keep the brighter left-hand
  // horizon free before the bridge. None of these rocks touch a ride lane.
  [182,30,14,12,31,-63,28,.22],[225,-73,18,15,18,-68,344,-.1],[249,60,19,13,32,-55,77,-.2],
  [191,-36,8,9,15,-42,661,.18],[289,-90,16,15,28,-70,55,.14],[345,45,18,15,31,-65,64,-.2],
  [399,68,18,12,55,-60,72,.2],[459,31,25,27,37,-66,973,-.12],
  [536,-24,19,13,-2,-86,263,.16],[543,-46,16,23,21,-70,148,.16],[590,23,24,19,24,-57,175,.11]
 ])near.push(spire(...q));
 const all=new T.Mesh(mergeGeometries(near),rockM);all.castShadow=true;all.receiveShadow=true;root.add(all);
 near.forEach(g=>g.dispose());
 // Near grass gives scale at the canyon mouth; there is no foliage across the span.
 const rng=rand(2944),v=[],c=[],ix=[];
 for(let i=0;i<880;i++){
  const x=rng()*LOOP, side=rng()>.5?1:-1;
  if((x>192&&x<463)||(x>486&&x<550&&side<0))continue;
  const z=side*(2.99+rng()*.5),l=.09+rng()*.32,w=.016+rng()*.021;
  tint.set(rng()>.3?'#607657':'#b19d65').multiplyScalar(.80+rng()*.38);
  const j=v.length/3;v.push(x-w,0,z,x+w,0,z+.03,x+.07,l,z+(rng()-.5)*.19);
  for(let k=0;k<3;k++)c.push(tint.r,tint.g,tint.b);
  ix.push(j,j+1,j+2);
 }
 root.add(new T.Mesh(terrainGeom(v,c,ix),new T.MeshStandardMaterial({vertexColors:true,roughness:1,side:T.DoubleSide})));
 for(let i=0;i<3;i++){const q=i===1?root:root.clone();groups.push(q);scene.add(q);}
 const farSet=[],more=rand(1047);
 for(let i=0;i<32;i++){
  const x=-185+more()*1050,z=(i%2?1:-1)*(75+more()*270);
  farSet.push(spire(x,z,14+more()*39,12+more()*30,9+more()*75,-95,i+2297,.19*(i%2?1:-1)));
 }
 const farMat=rockM.clone();farMat.color.set(0xb6cbd7);
 const far=new T.Mesh(mergeGeometries(farSet),farMat);scene.add(far);farSet.forEach(x=>x.dispose());
 const clouds=createClouds(scene);
 const banks=makeVolumeBanks(scene,clouds.uNight);
 return {
  group:root, ffMat:{uniforms:{uScale:{value:1}}},
  lampPositions(_d,out){out.forEach(v=>v.set(-4000,40,0));return out;},
  terrainHeight(_x,z){return Math.abs(z)<3.34?-.025:-29;},
  inspect:()=>({name:CLOUD_ROUTE.name,beat:root.userData.beat,meters:root.userData.meters,volumeBanks:banks.count}),
  update(distance,_dt,t,env){
   const k=mod(distance,LOOP);
   groups.forEach((r,i)=>{r.position.x=(i-1)*LOOP-k; r.visible=i===1||(i===0&&k<100)||(i===2&&k>360);});
   far.position.x=(360-k)*.46;
   banks.update(k,t);
   clouds.uOffset.value=k;clouds.uFlow.value=t;clouds.uNight.value=env.night;
   root.userData.beat=gorgeBeat(distance);root.userData.meters=k;
  },
 };
}
