import { _decorator, Component, Node, Vec3, Quat, Camera, Color, Layers, MeshRenderer, Material, primitives, utils, Mesh, Canvas, UITransform, Label, Graphics, input, Input, KeyCode, EventKeyboard, EventTouch, sys, view, ResolutionPolicy, game, Game, director } from 'cc';
import {createPressGate} from './pressGate';
import {createRideState,stepRide} from './core/riding';
import {sampleRoute,ROUTE_LENGTH} from './core/route';
const {ccclass}=_decorator;
const V=(x:number,y:number,z:number)=>new Vec3(x,y,z);
const DEG=180/Math.PI;
@ccclass('RideWorld')
export class RideWorld extends Component {
 private s=createRideState(); private cruise=true; private cam!:Node; private bike!:Node; private ring!:Node;
 private wheels:Node[]=[]; private legs:Node[][]=[]; private keys=new Set<KeyCode>(); private held=new Set<string>();
 private shapes=new Map<string,Mesh>(); private mats=new Map<string,Material>(); private acc=0; private mode=0;
 private paused=false; private finished=false; private info!:Label; private toggle!:Label; private title!:Label;
 private board!:Node; private hudAge=0;
 private nodeAt(parent:Node,name:string,p=V(0,0,0)){const n=new Node(name);parent.addChild(n);n.setPosition(p);return n;}
 private solid(parent:Node,type:string,color:string,p:Vec3,scale:Vec3,name=type){
 const n=this.nodeAt(parent,name,p);n.setScale(scale);const mr=n.addComponent(MeshRenderer);
 if(!this.shapes.has(type)){const geom=type==='sphere'?primitives.sphere(.5,{segments:12}):type==='rim'?primitives.torus(.33,.035,{radialSegments:6,tubularSegments:24}):primitives.box();this.shapes.set(type,utils.createMesh(geom));}
 if(!this.mats.has(color)){let m=new Material();m.initialize({effectName:'builtin-unlit'});let c=new Color();Color.fromHEX(c,color);m.setProperty('mainColor',c);this.mats.set(color,m);}
 mr.mesh=this.shapes.get(type)!;mr.setMaterial(this.mats.get(color)!,0);return n;}
 private placeRod(n:Node,a:Vec3,b:Vec3,w:number){let d=V(b.x-a.x,b.y-a.y,b.z-a.z),l=d.length();n.setPosition((a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2);n.setScale(w,l,w);let q=new Quat();Quat.rotationTo(q,Vec3.UP,d.normalize());n.setRotation(q);}
 private rod(p:Node,a:Vec3,b:Vec3,w:number,c:string){const n=this.solid(p,'box',c,a,V(1,1,1));this.placeRod(n,a,b,w);return n;}
 start(){(director.getSystem('profiler') as unknown as {hideStats():void}|undefined)?.hideStats();try{this.cruise=sys.localStorage.getItem('windring.cruise')!=='off';}catch{} this.land();this.rider();
 this.cam=this.nodeAt(this.node,'Riding camera');let cam=this.cam.addComponent(Camera);cam.clearColor=new Color(179,211,213,255);cam.fov=52;cam.near=.08;cam.far=280;cam.visibility=Layers.Enum.DEFAULT;
 this.ui();input.on(Input.EventType.KEY_DOWN,this.down,this);input.on(Input.EventType.KEY_UP,this.up,this);game.on(Game.EVENT_HIDE,this.hidden,this);this.pose();this.labels();}
 private land(){const p=this.node;let a=sampleRoute(0);this.solid(p,'box','#91A981',V(0,-3.1,190),V(480,1,640));this.solid(p,'box','#A2B77D',V(0,-.54,-24),V(70,.8,50));this.solid(p,'box','#DED0AF',V(0,-.1,-24),V(6.4,.2,50));for(let j=0;j<12;j++){let z=j*42-25;for(let side of [-1,1])this.solid(p,'sphere',j%2?'#8CA79B':'#92AEA1',V(side*(61+j%3*8),-6,z),V(40+j%4*7,26+j%3*8,55));}
 for(let i=0;i<ROUTE_LENGTH;i+=10){const b=sampleRoute(i+10),mid=sampleRoute(i+5);const n=this.nodeAt(p,'Valley strip',V((a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2));n.setRotationFromEuler(-Math.asin(mid.slope)*DEG,mid.yaw*DEG,0);
 this.solid(n,'box',mid.segment===1?'#82957C':'#A2B77D',V(0,-.54,0),V(70,.8,11.8));
 this.solid(n,'box','#DED0AF',V(0,-.1,0),V(6.4,.2,10.42));if(i%20===0){let side=i%40?1:-1;
 if(mid.segment!==1){let tree=this.nodeAt(n,'Wind-shaped tree',V(side*(6+i%7),0,(i%9)-4));this.solid(tree,'box','#635A46',V(0,1,0),V(.24,2,.22));this.solid(tree,'sphere','#577C65',V(.45,2.4,0),V(2.8,2.6,2));} }
 if(mid.segment===1){const m=this.solid(n,'box',i%20?'#788784':'#687978',V(6,2,0),V(4,5+i%3,11.8));m.setRotationFromEuler(0,0,8);}
 a=b;}
 let e=sampleRoute(400);this.ring=this.nodeAt(p,'Broken windring',V(e.x-5,e.y+7,e.z+27));for(let j=2;j<16;j++){let a=j*Math.PI/8,b=(j+1)*Math.PI/8;this.rod(this.ring,V(9*Math.cos(a),9*Math.sin(a),0),V(9*Math.cos(b),9*Math.sin(b),0),1.12,'#637F81');}
 let f=sampleRoute(400);this.solid(p,'box','#A9A187',V(f.x,f.y-.18,f.z+4),V(11,.34,12));}
 private rider(){let b=this.bike=this.nodeAt(this.node,'Traveler and bicycle');let A=V(0,.36,-.53),B=V(0,.36,.53),C=V(0,.4,0),S=V(0,.86,-.2),H=V(0,.83,.39);
 for(let [a,d] of [[A,C],[A,S],[C,S],[S,H],[H,C],[H,B]])this.rod(b,a,d,.045,'#356C72');
 for(let z of [-.53,.53]){let w=this.nodeAt(b,'Rolling wheel',V(0,.36,z));this.wheels.push(w);this.solid(w,'rim','#29383E',V(0,0,0),V(1,1,1)).setRotationFromEuler(0,0,90);
 for(let j=0;j<4;j++){let t=j*Math.PI/4;this.rod(w,V(0,.32*Math.cos(t),.32*Math.sin(t)),V(0,-.32*Math.cos(t),-.32*Math.sin(t)),.018,'#778985');}}
 this.solid(b,'box','#433E3B',V(0,.9,-.2),V(.22,.06,.28));this.rod(b,V(-.25,.93,.39),V(.25,.93,.39),.045,'#425254');
 this.solid(b,'sphere','#CB663E',V(0,1.21,-.09),V(.40,.57,.29)).setRotationFromEuler(21,0,0);
 this.solid(b,'sphere','#DBA783',V(0,1.58,.055),V(.23,.28,.24));this.solid(b,'sphere','#EAA04F',V(0,1.69,.05),V(.28,.15,.3));
 this.solid(b,'box','#526865',V(0,1.26,-.24),V(.3,.35,.14)).setRotationFromEuler(18,0,0);
 for(let side of [-1,1]){let x=side*.15;this.rod(b,V(x,1.39,-.03),V(side*.22,1.13,.10),.083,'#CE714D');this.rod(b,V(side*.22,1.13,.10),V(side*.23,.94,.39),.06,'#DBA783');
 this.legs.push(['#35464E','#6F847B','#3B4341','#788988'].map(c=>this.solid(b,'box',c,V(0,0,0),V(1,1,1))));}}
 private down(e:EventKeyboard){if(this.keys.has(e.keyCode))return;this.keys.add(e.keyCode);switch(e.keyCode){case KeyCode.KEY_C:this.mode=(this.mode+1)%3;break;case KeyCode.KEY_R:this.reset();break;case KeyCode.KEY_P:this.pause();break;case KeyCode.KEY_V:this.flip();break;}this.labels();}
 private up(e:EventKeyboard){this.keys.delete(e.keyCode);}
 private hidden(){this.keys.clear();this.held.clear();this.acc=0;this.paused=true;this.labels();}
 private pause(){this.paused=!this.paused;this.acc=0;this.held.clear();}
 private reset(){this.s=createRideState();this.finished=false;this.paused=false;this.acc=0;this.held.clear();}
 private flip(){this.cruise=!this.cruise;try{sys.localStorage.setItem('windring.cruise',this.cruise?'on':'off');}catch{}}
 private pose(){let s=this.s,t=sampleRoute(s.distance);const end=sampleRoute(ROUTE_LENGTH);this.ring.active=t.reveal>0;this.ring.setPosition(end.x-5,end.y+7-19*(1-t.reveal),end.z+27);let si=Math.sin(t.yaw),co=Math.cos(t.yaw);let p=V(t.x+co*s.lateral,t.y+.02,t.z-si*s.lateral);this.bike.setPosition(p);this.bike.setRotationFromEuler(-Math.asin(t.slope)*DEG,t.yaw*DEG,-s.steer*5);
 this.wheels.forEach(n=>n.setRotationFromEuler(s.wheelAngle*DEG,0,0));this.legs.forEach(([th,sh,foot,crank],i)=>{let a=s.crankAngle+i*Math.PI,x=(i?1:-1)*.125;let hip=V(x,.96,-.17),ank=V(x,.41+.15*Math.cos(a),.15*Math.sin(a));let dy=ank.y-hip.y,dz=ank.z-hip.z,l=Math.hypot(dy,dz),h=Math.sqrt(Math.max(0,.395*.395-l*l/4));let knee=V(x,(hip.y+ank.y)/2+dz*h/l,(hip.z+ank.z)/2-dy*h/l);this.placeRod(th,hip,knee,.095);this.placeRod(sh,knee,ank,.068);foot.setPosition(x,ank.y,ank.z+.035);foot.setScale(.09,.055,.18);this.placeRod(crank,V(x,.41,0),ank,.035);});
 let off=[V(0,2.45,-4.2),V(3.6,1.6,-1.35),V(-5.4,3.1,4.5)][this.mode];this.cam.setPosition(p.x+co*off.x+si*off.z,p.y+off.y,p.z-si*off.x+co*off.z);if(this.finished&&this.mode===0){this.cam.lookAt(V(this.ring.position.x,this.ring.position.y-1,this.ring.position.z));}else this.cam.lookAt(V(p.x+si*(this.mode===0?2:.35),p.y+.95,p.z+co*(this.mode===0?2:.35)));}
 update(dt:number){if(!this.cam)return;if(!this.paused&&!this.finished){this.acc+=Math.min(dt,.15);let k=this.keys,h=this.held;while(this.acc>=1/60){this.acc-=1/60;this.s=stepRide(this.s,{pedal:h.has('pedal')||k.has(KeyCode.KEY_W)||k.has(KeyCode.ARROW_UP)||k.has(KeyCode.SPACE),brake:h.has('brake')||k.has(KeyCode.KEY_S)||k.has(KeyCode.ARROW_DOWN),steer:Number(h.has('right')||k.has(KeyCode.KEY_D)||k.has(KeyCode.ARROW_RIGHT))-Number(h.has('left')||k.has(KeyCode.KEY_A)||k.has(KeyCode.ARROW_LEFT)),cruiseEnabled:this.cruise},sampleRoute(this.s.distance).slope,1/60);
 if(this.s.distance>=ROUTE_LENGTH){this.s={...this.s,distance:ROUTE_LENGTH,speed:0,pedaling:false,started:false};this.finished=true;this.acc=0;break;}}}this.pose();this.hudAge+=dt;if(this.hudAge>.12){this.labels();this.hudAge=0;}}
 private ui(){view.setDesignResolutionSize(960,540,ResolutionPolicy.SHOW_ALL);const canvas=this.board=this.nodeAt(this.node,'Landscape HUD');canvas.layer=Layers.Enum.UI_2D;canvas.addComponent(UITransform).setContentSize(960,540);let cc=canvas.addComponent(Canvas);
 const cn=this.nodeAt(canvas,'HUD camera',V(0,0,1000));let camera=cn.addComponent(Camera);camera.projection=Camera.ProjectionType.ORTHO;camera.orthoHeight=270;camera.visibility=Layers.Enum.UI_2D;camera.clearFlags=Camera.ClearFlag.DEPTH_ONLY;camera.priority=10;camera.far=2000;cc.cameraComponent=camera;
 const panel=(x:number,y:number,w:number,h:number,name:string,action?:()=>void,hold?:string)=>{let n=this.nodeAt(canvas,name,V(x,y,0));n.layer=Layers.Enum.UI_2D;n.addComponent(UITransform).setContentSize(w,h);let g=n.addComponent(Graphics);g.fillColor=new Color(31,52,53,218);g.roundRect(-w/2,-h/2,w,h,8);g.fill();
 let l=this.nodeAt(n,'Text');l.layer=Layers.Enum.UI_2D;l.addComponent(UITransform).setContentSize(w,h);let label=l.addComponent(Label);label.fontSize=18;label.lineHeight=24;label.string=name;label.color=new Color(249,244,221,255);
 if(hold){n.on(Node.EventType.TOUCH_START,()=>this.held.add(hold));n.on(Node.EventType.TOUCH_END,()=>this.held.delete(hold));n.on(Node.EventType.TOUCH_CANCEL,()=>this.held.delete(hold));}else if(action){
 // The WeChat preview bridge can follow a real touch with a synthetic mouse-tap pair.
 // Use the first down edge; discard only an immediate, near-identical echo after release.
 const gate=createPressGate();
 n.on(Node.EventType.TOUCH_START,(ev:EventTouch)=>{const pos=ev.getUILocation();
 if(gate.begin(Date.now(),pos.x,pos.y)){action();this.labels();}});
 const release=(ev:EventTouch)=>{const pos=ev.getUILocation();gate.release(Date.now(),pos.x,pos.y);};
 n.on(Node.EventType.TOUCH_END,release);n.on(Node.EventType.TOUCH_CANCEL,release);
 }return label;};
 this.title=panel(-300,238,328,44,'风鸣谷');this.toggle=panel(140,238,160,44,'默认巡航',()=>this.flip());panel(278,238,102,44,'切镜 C',()=>this.mode=(this.mode+1)%3);panel(401,238,110,44,'重来 R',()=>this.reset());
 this.info=panel(0,-164,510,38,'');panel(-405,-226,106,62,'左 A',undefined,'left');panel(-285,-226,106,62,'右 D',undefined,'right');panel(0,-226,128,56,'暂停 P',()=>this.pause());panel(280,-226,112,62,'制动 S',undefined,'brake');panel(410,-226,112,62,'踩踏 W',undefined,'pedal');}
 private labels(){if(!this.toggle)return;const t=sampleRoute(this.s.distance);this.toggle.string='默认巡航：'+(this.cruise?'开':'关');this.title.string=['01   草甸起步','02   岩壁穿行','03   风环观景'][t.segment]+'    '+Math.floor(this.s.distance)+' / '+ROUTE_LENGTH+' m';this.info.string=this.finished?'已抵达观景台 · 可切镜观景，按 R 重来':this.paused?'已暂停 · 点暂停或按 P 继续':(!this.s.started?'按 W 或点住「踩踏」出发':this.s.pedaling?'踩踏':'惯性滑行')+'    '+(this.s.speed*3.6).toFixed(1)+' km/h';}
 onDestroy(){input.off(Input.EventType.KEY_DOWN,this.down,this);input.off(Input.EventType.KEY_UP,this.up,this);game.off(Game.EVENT_HIDE,this.hidden,this);this.mats.forEach(m=>m.destroy());this.shapes.forEach(m=>m.destroy());}
}