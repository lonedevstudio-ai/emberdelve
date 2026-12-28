import * as T from './three.module.min.js'
import {V,canvas,canvasTex,clamp} from './draw.js'
function panel(w,h,width,parent){
 let c=canvas(w,h),t=canvasTex(c)
 let m=new T.Mesh(new T.PlaneGeometry(width,width*h/w),new T.MeshBasicMaterial({map:t,transparent:true,depthTest:false,depthWrite:false,fog:false,side:T.DoubleSide}))
 m.ctx=c.getContext('2d');m.visible=false;m.renderOrder=34;parent.add(m)
 m.refresh=()=>{t.needsUpdate=true}
 return m
}
function line(ctx,text,x,y,n,color,font,max){
 ctx.font=n+'px '+font;ctx.fillStyle=color;ctx.fillText(text,x,y,max)
}
// Local controller offsets in millimetres and degrees, left then right.
// Make a fresh copy for editing so autosaves cannot commit a preview.
export function handSettings(value){
 return [0,1].map(h=>[0,1,2,3,4,5].map(axis=>{
  const v=value?.[h]?.[axis],limit=axis<3?150:180
  return Number.isFinite(v)?clamp(Math.round(v),-limit,limit):0
 }))
}
export function applyHandPose(group,pose,pitch,roll=0){
 const deg=Math.PI/180
 group.position.set(pose[0]*.001,pose[1]*.001,pose[2]*.001)
 group.rotation.set(pitch+pose[3]*deg,pose[4]*deg,roll+pose[5]*deg,'XYZ')
}
export function makeXR(renderer,rig,scene,cam,api){
 const xr=renderer.xr,ray=new T.Raycaster(),q=new T.Quaternion()
 xr.enabled=true;xr.setReferenceSpaceType('local-floor');xr.setFramebufferScaleFactor(.92)
 const modal=panel(1024,1024,1.42,scene)
 const cursor=new T.Mesh(new T.SphereGeometry(.009,8,6),new T.MeshBasicMaterial({color:0xffcd73,depthTest:false,fog:false}))
 cursor.renderOrder=41;cursor.visible=false;scene.add(cursor)
 const hands={},upAxis=V(0,1,0),priorYaw=[0,0]
 const velocitySample=V(),worldVelocity=V()
 // Grip positions are local to the player rig. Measuring here excludes
 // virtual turns, walking and crouch. Reset across gaps in real tracking.
 function resetMotion(){
  for(const rec of Object.values(hands))rec.sampled=false
 }
 function sampleMotion(rec,dt){
  if(!rec)return
  const pos=rec.grip.position,tracked=rec.grip.visible&&dt>.002&&dt<.055
  if(tracked&&rec.sampled){
   velocitySample.subVectors(pos,rec.previous).multiplyScalar(1/dt)
   if(velocitySample.lengthSq()<64)rec.velocity.lerp(velocitySample,1-Math.exp(-dt*36))
   else rec.velocity.set(0,0,0)
  }else rec.velocity.set(0,0,0)
  rec.previous.copy(pos);rec.sampled=tracked
 }
 function releaseVelocity(rec){
  return rec?.sampled?worldVelocity.copy(rec.velocity).applyQuaternion(rig.quaternion):null
 }
 let sprint=false,crouched=false,standingY=0,lowered=0
 let offCentre=0,settle=0,menuHand=1
 const menuDir=V(),flatLook=V(),offset=V()
 let ready=false,bounds=[],hover=-1,menu=null,snap=false,cool=0,menuGrace=0
 // Stage 8: swing tracking is per hand now — the sword or pick can
 // ride in either hand, so each hand keeps its own previous tip.
 const prevs={0:null,1:null},prevBases={0:null,1:null}
 const tipT={0:V(),1:V()},baseT={0:V(),1:V()}
 const ar=V(),ad=V(),head=V(),hd=V(),priorRig=[V(),V()]
 const priorKind=['',''],previousTips=[V(),V()],previousBases=[V(),V()]
 const beam=new T.Mesh(new T.CylinderGeometry(.0018,.0018,1,6),new T.MeshBasicMaterial({color:0xffcd82,transparent:true,opacity:.52,depthTest:false,depthWrite:false,fog:false}))
 beam.visible=false;beam.renderOrder=40;scene.add(beam)
 function laser(end){
  const d=ar.distanceTo(end)
  beam.visible=true;beam.position.lerpVectors(ar,end,.5);beam.scale.y=d
  beam.quaternion.setFromUnitVectors(V(0,1,0),ad)
 }
 for(let i=0;i<2;i++){
  const obj=xr.getController(i),grip=xr.getControllerGrip(i)
  rig.add(obj,grip)
  const rec={obj,grip,keys:[],input:null,previous:V(),velocity:V(),sampled:false}

  obj.addEventListener('connected',e=>{
   let hand=e.data.handedness
   if(hand!=='left'&&hand!=='right')return
   hands[hand]=rec;rec.input=e.data;rec.keys=[];rec.sampled=false;api.mount(hand,grip)
  })
  obj.addEventListener('disconnected',()=>{
   if(rec.input&&hands[rec.input.handedness]===rec)delete hands[rec.input.handedness]
   rec.input=null;rec.sampled=false
  })
 }
 xr.addEventListener('sessionstart',()=>{
   xr.setFoveation(.5);reset();snap=false
   const session=xr.getSession()
   const space=xr.getReferenceSpace()
   const reanchor=()=>{resetMotion();prevs[0]=prevs[1]=null;if(menu)offCentre=1}
   space?.addEventListener('reset',reanchor)
   session.addEventListener('end',()=>space?.removeEventListener('reset',reanchor),{once:true})
   session.addEventListener('visibilitychange',()=>{
    if(session.visibilityState==='visible')reanchor()
    else if(!menu)api.pause()
   })
 })
 xr.addEventListener('sessionend',()=>{
   ready=false;beam.visible=cursor.visible=modal.visible=false
   menu=null;api.end()
 })
 function setMenu(v){
  // Keep the controls stationary while the player fine-tunes a hand.
  if(v?.handDraft&&v.handDraft===menu?.handDraft){menu=v;paint();return}
  resetMotion();sprint=false;menu=v;hover=-1;menuGrace=.22;offCentre=0;modal.visible=false
  if(!v)return
  paint()
  if(ready)anchorMenu()
 }
 function anchorMenu(){
  cam.getWorldPosition(head);cam.getWorldDirection(hd)
  flatLook.set(hd.x,0,hd.z)
  if(flatLook.lengthSq()<.04)return
  menuDir.copy(flatLook).normalize()
  modal.position.copy(head).addScaledVector(menuDir,1.59);modal.position.y-=.061
  modal.lookAt(head);modal.updateMatrixWorld()
  modal.visible=true;offCentre=0;menuGrace=.22
 }
 function paint(){
   if(!menu)return
   const ctx=modal.ctx
   ctx.clearRect(0,0,1024,1024)
   ctx.fillStyle='rgba(6,17,23,.975)';ctx.fillRect(0,0,1024,1024)
   ctx.strokeStyle='#dbb476';ctx.lineWidth=3;ctx.strokeRect(10,10,1004,1004)
   ctx.textAlign='center'
   line(ctx,menu.kicker.toUpperCase(),512,65,30,'#ecb567','Jost',875)
   line(ctx,menu.title,512,145,74,'#fff0c9','Royal',875)
   let lines=[]
   // Long guide pages must leave space for real, hittable buttons.
   let font=32
   do{
    lines=[]
    ctx.font=font+'px Jost'
    for(let row of menu.text.split('\n')){
     let buff=''
     for(let word of row.split(' ')){
      if(ctx.measureText(buff+word).width>915){lines.push(buff);buff=''}
      buff+=word+' '
     }
     lines.push(buff)
    }
    if(lines.length*(font+6)<=(menu.items.length>=9?200:750-Math.min(234,menu.items.length*78))||font<=14)break
    font-=2
   }while(true)
   lines.forEach((l,i)=>line(ctx,l,512,207+i*(font+6),font,'#f0e5d0','Jost',910))
   let items=menu.items,top=items.length>=9?411:211+lines.length*(font+6),hh=Math.min(136,(961-top)/items.length)
   bounds=[]
   items.forEach((item,i)=>{
    let y=top+i*hh
    bounds.push([y,y+hh-8])
    ctx.fillStyle=item.disabled?'#10191e':hover===i?'#9d401a':item.main?'#772e13':'#142931';ctx.fillRect(58,y,908,hh-8)
    ctx.strokeStyle=hover===i?'#ffd590':'#876a41';ctx.strokeRect(58,y,908,hh-8)
    let fill=item.disabled?'#9ba5a8':'#ffe4ac'
    line(ctx,item.label+(item.price?'   ·   '+item.price:''),512,y+hh*(item.desc?.43:.61),35,fill,'Jost',866)
    if(item.desc)line(ctx,item.desc,512,y+hh*.8,27,'#d7dcde','Jost',863)
   })
   line(ctx,'Aim and pull either index trigger',512,992,25,'#ddbd87','Jost',845)
   modal.refresh()
 }
 function pulse(hand='right',force=.64,duration=55){
  const h=hands[hand]?.input?.gamepad?.hapticActuators?.[0]
  if(h?.pulse)try{h.pulse(force,duration)?.catch(()=>{})}catch{}
 }
 function read(r){
  if(!r)return {axes:[],button:[],edge:[]}
  let gp=r.input?.gamepad,button=Array.from(gp?.buttons||[],b=>b.pressed||b.value>.7)
  const edge=button.map((b,i)=>b&&!r.keys[i])
  r.keys=button
  return {axes:gp?.axes||[],button,edge}
 }
 function point(rec){
  if(rec?.obj.visible){
   rec.obj.getWorldPosition(ar);ad.set(0,0,-1).applyQuaternion(rec.obj.getWorldQuaternion(q))
  }else{ar.copy(head);ad.copy(hd)}
  ray.set(ar,ad)
 }
 function setHeight(){
  standingY=api.seated()?Math.max(0,1.55-cam.position.y):0
  rig.position.y=standingY-lowered;rig.updateMatrixWorld()
 }
 // Centre once at spawn and preserve the headset pivot during turns.
 function centreHead(x,z){
  cam.getWorldPosition(head)
  rig.position.x+=x-head.x;rig.position.z+=z-head.z
  rig.updateMatrixWorld()
 }
 function reset(){
  resetMotion();sprint=crouched=snap=false;lowered=standingY=0
  ready=false;modal.visible=false;settle=0;offCentre=0;prevs[0]=prevs[1]=null;cool=.55
 }
 function step(dt,frame){
  if(!frame)return false
  // Read the current centre pose without applying any camera shake or artificial tilt.
  const pose=frame.getViewerPose(xr.getReferenceSpace())
  if(!pose){resetMotion();settle=0;prevs[0]=prevs[1]=null;return false}
  const pt=pose.transform.position,rt=pose.transform.orientation
  cam.position.set(pt.x,pt.y,pt.z);cam.quaternion.set(rt.x,rt.y,rt.z,rt.w)
  if(!ready){
    const forward=V(0,0,-1).applyQuaternion(cam.quaternion)
    // local-floor may report a placeholder pose while Quest enters VR.
    // Leave the room origin alone until head height and yaw are usable.
    if(!Number.isFinite(pt.x+pt.y+pt.z+forward.x+forward.z)||pt.y<.15||Math.hypot(forward.x,forward.z)<.2){settle=0;return false}
    if(menu&&(settle+=dt)<.16)return false
    const x=rig.position.x,z=rig.position.z
    rig.rotation.y=Math.atan2(forward.x,-forward.z)
    setHeight();centreHead(x,z);ready=true
    if(menu)anchorMenu()
  }
  rig.updateMatrixWorld();cam.getWorldPosition(head);cam.getWorldDirection(hd)
  const l=hands.left,r=hands.right,a=read(l),b=read(r)
  cool=Math.max(0,cool-dt);menuGrace-=dt
  beam.visible=false;cursor.visible=false
  // B and Y work on standard six-button Touch mappings. Keep the
  // optional left menu button too. Pause is shared by both rooms.
  const pausePressed=a.edge[5]||b.edge[5]||a.edge[6]
  const prefs=api.controls(),hold=prefs.indexHold?0:1,action=1-hold
  api.gripState('left',!!a.button[hold]);api.gripState('right',!!b.button[hold])
  if(pausePressed){
   prevs[0]=prevs[1]=null
   if(menu)api.close()
   else{menuHand=b.edge[5]?1:0;api.pause()}
   return
  }
  if(menu){
   // Stay world-locked for aiming. Recover after a tracking jump or
   // sustained turn away, without making the pointer chase every nod.
   flatLook.set(hd.x,0,hd.z)
   offset.subVectors(modal.position,head)
   const lost=offset.dot(menuDir)<.84||offset.dot(menuDir)>2.35||
     Math.abs(offset.y)>.5||Math.abs(offset.x*menuDir.z-offset.z*menuDir.x)>.66||
     (flatLook.lengthSq()>.04&&flatLook.normalize().dot(menuDir)<.78)
   if(!modal.visible||offCentre>=.4)anchorMenu()
   else offCentre=lost?offCentre+dt:0
   if(!modal.visible)return
   // Show the pointer before the player squeezes. Only a press from
   // the hand actually aiming at a button may activate it.
   const selecting=b.edge[0]||a.edge[0]
   if(selecting)menuHand=b.edge[0]?1:0
   const primary=menuHand?r:l,other=menuHand?l:r
   point(primary)
   let p=primary?.obj.visible?ray.intersectObject(modal)[0]:null
   if(!p&&!selecting&&other?.obj.visible){
    point(other);p=ray.intersectObject(modal)[0]
    if(p)menuHand=1-menuHand
   }
   let h=-1
   if(p){
    let y=1024*(1-p.uv.y)
    if(p.uv.x>.056&&p.uv.x<.944)h=bounds.findIndex(([a,b])=>a<=y&&b>=y)
    cursor.position.copy(p.point);cursor.visible=true;cursor.scale.setScalar(1.5);laser(p.point)
   }
   if(hover!==h){hover=h;paint()}
   if(selecting&&hover>=0&&!menu.items[hover].disabled&&menuGrace<=0){
    let item=menu.items[hover];pulse(b.edge[0]?'right':'left',.3,27);item.fn()
   }
   prevs[0]=prevs[1]=null;return
  }
  const dx=a.axes[2]||0,dz=a.axes[3]||0,turn=b.axes[2]||0
  const magnitude=Math.hypot(dx,dz)
  if(b.edge[3])crouched=!crouched
  if(a.edge[3])sprint=!sprint
  if(crouched||magnitude<=.19)sprint=false
  const drop=crouched?clamp(pt.y+standingY-.78,0,.6):0
  lowered+=clamp(drop-lowered,-dt*1.65,dt*1.65)
  rig.position.y=standingY-lowered
  let angle=0
  if(prefs.smooth){
   angle=-Math.sign(turn)*clamp((Math.abs(turn)-.2)/.8,0,1)*prefs.turnSpeed*dt*Math.PI/180
  }else if(Math.abs(turn)>.68&&!snap){
   angle=-Math.sign(turn)*prefs.snapAngle*Math.PI/180
   snap=true
  }
  if(Math.abs(turn)<.28)snap=false
  if(angle){
   rig.rotation.y+=angle;centreHead(head.x,head.z);cam.getWorldDirection(hd)
   api.turned(angle)
  }
  if(magnitude>.19){
   const v=V(dx,0,dz).applyAxisAngle(upAxis,Math.atan2(-hd.x,-hd.z))
   const distance=dt*(crouched?1.05:sprint?3.15:1.74)/Math.max(1,magnitude)
   api.move(v.x*distance,v.z*distance)
  }
  // Reconcile holds from actual button state, including releases during
  // pause, a disconnected controller, and legacy saves with gear drawn.
  const smithy=!api.combat()
  // A pair of releases belongs to one frame. Supply fuel before loading
  // ore and store an item before putting the backpack away, in either hand.
  sampleMotion(l,dt);sampleMotion(r,dt)
  const leftItem=api.heldItem('left'),rightItem=api.heldItem('right')
  const rightFirst=leftItem==='pack'||rightItem==='coal'
  for(let i=0;i<2;i++){
   const right=rightFirst?i===0:i===1
   const side=right?'right':'left',input=right?b:a,item=right?rightItem:leftItem
   if(!input.button[hold]&&item)api.release(side,releaseVelocity(right?r:l))
   if(menu)return
   if(smithy&&item==='tongs'&&!input.button[action]&&api.clamped(side))api.trigger(side,false,releaseVelocity(right?r:l))
   if(menu)return
  }
  for(const [input,side] of [[a,'left'],[b,'right']]){
   if(input.edge[hold]&&hands[side]?.grip.visible&&!api.heldItem(side))api.grab(side)
   if(menu)return
  }
  point(r||l)
  const target=api.pick(ar,ad)
  api.aim(target)
  if(target&&!api.packHeld()){
   const d=ar.distanceTo(offset.set(target.x,target.y,target.z))
   cursor.visible=true;cursor.scale.setScalar(clamp(d*.91,.67,6))
   cursor.position.copy(ar).addScaledVector(ad,d*.93)
   if(!smithy)laser(cursor.position)
  }
  if(smithy&&(b.edge[4]||a.edge[4])){
   api.switchTool();prevs[0]=prevs[1]=null;cool=.36
   if(menu)return
  }
  // Aim with the hand that pressed the action button. In menus the
  // index trigger always selects, regardless of the gameplay layout.
  for(const [rec,input,side] of [[l,a,'left'],[r,b,'right']]){
   if(!input.edge[action])continue
   point(rec)
   const hit=api.pick(ar,ad)
   if(smithy&&api.toolHeld(side))api.trigger(side,true)
   else if(hit&&(hit.type==='gate'||smithy&&['shop','orders'].includes(hit.type))&&menuGrace<=0){
    api.act(hit);prevs[0]=prevs[1]=null;cool=.27;return
   }
  }
  // Swings: every hand carrying a striking tool is swept against
  // its target (Stage 8: either hand — the sword can ride left).
  // main.js says which hands are armed (api.swingArms) and judges
  // the contact (api.strike); this loop only measures speed.
  const armed=api.swingArms?api.swingArms():[]
  for(let h of [0,1]){
   const s=armed.find(a=>a.h===h),rec=h?r:l
   if(!s||!rec?.grip.visible){prevs[h]=null;continue}
   const toolTip=s.grp.localToWorld(tipT[h].copy(s.tip)),base=s.grp.getWorldPosition(baseT[h])
   const prev=prevs[h],prevBase=prevBases[h]
   if(prev&&priorKind[h]===s.kind&&cool<=0&&dt>0){
    // Apply the rig's full motion to the previous sample. Turning,
    // crouching and running with a still hand cannot create a strike.
    const rotation=rig.rotation.y-priorYaw[h]
    prev.sub(priorRig[h]).applyAxisAngle(upAxis,rotation).add(rig.position)
    prevBase.sub(priorRig[h]).applyAxisAngle(upAxis,rotation).add(rig.position)
    let speed=toolTip.distanceTo(prev)/dt
    if(speed>s.thr&&speed<24){
     const line=new T.Line3(base,toolTip),sweep=new T.Line3(prev,toolTip),half=new T.Line3(prevBase.lerp(prev,.57),base.clone().lerp(toolTip,.57))
     const d=api.strike(h,s.kind,line,sweep,half,speed)
     if(d)cool=.28
    }
   }
   prevs[h]=previousTips[h].copy(toolTip);prevBases[h]=previousBases[h].copy(base)
   priorRig[h].copy(rig.position);priorYaw[h]=rig.rotation.y;priorKind[h]=s.kind
  }

 }
 return {step,setMenu,pulse,reset,setHeight,get hands(){return hands}}
}
