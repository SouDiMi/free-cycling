import * as T from 'three';
const v=()=>new T.Vector3(), crossHint=new T.Vector3(0,0,1);
// Surface skin follows the exact two existing bone endpoints. Rings around the
// bend share vertices, removing the seam without modifying either bone.
export function makeSleevedLimb(parent,mesh,materials,profile) {
 const count=20, last=profile.length-1, geo=new T.BufferGeometry(), idx=[];
 const pos=new T.BufferAttribute(new Float32Array(count*profile.length*3),3).setUsage(T.DynamicDrawUsage);
 geo.setAttribute('position',pos);
 let groupStart=0, lastMaterial=profile[0][3]||0;
 for(let i=0;i<last;i++){
  const material=profile[i][3]||0;
  if(material!==lastMaterial){geo.addGroup(groupStart,idx.length-groupStart,lastMaterial);groupStart=idx.length;lastMaterial=material;}
  for(let j=0;j<count;j++){
   const a=i*count+j,b=i*count+(j+1)%count,c=a+count,d=b+count;
   idx.push(a,b,c,b,d,c);
  }

 }
 geo.addGroup(groupStart,idx.length-groupStart,lastMaterial);
 geo.setIndex(idx);
 geo.boundingSphere=new T.Sphere(new T.Vector3(0,0.72,0),1.12);
 const object=mesh(parent,geo,materials,0,0,0,1,1,1);
 const p=v(), dir=v(), f=v(), g=v(), x=v(), z=v(), front=v();
 const c1=v(), c2=v();
 function sample(y,A,B,C,out){
  // A short quadratic blend adds volume at the elbow/knee without shifting the contact points.
  const w=0.145;
  if(y<1-w){out.copy(A).lerp(B,y);return;}
  if(y>1+w){out.copy(B).lerp(C,y-1);return;}
  c1.copy(A).lerp(B,1-w); c2.copy(B).lerp(C,w);
  const t=(y-1+w)/(2*w);
  out.copy(c1).multiplyScalar((1-t)*(1-t)).addScaledVector(B,2*(1-t)*t).addScaledVector(c2,t*t);
 }
 function update(A,B,C) {
  for(let i=0;i<=last;i++){
   const [t,rx,rz,,crease=0]=profile[i];
   sample(t,A,B,C,p); sample(t-0.01,A,B,C,f); sample(t+0.01,A,B,C,g);
   dir.subVectors(g,f).normalize();
   z.copy(crossHint).addScaledVector(dir,-dir.z);
   if(z.lengthSq()<0.035){z.set(1,0,0).addScaledVector(dir,-dir.x);}
   z.normalize();x.crossVectors(z,dir).normalize();
   for(let j=0;j<count;j++){
    const angle=j*Math.PI*2/count;
    const wave=1+crease*(0.55*Math.cos(3*angle)+0.45*Math.sin(5*angle));
    front.copy(p).addScaledVector(x,rx*Math.cos(angle)*wave).addScaledVector(z,rz*Math.sin(angle)*wave);
    pos.setXYZ(i*count+j,front.x,front.y,front.z);
   }
  }
  pos.needsUpdate=true;geo.computeVertexNormals();
 }
 return {update,object};
}
// Normalized distance along two-bone solve; column 4 is the strip's material.
export const trouserProfile=[
 [-0.07,0.005,0.005,0],[0.01,0.068,0.067,0],[0.24,0.074,0.069,0,.055],
 [0.58,0.061,0.059,0,.09],[0.84,0.055,0.052,0,.08],[1,0.053,0.050,0,.04],
 [1.17,0.049,0.049,0,.07],[1.49,0.046,0.045,0,.08],[1.78,0.040,0.041,0,.085],
 [1.9,0.040,0.041,0,.11],[1.965,0.037,0.039,0,.04],[2,0.005,0.006,0],
];
export const sleeveProfile=[
 [-0.085,0.010,0.010,0],[0.01,0.055,0.060,0],[0.27,0.059,0.056,0,.03],
 [0.56,0.052,0.051,0,.055],[0.77,0.050,0.048,1,.06],[0.82,0.050,0.047,0,.05],
 [0.87,0.048,0.046,1,.03],[0.91,0.039,0.038,2],[1.01,0.035,0.033,2],
 [1.23,0.035,0.031,2],[1.55,0.029,0.026,2],[1.86,0.022,0.023,2],[2.035,0.021,0.021,2],
 [2.065,0.004,0.004,2],
];