const screen = globalThis.canvas || wx.createCanvas();
const eventMap = () => {
 const listeners = new Map();
 return {addEventListener(name,fn){if(!listeners.has(name))listeners.set(name,new Set());listeners.get(name).add(fn);},
 removeEventListener(name,fn){listeners.get(name)?.delete(fn);},
 emit(name,event={}){for(const fn of listeners.get(name)||[])fn(event);}};
};
const el = () => {
 const classes=new Set();
 return { ...eventMap(), style:{}, classList:{add:(...xs)=>xs.forEach(x=>classes.add(x)),remove:(...xs)=>xs.forEach(x=>classes.delete(x)),contains:k=>classes.has(k),toggle(k,value=!classes.has(k)){if(value)classes.add(k);else classes.delete(k);return value;}},
 appendChild(){},remove(){},blur(){},textContent:'',hidden:false,value:0 };
};
const nodes=new Map();
const events=eventMap();
const metrics = ()=> {
 const w=wx.getWindowInfo?.()||wx.getSystemInfoSync();
 return {width:w.windowWidth||w.screenWidth,height:w.windowHeight||w.screenHeight,dpr:w.pixelRatio||1,safe:w.safeArea,statusBar:w.statusBarHeight,screenTop:w.screenTop,fullHeight:w.screenHeight};
};
export function makeCanvas(width=1,height=1){
 if(!wx.createOffscreenCanvas)throw Error('需要支持 2D OffscreenCanvas 的微信基础库');
 const result=wx.createOffscreenCanvas({type:'2d',width,height});return result;
}
const de = { ...eventMap(), hidden:false, body:el(), activeElement:null, documentElement:el(),
 querySelector(s){if(!nodes.has(s))nodes.set(s,el());return nodes.get(s);},querySelectorAll(){return [];},
 createElement(tag){return tag==='canvas'?makeCanvas():el();},createElementNS(_ns,tag){return this.createElement(tag);}
};
const w = {...events, get devicePixelRatio(){return metrics().dpr;},__pelican:null};
let nativeRAF=screen.requestAnimationFrame?.bind(screen)||globalThis.requestAnimationFrame?.bind(globalThis);
let nativeCancel=screen.cancelAnimationFrame?.bind(screen)||globalThis.cancelAnimationFrame?.bind(globalThis);
export const adapter={screen,metrics,window:w,document:de,addEventListener:events.addEventListener,
 requestAnimationFrame(cb){return nativeRAF?nativeRAF(cb):setTimeout(()=>cb(performance.now()),16);},
 cancelAnimationFrame(x){return nativeCancel?nativeCancel(x):clearTimeout(x);}};
if(!screen.style)screen.style={};
const screenEvents=eventMap();
export const pointerSurface={...screenEvents,style:{},ownerDocument:de,getRootNode:()=>de,
 get clientWidth(){return metrics().width;},get clientHeight(){return metrics().height;},
 getBoundingClientRect(){const m=metrics();return {left:0,top:0,width:m.width,height:m.height};},
 setPointerCapture(){},releasePointerCapture(){} };
// Three's renderer requires these, not a real browser DOM tree.
if(!screen.addEventListener)screen.addEventListener=()=>{};
if(!screen.removeEventListener)screen.removeEventListener=()=>{};
wx.onHide?.(()=>{de.hidden=true;de.emit('visibilitychange');events.emit('blur');});
wx.onShow?.(()=>{de.hidden=false;de.emit('visibilitychange');});
wx.onWindowResize?.(()=>events.emit('resize'));
export function orbitEvent(name,point){screenEvents.emit(name,point);if(name==='pointermove'||name==='pointerup')de.emit(name,point);}
export class GuiStandIn {
 constructor(){this._hidden=true;} add(){return this;} addFolder(){return new GuiStandIn();}
 name(){return this;} onChange(){return this;} listen(){return this;} open(){return this;} close(){return this;}
 show(){this._hidden=false;return this;} hide(){this._hidden=true;return this;}
}
