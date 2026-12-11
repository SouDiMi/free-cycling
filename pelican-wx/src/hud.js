const white='#eef4ff',dim='#b6c2d7',gold='#ffd27a';
const num=(x,d=0)=>Number.isFinite(Number(x))?Number(x):d;
const limit=(x,a,b)=>Math.min(b,Math.max(a,x));
export function createHUD(){
 let hits=[],panel='',slider=null;
 return {
  hit(x,y){for(let i=hits.length-1;i>=0;i--){const b=hits[i];if(x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h)return b.id;}return null;},
  value(x){return slider?24*limit((x-slider.x)/slider.w,0,1):null;},
  press(action){if(action==='settings'){panel=panel==='settings'?'':'settings';return true;}if(action==='help'){panel='help';return true;}if(action==='settingsBack'){panel='settings';return true;}if(action==='close'){panel='';return true;}return false;},
  draw(c,W,H,s={},safe={}){
   hits=[];slider=null;if(!c||W<1||H<1)return;
   c.clearRect(0,0,W,H);c.save();
   let scale=limit(Math.min(W/650,H/360),.55,1.25),w=W/scale,h=H/scale;
   c.scale(scale,scale);
   const widePhone=W>H && H<=520;
   // wx safeArea can span the entire landscape display even when the simulator
   // overlays a notch or a rotated capsule. Keep extra clearance in that case.
   const edge=widePhone?36:0, cap=widePhone?84:0;
   const L=16+Math.max(edge,num(safe.left))/scale,R=w-16-Math.max(edge,num(safe.right))/scale,T=Math.max(14,num(safe.rideTop??safe.top)/scale),B=h-Math.max(16,num(safe.bottom)/scale);
   const textX=16+Math.max(cap,num(safe.left))/scale;
   let toolsR=w-(Math.max(18,num(safe.right))+3)/scale;
   const reg=(id,x,y,w,h)=>{if(id)hits.push({id,x:x*scale,y:y*scale,w:w*scale,h:h*scale});};
   const path=(x,y,w,h,r)=>{r=Math.min(r,w/2,h/2);c.beginPath();c.moveTo(x+r,y);c.lineTo(x+w-r,y);c.quadraticCurveTo(x+w,y,x+w,y+r);c.lineTo(x+w,y+h-r);c.quadraticCurveTo(x+w,y+h,x+w-r,y+h);c.lineTo(x+r,y+h);c.quadraticCurveTo(x,y+h,x,y+h-r);c.lineTo(x,y+r);c.quadraticCurveTo(x,y,x+r,y);c.closePath();};
   const box=(x,y,w,h,r=17,kind='glass')=>{path(x,y,w,h,r);const g=c.createLinearGradient(x,y,x+w*.3,y+h);if(kind==='gold'){g.addColorStop(0,'#ffd27a');g.addColorStop(1,'#ffab5e');}else if(kind==='soft'){g.addColorStop(0,'rgba(140,240,225,.23)');g.addColorStop(1,'rgba(45,164,170,.12)');}else{g.addColorStop(0,'rgba(34,46,71,.77)');g.addColorStop(1,'rgba(12,16,29,.78)');}c.fillStyle=g;c.fill();c.lineWidth=1;c.strokeStyle='rgba(228,240,255,.2)';c.stroke();};
   const txt=(v,x,y,n=14,clr=white,a='left',heavy=false)=>{c.font=(heavy?'700 ':'400 ')+n+'px "Microsoft YaHei", sans-serif';c.textAlign=a;c.textBaseline='middle';c.fillStyle=clr;c.fillText(String(v),x,y);};
   const line=(x,y,x2,y2,stroke,width=2)=>{c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);c.lineCap='round';c.strokeStyle=stroke;c.lineWidth=width;c.stroke();};
   const button=(id,label,x,y,w,h,active=false,round=11)=>{if(active)box(x,y,w,h,round,'gold');else if(round>=20)box(x,y,w,h,round);txt(label,x+w/2,y+h/2,round>=20?22:14,active?'#1a1206':id?white:'#6e788a','center',active);reg(id,x,y,w,h);};
   const icon=(kind,x,y)=>{c.fillStyle=kind==='fish'?'#49d1e2':'#d2ecf6';c.beginPath();c.ellipse(x,y,10,6,-.1,0,Math.PI*2);c.fill();c.beginPath();if(kind==='fish'){c.moveTo(x-7,y);c.lineTo(x-16,y-6);c.lineTo(x-15,y+6);}else{c.moveTo(x+7,y-4);c.lineTo(x+21,y);c.lineTo(x+7,y+4);}c.closePath();c.fillStyle=kind==='fish'?'#49d1e2':'#ffc982';c.fill();c.beginPath();c.arc(x+4,y-2,1.4,0,Math.PI*2);c.fillStyle='#132332';c.fill();};
   const clock=num(s.timeOfDay,17.3), hours=(Math.floor(clock)%24+24)%24, minute=Math.floor((clock-Math.floor(clock))*60+.001), str=String(hours).padStart(2,'0')+':'+String(minute).padStart(2,'0');
   if(s.started===false){const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'rgba(14,23,41,.54)');g.addColorStop(1,'rgba(10,16,31,.94)');c.fillStyle=g;c.fillRect(0,0,w,h);const m=(L+R)/2;icon('bird',m-6,h*.25);txt(s.route?'云潮断谷':'鹈鹕骑单车',m,h*.36,43,gold,'center',true);txt(s.route?'自由之路 · 观景原型':'Pelican on a Bike · 实时 3D',m,h*.46,15,dim,'center');button('start','开始骑行',m-75,h*.55,150,46,true);button('mute',s.muted?'声音：关':'声音：开',m-62,h*.71,124,36);txt(s.route?'穿过窄峡，骑向云海。':'沿着海岸骑行，切换镜头，收集小鱼。',m,h*.85,13,dim,'center');c.restore();return;}
   const small=(R-L)<850;
   const outline=(v,x,y,n,opacity,a='left')=>{
    c.save();c.globalAlpha=opacity;c.shadowColor='#071321';c.shadowBlur=5;
    txt(v,x,y,n,white,a,true);c.restore();
   };
   // The three groups share one centreline; compact horizontally, never wrap.
   let headTop=Math.max(6/scale,num(safe.top)/scale);
   const capsule=safe.capsule;
   const capsuleAtRight=capsule?.left>W/2&&capsule?.right<=W+2&&capsule?.bottom<=H&&capsule?.bottom>capsule?.top;
   if(capsuleAtRight&&(headTop+36)*scale>capsule.top-2&&headTop*scale<capsule.bottom+4){
    const beside=(capsule.left-6)/scale;
    if(beside>=textX+368)toolsR=Math.min(toolsR,beside);
    else headTop=(capsule.bottom+5)/scale;
   }
   const cy=headTop+17;
   outline(Math.round(num(s.speed))+' km/h',textX,headTop+8,17,.83);
   outline((num(s.distance)/1000).toFixed(2)+' km',textX,headTop+25,12,.75);

   const pitch=(R-L)<660?37:40,toolsHit=pitch-1;
   const settingsX=toolsR-18,cameraX=settingsX-pitch,shotX=settingsX-3*pitch;
   const toolbar=[['shot','▣',shotX],['share','↗',shotX+pitch],['cameraNext','',cameraX],['settings','⚙',settingsX]];
   const leftBound=textX+85,rightBound=shotX-toolsHit/2-7;
   const cw=limit(2*Math.min(w/2-leftBound,rightBound-w/2),112,210);
   const cx=limit((w-cw)/2,leftBound,Math.max(leftBound,rightBound-cw)),mx=cx+cw/2;
   const surface=(x,y,w,h,r)=>{
    path(x,y,w,h,r);c.fillStyle='rgba(17,27,43,.39)';c.fill();
   };
   surface(cx,headTop,cw,34,11);
   c.save();c.globalAlpha=.82;c.translate(mx-37,headTop+9);c.scale(.53,.53);icon('fish',0,0);c.restore();
   txt(num(s.fish),mx-27,headTop+9,12,'rgba(255,220,155,.92)','left',true);
   txt('成就 '+(Array.isArray(s.achievements)?s.achievements.length:num(s.achievements))+'/14',mx+47,headTop+9,11,'rgba(238,244,255,.88)','right',true);
   const x0=cx+10,x1=cx+cw-61,ty=headTop+24;
   const knob=x0+limit(clock/24,0,1)*(x1-x0);
   line(x0,ty,x1,ty,'rgba(255,255,255,.37)',2);
   line(x0,ty,knob,ty,'rgba(255,210,122,.9)',2);
   c.beginPath();c.arc(knob,ty,3.5,0,Math.PI*2);c.fillStyle=gold;c.fill();
   slider={x:x0*scale,w:(x1-x0)*scale};reg('timeSet',x0-4,ty-7,x1-x0+8,19);
   txt(str,cx+cw-28,ty,10,white,'right',true);
   txt(s.timeFlow===false?'▶':'Ⅱ',cx+cw-15,ty,10,s.timeFlow?gold:white,'center',true);
   reg('timeFlow',cx+cw-25,ty-8,24,19);

   toolbar.forEach(([id,label,x])=>{
    surface(x-15,cy-15,30,30,15);
    if(label)txt(label,x,cy,16,'rgba(238,244,255,.92)','center',true);
    reg(id,x-toolsHit/2,cy-19,toolsHit,38);
   });
   c.beginPath();c.arc(cameraX,cy,6,-1.2,3.85);
   c.strokeStyle='rgba(238,244,255,.9)';c.lineWidth=1.65;c.lineCap='round';c.stroke();
   line(cameraX-5,cy-3,cameraX-8,cy-3,c.strokeStyle,1.65);
   line(cameraX-5,cy-3,cameraX-5,cy-7,c.strokeStyle,1.65);

   // Keep action buttons fixed and move the four driving targets together.
   const controlTop=small?T+56:T,controlDash=small?111:146;
   const rt=Math.max(controlTop+45,B-(small?187:214)),sz=small?55:72,ss=small?41:60,gap=8;
   const rty=rt+sz+ss+gap>B-91?B-91-sz-ss-gap:rt;
   const first=Math.max(controlTop+41,rty),second=Math.max(controlTop+44,Math.min(B-controlDash-6-sz,first+ss+gap));
   const ride=(id,label,x,y,d)=>{
    const cx=x+d/2,cy=y+d/2,active=s.held===id;
    c.beginPath();c.arc(cx,cy,d/2-1,0,2*Math.PI);
    c.fillStyle=active?'rgba(223,157,70,.68)':'rgba(14,24,41,.39)';c.fill();
    c.lineWidth=1;c.strokeStyle='rgba(238,244,255,.28)';c.stroke();
    const directions={steerLeft:Math.PI,steerRight:0,pedal:-Math.PI/2,brake:Math.PI/2};
    if(id in directions){
     c.save();c.translate(cx,cy);c.rotate(directions[id]);
     c.beginPath();c.moveTo(7,0);c.lineTo(-5,-7);c.lineTo(-5,7);c.closePath();
     c.fillStyle='rgba(238,244,255,.96)';c.fill();c.restore();
    }else txt(label,cx,cy,d>=50?22:19,'rgba(238,244,255,.96)','center',true);
    reg(id,x,y,d,d);
   };
   const safeThumb=Math.min(B-sz-10,Math.max(first+ss+gap,second)+25);
   ride('steerLeft','',L,safeThumb,sz);ride('steerRight','',L+sz+gap,safeThumb,sz);
   [['bell','♬'],['trick','◇'],['jump','⤒']].forEach(([id,label],i)=>ride(id,label,R-(3-i)*ss-(2-i)*gap,first,ss));
   ride('brake','',R-2*sz-gap,safeThumb,sz);ride('pedal','',R-sz,safeThumb,sz);
   if(panel){hits=[];slider=null;c.fillStyle='rgba(7,12,22,.58)';c.fillRect(0,0,w,h);const pw=Math.min(460,R-L),ph=206,px=(w-pw)/2,py=(h-ph)/2;box(px,py,pw,ph);txt(panel==='help'?'操作说明':'参数面板',px+22,py+29,20,white,'left',true);if(panel==='help'){['◀ / ▶ 左右变道　▲ 踩踏　▼ 刹车','♬ 车铃　◇ 特技　⤒ 跳跃','右上圆按钮切换镜头；中上方可调时间'].forEach((v,i)=>txt(v,px+22,py+61+i*28,14,dim));}else{button('gearDown','− 档位',px+20,py+66,83,36);button('gearUp','＋ 档位',px+110,py+66,83,36);button('mute',s.muted?'音乐关':'音乐开',px+200,py+66,83,36);txt('踏频 '+Math.round(num(s.cadence))+' rpm',px+123,py+127,13,dim);button('pause',s.paused?'继续':'暂停',px+20,py+110,83,34);button('help','操作帮助',px+290,py+66,100,36);}
   button(panel==='help'?'settingsBack':'close',panel==='help'?'返回设置':'返回骑行',px+pw-106,py+162,90,32,true);}
   c.restore();
  }
 };
}