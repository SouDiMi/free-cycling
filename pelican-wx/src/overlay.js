import * as THREE from 'three';
import {adapter,makeCanvas,orbitEvent} from './platform.js';
import {createHUD} from './hud.js';

export function createOverlay(renderer, bridge){
 const hud=createHUD(), hudCanvas=makeCanvas(1,1);
 let localPreview=false;
 try{localPreview=wx.getSystemInfoSync?.()?.host?.appId==='touristappid';}catch{}
 const ctx=hudCanvas.getContext('2d');
 const texture=new THREE.CanvasTexture(hudCanvas);texture.colorSpace=THREE.SRGBColorSpace;
 const hudScene=new THREE.Scene(),hudCamera=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
 const mat=new THREE.MeshBasicMaterial({map:texture,transparent:true,depthTest:false,depthWrite:false,toneMapped:false});
 hudScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),mat));
 let last=0,lastW=0,lastH=0,force=true,shotQueued=false,shotBusy=false;
 const toast=title=>wx.showToast?.({title,icon:"none"});
 function capture(){
  shotQueued=false;const screen=adapter.screen;
  shotBusy=true;
  const fail=()=>{shotBusy=false;toast('当前环境未能生成截图');};
  const success=({tempFilePath})=>{
   shotBusy=false;if(!tempFilePath){fail();return;}
   if(typeof wx.previewImage==='function'){
    try{wx.previewImage({current:tempFilePath,urls:[tempFilePath],fail:()=>toast('已生成截图，但无法打开预览')});}
    catch{toast('已生成截图，但无法打开预览');}
   }else if(typeof wx.saveImageToPhotosAlbum==='function'){
    try{wx.saveImageToPhotosAlbum({filePath:tempFilePath,success:()=>toast('截图已保存'),fail:()=>toast('截图未保存')});}
    catch{toast('截图未保存');}
   }else toast('当前环境无法预览截图');
  };
  function fallback(){
   try{
    const data=screen.toDataURL?.('image/png');
    const fs=wx.getFileSystemManager?.(),dir=wx.env?.USER_DATA_PATH;
    if(!fs||!dir||!data?.startsWith('data:image/png;base64,')){fail();return;}
    const filePath=dir+'/pelican-snapshot.png';
    fs.writeFile({filePath,data:data.slice(data.indexOf(',')+1),encoding:'base64',success:()=>success({tempFilePath:filePath}),fail});
   }catch{fail();}
  }
  try{if(typeof screen.toTempFilePath==='function')screen.toTempFilePath({fileType:'png',success,fail:fallback});else fallback();}
  catch{fallback();}
 }
 const down=new Map(),release=new Map(),holding=new Set(['steerLeft','steerRight','pedal','brake']);
 const point=(t,id)=>({pointerId:id,pointerType:'touch',clientX:t.clientX??t.x??t.pageX,clientY:t.clientY??t.y??t.pageY,pageX:t.clientX??t.x??t.pageX,pageY:t.clientY??t.y??t.pageY,button:0,buttons:1,ctrlKey:false,metaKey:false,shiftKey:false,preventDefault(){},stopPropagation(){}});
 function touch(type,e){for(const t of e.changedTouches||[]){const id=t.identifier??t.id??0,p=point(t,id),x=p.clientX,y=p.clientY;
 if(type==='down'){const a=hud.hit(x,y);down.set(id,a||null);force=true;if(!a){orbitEvent('pointerdown',p);continue;}
 if(holding.has(a)){bridge.action(a,true);continue;}
 const old=release.get(a);if(old&&Date.now()-old.at<110&&Math.hypot(old.x-x,old.y-y)<9)continue;
 if(a==='shot'){if(!shotBusy)shotQueued=true;continue;}
 if(!hud.press(a))bridge.action(a,true,a==='timeSet'?hud.value(x):undefined);
 }else if(type==='move'){if(down.has(id)&&down.get(id)===null)orbitEvent('pointermove',p);
 else if(down.get(id)==='timeSet')bridge.action('timeSet',true,hud.value(x));
 }else{const a=down.get(id);down.delete(id);if(holding.has(a)&&![...down.values()].includes(a))bridge.action(a,false);
 else if(a)release.set(a,{x,y,at:Date.now()});
 else orbitEvent(type==='cancel'?'pointercancel':'pointerup',p);
 }}}
 wx.onTouchStart(e=>touch('down',e));wx.onTouchMove(e=>touch('move',e));
 wx.onTouchEnd(e=>touch('up',e));wx.onTouchCancel?.(e=>touch('cancel',e));
 wx.onHide?.(()=>{down.clear();for(const k of holding)bridge.action(k,false);});
 return function draw(){
  const {width,height,safe,statusBar,screenTop,fullHeight}=adapter.metrics(), now=Date.now();
  if(force||now-last>95||lastW!==width||lastH!==height){
   if(lastW!==width||lastH!==height){hudCanvas.width=width;hudCanvas.height=height;lastW=width;lastH=height;}
   // The tourist simulator reports a portrait status bar across a landscape
   // canvas. Reclaim it only in that known local preview and avoid the capsule.
   let capsule;try{capsule=wx.getMenuButtonBoundingClientRect?.();}catch{}
   const fauxPortraitInset=localPreview&&width>height&&width===(safe?.right||0)&&!safe?.left&&
     screenTop===0&&fullHeight===height&&safe?.top===statusBar&&statusBar>=36&&statusBar<=50&&capsule?.top>=statusBar;
   const inset={left:Math.max(0,safe?.left||0),top:fauxPortraitInset?0:Math.max(0,safe?.top||0),rideTop:Math.max(0,safe?.top||0),
    right:Math.max(0,width-(safe?.right||width)),bottom:Math.max(0,height-(safe?.bottom||height)),capsule};
   ctx.clearRect(0,0,width,height);hud.draw(ctx,width,height,bridge.state(),inset);texture.needsUpdate=true;last=now;force=false;
  }
  const clear=renderer.autoClear;renderer.autoClear=false;renderer.setRenderTarget(null);renderer.render(hudScene,hudCamera);renderer.autoClear=clear;if(shotQueued)capture();
 };
}
