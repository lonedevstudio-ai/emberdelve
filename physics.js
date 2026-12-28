// Metres, seconds. Resolve drops in short steps even on a slow Quest frame.
// Once settled an object costs no more integration work.
export function falling(y,rest,vy=0,restitution=.13){
 return {y:Math.max(rest,y),rest,vy,restitution,done:false}
}
// A drop inherits the tracked hand velocity only. Keep light tosses
// recoverable at the room boundary, including releases beyond the wall.
function confine(b){
 if(b.cave){
  const r=Math.hypot(b.x,b.z)
  if(r<=4.85)return
  const nx=b.x/r,nz=b.z/r,out=Math.max(0,b.vx*nx+b.vz*nz)
  b.x=nx*4.85;b.z=nz*4.85
  b.vx-=1.2*out*nx;b.vz-=1.2*out*nz
 }else{
  if(Math.abs(b.x)>4.76){b.x=Math.sign(b.x)*4.76;if(b.x*b.vx>0)b.vx*=-.2}
  if(Math.abs(b.z)>4.5){b.z=Math.sign(b.z)*4.5;if(b.z*b.vz>0)b.vz*=-.2}
 }
}
export function releaseBody(pos,velocity,pad,cave=false,restitution=.13){
 const v=velocity||{x:0,y:0,z:0}
 const speed=Math.hypot(v.x,v.y,v.z)
 const scale=speed>.28&&Number.isFinite(speed)?Math.min(1,3.2/speed):0
 const b={x:pos.x,z:pos.z,vx:scale?v.x*scale:0,vz:scale?v.z*scale:0,pad,cave}
 confine(b)
 const rest=(cave?0:supportHeight(b.x,b.z))+pad
 return Object.assign(b,falling(pos.y,rest,scale?v.y*scale:0,restitution))
}
function drift(b,step){
 const x=b.x,z=b.z
 b.x+=b.vx*step;b.z+=b.vz*step
 confine(b)
 if(b.cave)return
 // Catch the sides of raised work surfaces instead of popping through
 // them. A tool passing above a ledge can still land on its top.
 if(b.y<supportHeight(b.x,b.z)+b.pad){
  if(b.y<supportHeight(b.x,z)+b.pad){b.x=x;b.vx*=-.18}
  if(b.y<supportHeight(b.x,b.z)+b.pad){b.z=z;b.vz*=-.18}
 }
 b.rest=supportHeight(b.x,b.z)+b.pad
}
export function advanceFall(body,dt){
 if(body.done||!Number.isFinite(dt)||dt<=0)return false
 let impact=false
 for(let left=Math.min(dt,.25);left>0&&!body.done;){
  const step=Math.min(left,1/120)
  left-=step
  if(body.vx||body.vz)drift(body,step)
  body.y+=body.vy*step-4.905*step*step
  body.vy-=9.81*step
  if(body.y<=body.rest){
   impact=impact||body.vy < -1.2
   body.y=body.rest
   body.vy=-body.vy*body.restitution
   if(body.vx||body.vz){body.vx*=.43;body.vz*=.43}
   if(body.vy<.33){body.vy=0;body.vx=body.vz=0;body.done=true}
  }
 }
 return impact
}

// Top planes of the forge shelf, anvil, bin rims and trough in scenery.js.
// Keep a misplaced tool reachable instead of letting it sink into scenery.
export function supportHeight(x,z){
 if(Math.abs(x+2.28)<1.075&&Math.abs(z+2.86)<.945)return 1.1
 if(Math.abs(x+.28)<.41&&Math.abs(z+1.38)<.2)return 1.027
 if(Math.abs(x+3.65)<.63&&[-.25,1.3,2.85].some(c=>Math.abs(z-c)<.42))return .94
 if(Math.abs(x-3.84)<.62&&Math.abs(z-2.28)<1.26)return 1.063
 if(Math.abs(x+2.9)<.4&&Math.abs(z-3.4)<.34)return .585
 if(Math.abs(x-1.67)<.62&&Math.abs(z+1.33)<.41)return .815
 return 0
}

// A physical step or lean can put the headset past a virtual boundary.
// From there, allow motion out of contact, never further into it. With
// no origin supplied, test a proposed destination strictly.
const clearance={foe:.58,forge:.979,shop:.923,bellows:.42}
export function canStand(x,z,targets,cave,from){
 if(cave){
  const r=Math.hypot(x,z)
  if(r>4.94&&(!from||r>=Math.hypot(from.x,from.z)))return false
 }else{
  if(Math.abs(x)>4.76&&(!from||Math.abs(x)>Math.abs(from.x)))return false
  if(Math.abs(z)>4.5&&(!from||Math.abs(z)>Math.abs(from.z)))return false
 }
 for(const o of targets){
  if(o.hp===0)continue
  const d=Math.hypot(x-o.x,z-o.z)
  if(d<(clearance[o.type]??.69)&&(!from||d<=Math.hypot(from.x-o.x,from.z-o.z)))return false
 }
 return true
}
