import * as T from 'three';
const tau=Math.PI*2;
const interp=T.MathUtils.lerp;
// Lower jaw, temple and crown are one authored surface. The nose is part of
// the front surface and all features are laid onto it instead of floating.
const headProfile=[
 [-.112,.041,.019,.014],[-.102,.065,.039,.022],[-.084,.076,.055,.030],
 [-.062,.082,.066,.040],[-.039,.086,.074,.054],[-.014,.085,.079,.071],
 [.010,.084,.082,.081],[.036,.081,.083,.083],[.060,.071,.076,.078],
 [.083,.047,.060,.065],[.103,.020,.033,.032],[.111,.002,.005,.004],
];
const blend=(y)=>{
 const i=headProfile.findIndex(r=>r[0]>y);
 if(i<1)return headProfile[i===0?0:headProfile.length-1];
 const a=headProfile[i-1],b=headProfile[i],t=(y-a[0])/(b[0]-a[0]);
 return [y,interp(a[1],b[1],t),interp(a[2],b[2],t),interp(a[3],b[3],t)];
};
const bump=(y,z)=>.018*Math.exp(-Math.pow((y+.027)/.018,2)-Math.pow(z/.014,2))
 +.007*Math.exp(-Math.pow((y+.011)/.031,2)-Math.pow(z/.011,2));
function faceX(y,z){
 const [,,,back]=blend(y);
 const [,front,wide]=blend(y),cos=Math.sqrt(Math.max(0,1-(z/wide)**2));
 return front*Math.pow(cos,.68)+bump(y,z)-back*.012;
}
export function addHead(face,mesh,ellipse,paint,{skin,dark,ink}) {
 const N=44, positions=[], idx=[];
 for(let row=0;row<36;row++){
  const y=interp(-.112,.111,row/35),[,f,w,b]=blend(y);
  for(let i=0;i<N;i++){
   const a=tau*i/N,cs=Math.cos(a),z=Math.sin(a)*w;
   positions.push(cs>=0?faceX(y,z):(Math.max(.023,b)*cs),y,z);
   if(row<35){
    const j=row*N+i,k=row*N+(i+1)%N;
    idx.push(j,j+N,k,k,j+N,k+N);
   }
  }
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setIndex(idx);geo.computeVertexNormals();
 mesh(face,geo,skin,0,0,0,1,1,1);
 // Features are attached to the sculpt; the outline comes from real shapes, not facial animation.
 function mark(poly,mat,lift=.0015){
  const cx=poly.reduce((s,q)=>s+q[0],0)/poly.length,cy=poly.reduce((s,q)=>s+q[1],0)/poly.length;
  const coords=[faceX(cy,cx)+lift,cy,cx];
  const triangles=[];
  poly.forEach(([z,y],i)=>{
   coords.push(faceX(y,z)+lift,y,z);triangles.push(0,i+1,(i+1)%poly.length+1);
  });
  const g=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(coords,3));
  g.setIndex(triangles);g.computeVertexNormals();
  return mesh(face,g,mat,0,0,0,1,1,1,false);
 }
 const upper=paint(0x332a38,{side:T.DoubleSide}),light=paint(0xf5e8dd,{side:T.DoubleSide});
 const iris=paint(0x453048,{side:T.DoubleSide}),lips=paint(0xad7066,{side:T.DoubleSide});
 for(const s of [-1,1]){
  const eye=(pairs,mat,lift)=>mark(pairs.map(([z,y])=>[z*s,y]),mat,lift);
  eye([[.022,.003],[.033,.015],[.047,.016],[.061,.011],[.056,.002],[.046,-.002],[.031,-.001]],upper,.0015);
  eye([[.024,.004],[.035,.011],[.048,.012],[.058,.009],[.053,.003],[.043,0],[.032,.001]],light,.0022);
  eye([[.032,.005],[.033,.011],[.040,.013],[.045,.009],[.043,.002],[.037,0]],iris,.0032);
  eye([[.025,.028],[.039,.035],[.051,.033],[.063,.027],[.050,.027],[.039,.030]],upper);
  ellipse(face,skin,-.023,-.022,s*.077,.022,.026,.013);
 }
 mark([[-.025,-.067],[-.012,-.065],[0,-.066],[.013,-.065],[.024,-.067],[0,-.070]],lips);
 const base=ellipse(face,dark,-.024,.052,0,.098,.079,.087);
 base.rotation.z=-.14;
 ellipse(face,dark,-.060,.013,0,.055,.067,.075);
 // Swept, tapered locks oriented along the sculpt instead of radial spheres.
 function lockGeometry(points,width,depth){
  const g=new T.BufferGeometry(),verts=[],ids=[],curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
  const N=10,M=13,side=new T.Vector3(),axis=new T.Vector3(),v=new T.Vector3();
  for(let i=0;i<M;i++){
   const t=i/(M-1),p=curve.getPoint(t),dir=curve.getTangent(t);
   side.set(0,0,1).addScaledVector(dir,-dir.z).normalize();
   axis.crossVectors(side,dir);
   const shape=(.66+.50*Math.sin(Math.PI*t))*Math.pow(Math.max(.003,1-t),.62);
   for(let n=0;n<N;n++){
    const a=tau*n/N; v.copy(p).addScaledVector(side,width*shape*Math.cos(a)).addScaledVector(axis,depth*shape*Math.sin(a));
    verts.push(v.x,v.y,v.z);
    if(i<M-1){
     const k=i*N+n,m=i*N+(n+1)%N;
     ids.push(k,k+N,m,m,k+N,m+N);
    }
   }
  }
  g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setIndex(ids);g.computeVertexNormals(); return g;
 }
 const darkSide=dark.clone(),inkSide=ink.clone();darkSide.side=inkSide.side=T.DoubleSide;
 const strands=[
  [[.012,.090,.021],[[0,0,0],[.055,.017,-.006],[.090,-.020,-.022],[.080,-.069,-.049]],.033,.010],
  [[-.008,.097,.039],[[0,0,0],[.047,.021,.015],[.080,-.008,.019],[.075,-.050,.059]],.034,.010],
  [[-.039,.101,.016],[[0,0,0],[.013,.020,-.007],[-.025,.038,-.022],[-.084,.032,-.026]],.047,.012],
  [[-.020,.096,-.033],[[0,0,0],[.041,.027,-.009],[.051,.015,-.034],[-.004,-.013,-.051]],.030,.015],
  [[-.052,.081,.058],[[0,0,0],[-.021,.019,.014],[-.062,.018,.020],[-.083,.005,.009]],.040,.012],
  [[-.061,.071,-.052],[[0,0,0],[-.025,.019,-.017],[-.053,.016,-.029],[-.075,.003,-.018]],.040,.012],
  [[-.053,.028,.058],[[0,0,0],[-.019,.014,.013],[-.045,.005,.012],[-.063,-.029,.004]],.029,.010],
  [[-.059,.026,-.058],[[0,0,0],[-.031,.014,-.012],[-.057,.002,-.016],[-.073,-.027,-.004]],.030,.019],
 ].map(([start,pts,w,d],i)=>({o:mesh(face,lockGeometry(pts,w,d),i%3===1?inkSide:darkSide,...start,1,1,1,false),roll:0,base:0,i}));
 return strands;
}
