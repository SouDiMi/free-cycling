const fs=require('node:fs'),http=require('node:http'),assert=require('node:assert/strict');
const {chromium}=require(process.env.HUMAN_TEST_PLAYWRIGHT);
const fixtures={
  human:fs.readFileSync(process.argv[2]),
  pelican:fs.readFileSync(process.argv[3]),
};
const html=`<!doctype html><style>body{margin:0}canvas{display:block}</style><canvas></canvas><script>
let tick=0, pending=[];
const cv=document.querySelector('canvas');window.canvas=cv;
Object.defineProperty(performance,'now',{value:()=>tick*(1000/60)});
window.requestAnimationFrame=cb=>pending.push(cb);
window.step=(frames=1)=>{for(let n=0;n<frames;n++){tick++;const batch=pending;pending=[];batch.forEach(cb=>cb(performance.now()));}};
let hooks={};
window.touch=(kind,x,y,id=1)=>hooks[kind]({changedTouches:[{identifier:id,clientX:x,clientY:y}]});
const metrics=()=>({windowWidth:844,windowHeight:390,screenWidth:844,screenHeight:390,pixelRatio:1});
window.wx={getWindowInfo:metrics,getSystemInfoSync:metrics,createCanvas:()=>cv,createOffscreenCanvas:({width,height})=>Object.assign(document.createElement('canvas'),{width,height}),onTouchStart:f=>hooks.start=f,onTouchEnd:f=>hooks.end=f,onTouchMove:f=>hooks.move=f,onTouchCancel:f=>hooks.cancel=f};
</script><script src="game.js"></script>`;
(async()=>{
 const server=http.createServer((req,res)=>{
  const mode=req.url.split('/')[1];if(!fixtures[mode]){res.writeHead(404);res.end();return;}
  const js=req.url.endsWith('game.js');res.setHeader('Content-Type',js?'text/javascript':'text/html');res.end(js?fixtures[mode]:html);
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 let b;
 try{
  b=await chromium.launch({channel:'msedge',headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const samples={};
  for(const mode of Object.keys(fixtures)){
   const p=await b.newPage({viewport:{width:844,height:390},deviceScaleFactor:1,hasTouch:true});
   const errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.goto('http://127.0.0.1:'+server.address().port+'/'+mode+'/');
   if(mode==='human'&&process.env.REQUIRE_BLENDER_RIDER){
    await p.waitForFunction(()=>['ready','fallback'].includes(window.__pelican?.pelican.human?.renderAsset?.status),null,{timeout:15000});
    const asset=await p.evaluate(()=>{const q=window.__pelican.pelican.human.renderAsset;return {status:q.status,message:q.message,morphs:q.morphs};});
    assert.equal(asset.status,'ready',asset.message);assert(asset.morphs>5);
   }
   samples[mode]=await p.evaluate(()=>{
    const {S,settings,pelican,jump,trick,ringBell,setCamMode,bike}=window.__pelican;
    const fields=['time','speed','distance','lane','crank','pedaling','airborne','trick','jumps','tricks','bells','fish','vy','gear'];
    const renderer=window.__pelican.renderer; renderer.render=()=>{}; // Browser simulator visual validation is separate.
    const checks={}, footprint=[], lengths=[], modes=[], poses=[]; let surfaceChecks=0;
    const clamp=x=>Math.round(x*1e9)/1e9;
    const sample=(label,n)=>{window.step(n);checks[label]=Object.fromEntries(fields.map(k=>[k,typeof S[k]==='number'?clamp(S[k]):S[k]])); const q=pelican.mouth.position.clone();pelican.mouth.getWorldPosition(q);footprint.push(['mouth',...q.toArray().map(clamp)]);pelican.head.getWorldPosition(q);footprint.push(['head',...q.toArray().map(clamp)]); if(pelican.human?.limbs[0].arm){for(const l of pelican.human.limbs)for(const part of [l.arm,l.trouser]){const geo=part.object.geometry; if(!geo.attributes.position.array.every(Number.isFinite)||!geo.attributes.normal.array.every(Number.isFinite))throw Error('Non-finite rider surface: '+label);surfaceChecks++;}} if(pelican.human)poses.push(pelican.human.limbs.flatMap(L=>[L.hip,L.knee,L.ankle,L.shoulder,L.elbow,L.wrist].flatMap(v=>v.toArray().map(clamp))));};
    const tap=(x,y)=>{window.touch('start',x,y);window.touch('end',x,y);};
    window.step(1);tap(422,240);sample('default',12);
    window.touch('start',760,271);sample('pedal',25);window.touch('end',760,271);
    settings.cruise=4.9; // Below existing speed: exercise the base game's coasting branch.
    sample('released',18);
    window.touch('start',83,271);sample('left',12);window.touch('end',83,271);
    window.touch('start',694,271);sample('brake',15);window.touch('end',694,271);
    jump();sample('jump',12);sample('land',58);
    trick();sample('trick',45);ringBell();sample('bell',175); sample('regrip',115);
    for(const id of ['orbit','chase','side','cine','pov']){setCamMode(id,true);window.step(1);modes.push(window.__pelicanWxState().camMode);}
    if(pelican.human){
     const d=(p,q)=>p.distanceTo(q);
     for(const L of pelican.human.limbs){
      lengths.push({sole:d(L.solePoint,(L.s===-1?bike.anchors.pedalL:bike.anchors.pedalR).position),
         hand:d(L.palm.position,L.gripPoint),nodes:[L.knee,L.ankle,L.wrist,L.elbow].every(v=>[v.x,v.y,v.z].every(Number.isFinite))});
     }
    }
    let wind=null;
    if(pelican.human?.wind){
     const h=pelican.human, slowDown=[];const applied=h.renderAsset?.holder;
     if(applied){setCamMode('side',true);window.step(1);}
     const modal=()=>{let list=[];applied?.traverse(o=>{if(o.morphTargetDictionary?.RideWind!==undefined)list.push(o.morphTargetInfluences[o.morphTargetDictionary.RideWind]);});return list;};
     const snap=()=>({amount:h.wind.amount,phase:h.wind.phase,
      hem:Array.from(h.clothes.geometry.attributes.position.array.slice(24,27)),
      hair:h.hair[2].o.rotation.z,morphs:modal()});
     const sampleAt=speed=>{S.speed=settings.cruise=speed;window.step(160);return snap();};
     const idle=sampleAt(0),slow=sampleAt(3),cruise=sampleAt(7),fast=sampleAt(13);
     window.step(1);const flutter=snap();
     S.paused=true;window.step(8);const paused=snap();S.paused=false;
     S.speed=settings.cruise=0;
     for(let i=0;i<3;i++){window.step(10);slowDown.push(snap().amount);}
     const settled=sampleAt(0);
     wind={idle,slow,cruise,fast,flutter,paused,slowDown,settled};
    }
    const avatar=pelican.human?.renderAsset;
    const fit=[];
    if(avatar?.status==='ready'){
     setCamMode('pov',true);window.step(1);const firstPersonHidden=!avatar.holder.visible; setCamMode('side',true);window.step(1);
     for(const [i,L] of pelican.human.limbs.entries()){
      const s=i?'R':'L';
      for(const [bone,goal] of [['Hand',L.wrist],['Foot',L.ankle]]){
       const ref=avatar.holder.getObjectByName('J_Bip_'+s+'_'+bone);
       const sample=ref.getWorldPosition(goal.clone());
       pelican.root.worldToLocal(sample);
       fit.push(sample.distanceTo(goal));
      }
     }
     fit.push(Number(firstPersonHidden));
    }
    const route=[],volumeCounts=[];
    if(window.__pelicanWxState().route){
     for(const x of [0,146.5,147,223.5,224,437.5,438,478,583.5,584,720,867]){
      S.distance=x;window.step(1);
      const view=window.__pelicanWxState().route;route.push(view.beat);volumeCounts.push(view.volumeBanks);
     }
    }
    return {checks,footprint,modes,lengths,poses,wind,surfaceChecks,fit,route,volumeCounts};
   });
   assert.deepEqual(errors,[]);
   await p.close();
  }
  const {human,pelican}=samples; if(process.env.DEBUG_RIDER_AB)console.log(JSON.stringify(samples));
  assert.deepEqual(human.checks,pelican.checks);
  assert.deepEqual(human.footprint,pelican.footprint); if(pelican.poses.length)assert.deepEqual(human.poses,pelican.poses);
  assert.deepEqual(human.modes,['orbit','chase','side','cine','pov']);
  assert.deepEqual(human.modes,pelican.modes);
  assert.equal(human.checks.jump.airborne,true);assert.equal(human.checks.land.airborne,false);
  assert.equal(human.checks.trick.tricks,1);assert.equal(human.checks.bell.bells,1);
  assert.equal(human.checks.default.pedaling,true);assert.equal(human.checks.pedal.pedaling,true);assert.equal(human.checks.released.pedaling,false);
  assert(human.checks.left.lane<human.checks.released.lane);
  assert(human.checks.brake.speed<human.checks.left.speed);
  assert.equal(human.lengths.length,2);
  for(const hit of human.lengths){assert(hit.nodes);assert.equal(hit.sole,0);assert(hit.hand<0.003);}
  if(process.env.REQUIRE_GORGE){assert.deepEqual(human.route,['cleft','cleft','reveal','reveal','bridge','bridge','approach','overlook','overlook','return','cleft','reveal']);assert.deepEqual(pelican.route,[]);if(process.env.REQUIRE_GORGE_VOLUME)assert.deepEqual(human.volumeCounts,Array(12).fill(8));}
  if(process.env.REQUIRE_BLENDER_RIDER){assert.equal(human.fit.length,5);assert(human.fit.slice(0,4).every(x=>x<.0001),JSON.stringify(human.fit));assert.equal(human.fit[4],1);}
  if(process.env.REQUIRE_SCULPT)assert.equal(human.surfaceChecks,40);
  if(process.env.REQUIRE_RIDER_WIND)assert(human.wind,'Speed-varying appearance must be present');
  if(human.wind){
   const {idle,slow,cruise,fast,flutter,paused,slowDown,settled}=human.wind;
   assert(idle.amount<0.001 && slow.amount>0.08 && slow.amount<0.2);
   assert(cruise.amount>0.5 && cruise.amount<0.65 && fast.amount>0.97);
   if(process.env.REQUIRE_BLENDER_RIDER){assert(fast.morphs.length>5);for(const p of [idle,slow,cruise,fast,settled])assert(p.morphs.every(m=>Math.abs(p.amount-m)<1e-8));}
   assert(fast.hem[0]<cruise.hem[0] && cruise.hem[0]<slow.hem[0] && slow.hem[0]<idle.hem[0]);
   assert(fast.hem[1]>idle.hem[1]+0.07 && fast.hair>idle.hair+0.14);
   assert.notDeepEqual(fast.hem,flutter.hem);
   assert.deepEqual(paused,flutter);
   assert(slowDown[0]<fast.amount && slowDown[0]>slowDown[1] && slowDown[1]>slowDown[2] && slowDown[2]>0.25);
   assert(settled.amount<0.005);
  }
  console.log(JSON.stringify({match:true,route:human.route,poses:pelican.poses.length,states:Object.keys(human.checks),modes:human.modes,contacts:human.lengths,wind:human.wind}));
 }finally{if(b)await b.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
