import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
const here=path.dirname(fileURLToPath(import.meta.url));
const workspace=path.join(os.homedir(),'Documents','Pelican-3D-reference-54adc1f');
const upstream=path.resolve(process.env.PELICAN_UPSTREAM||path.join(workspace,'upstream'));
const deps=path.resolve(process.env.PELICAN_DEPS|| (fs.existsSync(path.join(here,'node_modules/esbuild'))?here:path.join(workspace,'runner')));
const pinned='54adc1fb64155f9dd7c1c90ecae7b8185ac540b8';
const resolved=execFileSync('git',['-c','safe.directory='+upstream.replaceAll('\\','/'),'-C',upstream,'rev-parse','HEAD'],{encoding:'utf8'}).trim();
if(resolved!==pinned)throw new Error('Unverified upstream: expected '+pinned+' got '+resolved);
const gitread=p=>execFileSync('git',['-c','safe.directory='+upstream.replaceAll('\\','/'),'-C',upstream,'show',pinned+':pelican-bike/'+p],{encoding:'utf8',maxBuffer:4*1024*1024});
const require=createRequire(path.join(deps,'package.json'));
const {build}=require('esbuild');
const src=path.join(upstream,'pelican-bike','src');
const replace=(code,from,to)=>{if(!code.includes(from))throw Error('Pinned integration anchor not found: '+from);return code.replace(from,to);};
const local=p=>JSON.stringify(path.join(here,'src',p).replaceAll('\\','/'));
const importer='import {adapter,pointerSurface,GuiStandIn as GUI} from '+local('platform.js')+';\n';
const doc='const document=adapter.document;';
const riderVariant=process.env.FREE_CYCLING_RIDER||'blender';
if(!['blender','human','pelican'].includes(riderVariant))throw new Error('Expected FREE_CYCLING_RIDER=blender, human or pelican');
const routeVariant=process.env.FREE_CYCLING_ROUTE||'gorge';
if(!['gorge','coast'].includes(routeVariant))throw new Error('Expected FREE_CYCLING_ROUTE=gorge or coast');
function adaptMain(code){
 if(routeVariant==='gorge'){
  code='import {createCloudGorge} from '+local('cloud-gorge.mjs')+';\n'+code;
  code=replace(code,'const world = createWorld(scene, { density: quality.density });','const world = createCloudGorge(scene);\n  ocean.mesh.visible=false;');
  code=replace(code,"  hour: +qp('time', 17.35),","  hour: +qp('time', 8.2),");
  code=replace(code,'scene.fog.density = 0.0052 * settings.fog;','scene.fog.density = 0.0021 * settings.fog;\n  scene.fog.color.lerp(GORGE_FOG, 0.55*(1-night));');
  code=replace(code,'const pal = {};','const pal = {};\nconst GORGE_FOG = new THREE.Color(0xb1c3c7);');
  code=replace(code,'if (p.z < SHORE_GUARD) return Math.max(SEA_LEVEL + 0.4, terrainHeight(wx, p.z));','if (p.z < SHORE_GUARD) return world.terrainHeight(wx,p.z);');
  code=replace(code,'return terrainHeight(wx, p.z);','return world.terrainHeight(wx, p.z);');
  code=replace(code,'const hitSea = raycaster.intersectObject(ocean.mesh, false);','const hitSea = [];');
 }
 if(riderVariant!=='pelican'){
  code=replace(code,"import { createPelican } from './pelican.js';","import { createPelican } from './pelican.js';\nimport {createHumanRider} from "+local('human-rider.mjs')+";\nimport {BIKE_POINTS as HUMAN_BIKE_POINTS} from './bicycle.js';");
  code=replace(code,'const pelican = createPelican();','const pelican = createHumanRider(createPelican(), HUMAN_BIKE_POINTS.saddle);');
  code=replace(code,'    crankAngle: S.crank,','    crankAngle: S.crank, speed: S.speed,');
  // The approved look has no scarf; the reference build is unchanged.
  code=replace(code,'if (settings.scarf) {','scarf.mesh.visible=false;\n  if (settings.scarf && !pelican.human) {');
 }
 if(riderVariant==='blender'){
  code='import {installRiderAsset} from '+local('blender-rider.mjs')+';\n'+code;
  code=replace(code,'pelican.root.updateMatrixWorld(true);','pelican.root.updateMatrixWorld(true);\n  pelican.human.renderAsset?.update?.(camMode);');
  code+='\ninstallRiderAsset(pelican.human,__RIDER_PACK__);\n';
 }
 code=replace(code,"import GUI from 'lil-gui';",importer+'import {createOverlay} from '+local('overlay.js')+';\n');
 code=replace(code,'const Q = new URLSearchParams(location.search);',doc+"\nconst window=adapter.window, addEventListener=adapter.addEventListener, requestAnimationFrame=adapter.requestAnimationFrame;\nlet {width:innerWidth,height:innerHeight}=adapter.metrics();\nconst Q={has(k){return k==='q'},get(k){return k==='q'?'medium':null;}};");
 code=replace(code,"const isTouch = matchMedia('(pointer: coarse)').matches;","const isTouch = true;");
 code=replace(code,"new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: false })", "new THREE.WebGLRenderer({canvas:adapter.screen, antialias:false,powerPreference:'high-performance',preserveDrawingBuffer:false})");
 code=replace(code,'new OrbitControls(orbitCam, renderer.domElement)','new OrbitControls(orbitCam, pointerSurface)');
 code=code.replaceAll('renderer.domElement.addEventListener(\'pointer','pointerSurface.addEventListener(\'pointer');
 code=replace(code,'Math.min(timer.getDelta(), 1 / 20)','Math.max(0, Math.min(timer.getDelta(), 1 / 20))');
 code=replace(code,"  timer.update(ts);","  timer.update(); // WeChat RAF can use a different timestamp epoch than performance.now.");
 code=replace(code,"  composer.render();","  composer.render();\n  drawWx();");
 code=replace(code,"addEventListener('resize', () => {", "addEventListener('resize', () => {\n  ({width:innerWidth,height:innerHeight}=adapter.metrics());");
 code=replace(code,"  bloom.resolution.set(innerWidth / 2, innerHeight / 2);","  bloom?.resolution.set(innerWidth / 2, innerHeight / 2);");
 return code+`
const nativeAudioAvailable=typeof wx.createWebAudioContext==='function';
if(!nativeAudioAvailable)settings.music=false;
const drawWx=createOverlay(renderer,{
 state:()=>({speed:S.speed*3.6,cadence:S.cadence,gear:S.gear+1,distance:S.distance,elapsed:S.time,camera:camMode,route:world.inspect?.(),
 timeOfDay:settings.hour,timeFlow:settings.timeFlow,paused:S.paused,muted:!settings.music||!nativeAudioAvailable,started:S.started,fish:S.fish,
 achievements:achieved.size}),
 action(a,on,v){const map={steerLeft:'left',steerRight:'right',pedal:'up',brake:'down'};
  if(map[a]){keys[map[a]]=on;return;}if(!on)return;
  if(a==='start')start(settings.music);
  else if(a==='startMute'){settings.music=false;start(false);}
  else if(a==='mute'&&nativeAudioAvailable){if(!S.started)settings.music=!settings.music;else toggleMusic();}
  else if(a==='pause'){S.paused=!S.paused;audio.mute(S.paused);}
  else if(a==='jump')jump();
  else if(a==='trick')trick();
  else if(a==='bell')ringBell();
  else if(a==='honk')honk();
  else if(a==='timeFlow')settings.timeFlow=!settings.timeFlow;
  else if(a==='timeSet'&&Number.isFinite(v))settings.hour=v;
  else if(a==='gearUp'||a==='gearDown'){S.gear=clamp(S.gear+(a==='gearUp'?1:-1),0,GEARS.length-1);S.lastGearManual=S.time;}
  else if(a==='share'){
   const unavailable=()=>wx.showToast?.({title:'当前环境无法分享',icon:'none'});
   if(typeof wx.shareAppMessage!=='function')unavailable();
   else try{wx.shareAppMessage({title:'鹈鹕骑行｜沿海骑一段'});}catch{unavailable();}
  }
  else if(a==='cameraNext')setCamMode(CAMS[(CAMS.findIndex(c=>c.id===camMode)+1)%CAMS.length].id);
  else if(/^camera[0-4]$/.test(a))setCamMode(CAMS[+a.slice(-1)].id);
  else if(['helmet','scarf','autopilot','autoGear','bloom'].includes(a)){settings[a]=!settings[a];if(a==='scarf')scarf.mesh.visible=settings.scarf;}
 }});
(globalThis.GameGlobal||globalThis).__pelican=window.__pelican;
(globalThis.GameGlobal||globalThis).__pelicanWxState=()=>({S,camMode,route:world.inspect?.()});
`;
}
const out=path.join(here,'dist');fs.mkdirSync(out,{recursive:true});
await build({absWorkingDir:here,entryPoints:['pelican-entry'],outfile:path.join(out,'game.js'),
 nodePaths:[path.join(deps,'node_modules')],bundle:true,define:riderVariant==='blender'?{__RIDER_PACK__:JSON.stringify(fs.readFileSync(path.join(here,'assets','rider.wxpack')).toString('base64'))}:{},format:'iife',target:'es2020',minify:true,legalComments:'eof',
 plugins:[{name:'pin-and-adapt-pelican',setup(b){
 b.onResolve({filter:/^three(?:\/|$)/},args=>({path:args.path==='three'?path.join(deps,'node_modules/three/build/three.module.js'):require.resolve(args.path)}));
 b.onResolve({filter:/^\./,namespace:'file'},args=>({path:path.resolve(path.dirname(args.importer),args.path)}));
 b.onResolve({filter:/^pelican-entry$/},()=>({path:'main.js',namespace:'pinned-pelican'}));
 b.onResolve({filter:/.*/,namespace:'pinned-pelican'},args=>{
  if(args.path.startsWith('./'))return {path:path.basename(args.path),namespace:'pinned-pelican'};
  if(path.isAbsolute(args.path))return {path:args.path};
  return {path:require.resolve(args.path)};
 });
 b.onLoad({filter:/\.js$/,namespace:'pinned-pelican'},args=>{
  const f=args.path;let code=gitread('src/'+f);
  if(f==='main.js')code=adaptMain(code);else if(f==='textures.js')code=importer+doc+'\n'+code;
  else if(f==='audio.js')code=replace(code,'const AC = window.AudioContext || window.webkitAudioContext;\n    if (!AC) return;\n    const ctx = new AC();',
   "if(typeof wx.createWebAudioContext!=='function')return;\n    const ctx=wx.createWebAudioContext();\n    if(!ctx||!['createBiquadFilter','createBuffer','createBufferSource','createConvolver','createDynamicsCompressor','createGain','createOscillator','createStereoPanner','resume','suspend'].every(k=>typeof ctx[k]==='function')){ctx?.close?.();return;}");
  return{contents:code,resolveDir:here};
 });
 }}]});
for(const f of ['game.json','project.config.json'])fs.copyFileSync(path.join(here,'config',f),path.join(out,f));
fs.copyFileSync(path.join(here,'THIRD_PARTY_NOTICES.txt'),path.join(out,'THIRD_PARTY_NOTICES.txt'));
console.log('Built native WeChat game '+fs.statSync(path.join(out,'game.js')).size+' bytes; original source revision '+pinned);
