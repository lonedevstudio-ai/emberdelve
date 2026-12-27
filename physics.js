// Metres, seconds. Resolve drops in short steps even on a slow Quest frame.
// Once settled an object costs no more integration work.
export function falling(y,rest,vy=0,restitution=.13){
 return {y:Math.max(rest,y),rest,vy,restitution,done:false}
}
export function advanceFall(body,dt){
 if(body.done||!Number.isFinite(dt)||dt<=0)return false
 let impact=false
 for(let left=Math.min(dt,.25);left>0&&!body.done;){
  const step=Math.min(left,1/120)
  left-=step
  body.y+=body.vy*step-4.905*step*step
  body.vy-=9.81*step
  if(body.y<=body.rest){
   impact=impact||body.vy < -1.2
   body.y=body.rest
   body.vy=-body.vy*body.restitution
   if(body.vy<.33){body.vy=0;body.done=true}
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
 if(Math.abs(x-1.67)<.62&&Math.abs(z+1.33)<.41)return .815
 return 0
}
