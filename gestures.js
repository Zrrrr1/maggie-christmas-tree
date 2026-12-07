export const clamp=(value,min=-1,max=1)=>Math.max(min,Math.min(max,value));
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,(a.z||0)-(b.z||0));
const required=[0,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20];
const valid=points=>Array.isArray(points)&&points.length===21&&required.every(i=>points[i]&&Number.isFinite(points[i].x)&&Number.isFinite(points[i].y)&&(points[i].z===undefined||Number.isFinite(points[i].z)));
function straight(a,b,c){
  const ux=a.x-b.x,uy=a.y-b.y,uz=(a.z||0)-(b.z||0),vx=c.x-b.x,vy=c.y-b.y,vz=(c.z||0)-(b.z||0);
  return (ux*vx+uy*vy+uz*vz)/Math.max(1e-8,Math.hypot(ux,uy,uz)*Math.hypot(vx,vy,vz))<-.25;
}
export function classifyHand(points,worldPoints){
  if(!valid(points))return null;
  if((distance(points[0],points[9])+distance(points[5],points[17]))*.5<.008)return null;
  let geometry=valid(worldPoints)?worldPoints:points;
  let palm=(distance(geometry[0],geometry[9])+distance(geometry[5],geometry[17]))*.5;
  if(palm<.005){geometry=points;palm=(distance(points[0],points[9])+distance(points[5],points[17]))*.5;}
  if(palm<.001)return null;
  const fingers=[[5,6,8],[9,10,12],[13,14,16],[17,18,20]].map(([mcp,pip,tip])=>
    straight(geometry[mcp],geometry[pip],geometry[tip])&&distance(geometry[0],geometry[tip])>distance(geometry[0],geometry[pip])*1.08&&distance(geometry[mcp],geometry[tip])>palm*.55);
  const extended=fingers.filter(Boolean).length;
  const pointing=fingers[0]&&!fingers[1]&&fingers.slice(1).filter(Boolean).length<=1;
  const replaying=fingers[0]&&fingers[1]&&!fingers[2]&&!fingers[3];
  const gesture=replaying?'replay':pointing?'point':extended>=3?'open':extended<=1?'closed':'neutral';
  const center=[0,5,9,13,17].reduce((sum,index)=>({x:sum.x+points[index].x/5,y:sum.y+points[index].y/5}),{x:0,y:0});
  return {gesture,x:clamp((.5-center.x)*2),y:clamp((.5-center.y)*2),extended};
}

export class ReplayGestureGate{
  constructor(hold=600,release=320){this.hold=hold;this.release=release;this.reset();}
  reset(){this.armed=true;this.since=null;this.releaseSince=null;}
  lock(){this.armed=false;this.since=null;this.releaseSince=null;}
  update(gesture,now,enabled=true){
    if(gesture!=='replay'){
      this.since=null;if(this.releaseSince===null)this.releaseSince=now;
      if(now-this.releaseSince>=this.release)this.armed=true;
      return {fire:false,progress:0,armed:this.armed};
    }
    this.releaseSince=null;
    if(!enabled||!this.armed){this.since=null;return{fire:false,progress:0,armed:this.armed};}
    if(this.since===null)this.since=now;
    const progress=clamp((now-this.since)/this.hold,0,1);
    if(progress>=1){this.lock();return{fire:true,progress:1,armed:false};}
    return{fire:false,progress,armed:true};
  }
}

export class GestureLatch{
  constructor(delay=130,pointDelay=260){this.delay=delay;this.pointDelay=pointDelay;this.current='neutral';this.candidate='neutral';this.since=0;}
  update(gesture,now){
    if(gesture==='neutral'){this.candidate='neutral';this.since=now;return this.current;}
    if(this.candidate!==gesture){this.candidate=gesture;this.since=now;}
    if(now-this.since>=(gesture==='point'?this.pointDelay:this.delay))this.current=gesture;
    return this.current;
  }
  reset(){this.current='neutral';this.candidate='neutral';this.since=0;}
}
