const CAMS=['环绕','追随','侧拍','运镜','第一视角'];
const IDS=['orbit','chase','side','cine','pov'];
const white='#eef4ff',dim='#b6c2d7',gold='#ffd27a';
const num=(x,d=0)=>Number.isFinite(Number(x))?Number(x):d;
const limit=(x,a,b)=>Math.min(b,Math.max(a,x));
export function createHUD(){
 let hits=[],panel='',slider=null;
 return {
  hit(x,y){for(let i=hits.length-1;i>=0;i--){const b=hits[i];if(x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h)return b.id;}return null;},
  value(x){return slider?24*limit((x-slider.x)/slider.w,0,1):null;},
  press(action){if(action==='settings'||action==='help'){panel=panel===action?'':action;return true;}if(action==='close'){panel='';return true;}return false;},
  draw(c,W,H,s={},safe={}){
   hits=[];slider=null;if(!c||W<1||H<1)return;
   c.clearRect(0,0,W,H);c.save();
   let scale=limit(Math.min(W/650,H/360),.55,1.25),w=W/scale,h=H/scale;
   c.scale(scale,scale);
   const widePhone=W>H && H<=520;
   // wx safeArea can span the entire landscape display even when the simulator
   // overlays a notch or a rotated capsule. Keep extra clearance in that case.
   const edge=widePhone?36:0, cap=widePhone?84:0;
   const L=16+Math.max(edge,num(safe.left))/scale,R=w-16-Math.max(edge,num(safe.right))/scale,T=Math.max(14,num(safe.top)/scale),B=h-Math.max(16,num(safe.bottom)/scale);
   const brandX=16+Math.max(cap,num(safe.left))/scale, toolsR=w-16-Math.max(cap,num(safe.right))/scale;
   const reg=(id,x,y,w,h)=>{if(id)hits.push({id,x:x*scale,y:y*scale,w:w*scale,h:h*scale});};
   const path=(x,y,w,h,r)=>{r=Math.min(r,w/2,h/2);c.beginPath();c.moveTo(x+r,y);c.lineTo(x+w-r,y);c.quadraticCurveTo(x+w,y,x+w,y+r);c.lineTo(x+w,y+h-r);c.quadraticCurveTo(x+w,y+h,x+w-r,y+h);c.lineTo(x+r,y+h);c.quadraticCurveTo(x,y+h,x,y+h-r);c.lineTo(x,y+r);c.quadraticCurveTo(x,y,x+r,y);c.closePath();};
   const box=(x,y,w,h,r=17,kind='glass')=>{path(x,y,w,h,r);const g=c.createLinearGradient(x,y,x+w*.3,y+h);if(kind==='gold'){g.addColorStop(0,'#ffd27a');g.addColorStop(1,'#ffab5e');}else if(kind==='soft'){g.addColorStop(0,'rgba(140,240,225,.23)');g.addColorStop(1,'rgba(45,164,170,.12)');}else{g.addColorStop(0,'rgba(34,46,71,.77)');g.addColorStop(1,'rgba(12,16,29,.78)');}c.fillStyle=g;c.fill();c.lineWidth=1;c.strokeStyle='rgba(228,240,255,.2)';c.stroke();};
   const txt=(v,x,y,n=14,clr=white,a='left',heavy=false)=>{c.font=(heavy?'700 ':'400 ')+n+'px "Microsoft YaHei", sans-serif';c.textAlign=a;c.textBaseline='middle';c.fillStyle=clr;c.fillText(String(v),x,y);};
   const line=(x,y,x2,y2,stroke,width=2)=>{c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);c.lineCap='round';c.strokeStyle=stroke;c.lineWidth=width;c.stroke();};
   const button=(id,label,x,y,w,h,active=false,round=11)=>{if(active)box(x,y,w,h,round,'gold');else if(round>=20)box(x,y,w,h,round);txt(label,x+w/2,y+h/2,round>=20?22:14,active?'#1a1206':id?white:'#6e788a','center',active);reg(id,x,y,w,h);};
   const icon=(kind,x,y)=>{c.fillStyle=kind==='fish'?'#49d1e2':'#d2ecf6';c.beginPath();c.ellipse(x,y,10,6,-.1,0,Math.PI*2);c.fill();c.beginPath();if(kind==='fish'){c.moveTo(x-7,y);c.lineTo(x-16,y-6);c.lineTo(x-15,y+6);}else{c.moveTo(x+7,y-4);c.lineTo(x+21,y);c.lineTo(x+7,y+4);}c.closePath();c.fillStyle=kind==='fish'?'#49d1e2':'#ffc982';c.fill();c.beginPath();c.arc(x+4,y-2,1.4,0,Math.PI*2);c.fillStyle='#132332';c.fill();};
   const clock=num(s.timeOfDay,17.3), hours=(Math.floor(clock)%24+24)%24, minute=Math.floor((clock-Math.floor(clock))*60+.001), str=String(hours).padStart(2,'0')+':'+String(minute).padStart(2,'0');
   if(s.started===false){const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'rgba(14,23,41,.54)');g.addColorStop(1,'rgba(10,16,31,.94)');c.fillStyle=g;c.fillRect(0,0,w,h);const m=(L+R)/2;icon('bird',m-6,h*.25);txt('鹈鹕骑单车',m,h*.36,43,gold,'center',true);txt('Pelican on a Bike · 实时 3D',m,h*.46,15,dim,'center');button('start','开始骑行',m-75,h*.55,150,46,true);button('mute',s.muted?'声音：关':'声音：开',m-62,h*.71,124,36);txt('沿着海岸骑行，切换镜头，收集小鱼。',m,h*.85,13,dim,'center');c.restore();return;}
   const camera=typeof s.camera==='string'?Math.max(0,IDS.indexOf(s.camera)):limit(Math.floor(num(s.camera,3)),0,4);
   const small=(R-L)<850, brand=small?153:224;
   box(brandX,T,brand,48);icon('bird',brandX+22,T+23);txt('鹈鹕骑单车',brandX+47,T+(small?24:18),15,white,'left',true);if(!small)txt('Pelican on a Bike · 实时 3D',brandX+47,T+34,11,dim);
   const tools=[['shot','▣',s.canShot],['mute','♫',true],['share','↗',s.canShare],[null,'⛶',false],['settings','⚙',true],['help','？',true]];
   const toolW=small?35:40,tx=toolsR-toolW*tools.length-12;box(tx,T,toolsR-tx,48);
   tools.forEach(([id,label,on],i)=>{const x=tx+6+toolW*i;button(on?id:null,label,x,T+5,toolW,38);if(id==='mute'&&s.muted)line(x+8,T+34,x+toolW-8,T+13,'#ff5a6e',2);});
   const cameraW=Math.min(small?278:290,R-L),cx=(L+R-cameraW)/2,cy=small?T+58:T+4;
   box(cx,cy,cameraW,28,14);
   const cell=(cameraW-8)/5;
   CAMS.forEach((v,i)=>{const x=cx+4+i*cell,on=i===camera;
    if(on)box(x+2,cy+3,cell-4,22,11,'gold');
    txt(v,x+cell/2,cy+14,11,on?'#1a1206':white,'center',on);
    reg('camera'+i,x,cy-5,cell,38);
   });
   const dh=small?73:86,dw=small?146:171;
   box(L,B-dh,dw,dh,13);
   const gx=L+(small?37:43),gy=B-dh/2,r=small?25:30;
   const arc=(end,color)=>{c.beginPath();c.arc(gx,gy,r,Math.PI*.75,end);c.strokeStyle=color;c.lineWidth=4;c.lineCap='round';c.stroke();};
   const speed=num(s.speed);arc(2.25*Math.PI,'rgba(255,255,255,.16)');
   if(speed>0)arc((.75+1.5*limit(speed/65,0,1))*Math.PI,'#77e5dd');
   txt(Math.round(speed),gx,gy-3,small?23:27,white,'center',true);
   txt('km/h',gx,gy+14,9,dim,'center');
   [['挡位',num(s.gear,3)+'/5'],['里程',(num(s.distance)/1000).toFixed(2)+' km']].forEach(([k,v],i)=>{
    const y=gy-10+i*20;txt(k,L+(small?73:85),y,10,dim);txt(v,L+dw-9,y,11,white,'right',true);
   });
   const sw=small?127:149,sy=B-(small?61:68),sx=R-sw;
   box(sx,sy,sw,B-sy,13);
   c.save();c.translate(sx+18,sy+17);c.scale(.57,.57);icon('fish',0,0);c.restore();
   txt(num(s.fish),sx+29,sy+17,13,gold,'left',true);
   txt('成就 '+(Array.isArray(s.achievements)?s.achievements.length:num(s.achievements))+'/14',R-10,sy+17,11,dim,'right');
   const x0=sx+11,x1=R-65,ty=B-18;
   line(x0,ty,x1,ty,'rgba(255,255,255,.24)',2);const knob=x0+limit(clock/24,0,1)*(x1-x0);
   line(x0,ty,knob,ty,gold,2);c.beginPath();c.arc(knob,ty,3.5,0,2*Math.PI);c.fillStyle=gold;c.fill();
   slider={x:x0*scale,w:(x1-x0)*scale};reg('timeSet',x0-4,ty-12,x1-x0+8,24);
   txt(str,R-31,ty,10,white,'right',true);
   if(s.timeFlow)box(R-25,ty-8,16,16,6,'soft');
   txt(s.timeFlow===false?'▶':'Ⅱ',R-17,ty,10,s.timeFlow?gold:white,'center',true);
   reg('timeFlow',R-29,ty-14,28,28);
   // Anchor ride controls to the same grid as before; only the HUD cards shrink.
   const controlTop=small?T+56:T,controlDash=small?111:146;
   const rt=Math.max(controlTop+45,B-(small?187:214)),sz=small?55:72,ss=small?41:60,gap=8;
   const rty=rt+sz+ss+gap>B-91?B-91-sz-ss-gap:rt;
   const first=Math.max(controlTop+41,rty),second=Math.max(controlTop+44,Math.min(B-controlDash-6-sz,first+ss+gap));
   button('steerLeft','◀',L,second,sz,sz,s.held==='steerLeft',sz/2);button('steerRight','▶',L+sz+gap,second,sz,sz,s.held==='steerRight',sz/2);
   [['bell','♬'],['trick','◇'],['jump','⤒']].forEach(([id,label],i)=>button(id,label,R-(3-i)*ss-(2-i)*gap,first,ss,ss,false,ss/2));
   const lower=Math.max(first+ss+gap,second);button('brake','▼',R-2*sz-gap,lower,sz,sz,s.held==='brake',sz/2);button('pedal','▲',R-sz,lower,sz,sz,s.held==='pedal',sz/2);
   if(panel){hits=[];slider=null;c.fillStyle='rgba(7,12,22,.58)';c.fillRect(0,0,w,h);const pw=Math.min(460,R-L),ph=206,px=(w-pw)/2,py=(h-ph)/2;box(px,py,pw,ph);txt(panel==='help'?'操作说明':'参数面板',px+22,py+29,20,white,'left',true);if(panel==='help'){['◀ / ▶ 左右变道　▲ 踩踏　▼ 刹车','♬ 车铃　◇ 特技　⤒ 跳跃','镜头：点击上方标签切换；右下可调时刻'].forEach((v,i)=>txt(v,px+22,py+61+i*28,14,dim));}else{button('gearDown','− 档位',px+20,py+66,83,36);button('gearUp','＋ 档位',px+110,py+66,83,36);button('mute',s.muted?'音乐关':'音乐开',px+200,py+66,83,36);txt('踏频 '+Math.round(num(s.cadence))+' rpm',px+123,py+127,13,dim);button('pause',s.paused?'继续':'暂停',px+20,py+110,83,34);txt('截图、系统全屏与外部链接不作为本地预览功能。',px+22,py+153,12,dim);}
   button('close','知道了',px+pw-98,py+162,82,32,true);}
   c.restore();
  }
 };
}