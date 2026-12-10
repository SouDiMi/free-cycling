// Original Windring Valley centreline. Distances are metres along the rail.
export const ROUTE_LENGTH = 400;
const clamp = (v:number, a:number, b:number) => Math.max(a, Math.min(b, v));
function ease(t:number) { t = clamp(t,0,1); return t*t*t*(10+t*(-15+6*t)); }
function rise(d:number,a:number,b:number,h:number) {
    return h*ease((d-a)/(b-a));
}
function grade(d:number,a:number,b:number,h:number) {
    const t = clamp((d-a)/(b-a),0,1);
    return h*30*t*t*(1-t)*(1-t)/(b-a);
}
function terrain(d:number) {
    return rise(d,0,135,4)+rise(d,135,275,10)-rise(d,275,390,7);
}
function slopeAt(d:number) {
    return grade(d,0,135,4)+grade(d,135,275,10)-grade(d,275,390,7);
}
function heading(d:number) {
    return rise(d,55,145,.47)-rise(d,145,245,.92)+rise(d,245,335,.45);
}
// Midpoint integration of the unit tangent; integer metre cache + a residual step.
function step(start:number, ds:number) {
    const m=start+ds/2, yaw=heading(m), slope=slopeAt(m);
    const horizontal=ds*Math.sqrt(1-slope*slope);
    return {x:horizontal*Math.sin(yaw),z:horizontal*Math.cos(yaw)};
}
const xs=[0], zs=[0];
for(let i=0;i<ROUTE_LENGTH;i++) {
    const v=step(i,1); xs.push(xs[i]+v.x); zs.push(zs[i]+v.z);
}
export function sampleRoute(distance:number) {
    const d=clamp(Number.isNaN(distance)?0:distance,0,ROUTE_LENGTH);
    const i=Math.floor(d), v=step(i,d-i);
    return {x:xs[i]+v.x,y:terrain(d),z:zs[i]+v.z,yaw:heading(d),
        slope:slopeAt(d),segment:d<135?0:d<255?1:2,reveal:ease((d-275)/75)};
}
