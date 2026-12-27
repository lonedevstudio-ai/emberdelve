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
export function makeXR(renderer,rig,scene,cam,api){
 const xr=renderer.xr,ray=new T.Raycaster(),q=new T.Quaternion()
 xr.enabled=true;xr.setReferenceSpaceType('local-floor');xr.setFramebufferScaleFactor(.92)
 const modal=panel(1024,1024,1.42,scene)
 const cursor=new T.Mesh(new T.SphereGeometry(.009,8,6),new T.MeshBasicMaterial({color:0xffcd73,depthTest:false,fog:false}))
 cursor.renderOrder=41;cursor.visible=false;scene.add(cursor)
 let hoop=new T.Mesh(new T.RingGeometry(.223,.259,32),new T.MeshBasicMaterial({color:0x6be6ff,side:T.DoubleSide,fog:false}))
 hoop.rotation.x=-Math.PI/2;hoop.visible=false;scene.add(hoop)
 const hands={},pendingRelease=[false,false],pendingOpen=[false,false]
 let offCentre=0,settle=0
 const menuDir=V(),flatLook=V(),offset=V()
 let ready=false,bounds=[],hover=-1,menu=null,snap=false,cool=0,menuGrace=0
 // Stage 8: swing tracking is per hand now — the sword or pick can
 // ride in either hand, so each hand keeps its own previous tip.
 const prevs={0:null,1:null},prevBases={0:null,1:null}
 const tipT={0:V(),1:V()},baseT={0:V(),1:V()}
 const ar=V(),ad=V(),head=V(),hd=V(),priorRig=[V(),V()],travel=V()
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
  const rec={obj,grip,keys:[],input:null}

  obj.addEventListener('connected',e=>{
   let hand=e.data.handedness
   if(hand!=='left'&&hand!=='right')return
   hands[hand]=rec;rec.input=e.data;rec.keys=[];api.mount(hand,grip)
  })
  obj.addEventListener('disconnected',()=>{
   if(rec.input)delete hands[rec.input.handedness];rec.input=null
  })
 }
 xr.addEventListener('sessionstart',()=>{
   xr.setFoveation(.5);reset();snap=false
   const session=xr.getSession()
   const space=xr.getReferenceSpace()
   const reanchor=()=>{if(menu)offCentre=1}
   space?.addEventListener('reset',reanchor)
   session.addEventListener('end',()=>space?.removeEventListener('reset',reanchor),{once:true})
   session.addEventListener('visibilitychange',()=>{
    if(session.visibilityState==='visible')reanchor()
    else if(!menu)api.pause()
   })
 })
 xr.addEventListener('sessionend',()=>{
   ready=false;beam.visible=cursor.visible=hoop.visible=modal.visible=false
   menu=null;api.end()
 })
 function setMenu(v){
  menu=v;hover=-1;menuGrace=.22;offCentre=0;modal.visible=false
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
   line(ctx,'Aim and pull the right trigger',512,992,25,'#ddbd87','Jost',845)
   modal.refresh()
 }
 function pulse(hand='right',force=.64,duration=55){
  const h=hands[hand]?.input?.gamepad?.hapticActuators?.[0]
  if(h?.pulse)try{h.pulse(force,duration)?.catch(()=>{})}catch{}
 }
 function read(r){
  if(!r)return {axes:[],button:[],edge:[],up:[]}
  let gp=r.input?.gamepad,button=Array.from(gp?.buttons||[],b=>b.pressed||b.value>.7)
  // edge: pressed this frame; up: released this frame (Stage 2's grip
  // release in the smithy is a falling edge, like FORGEBOUND's polling).
  let edge=button.map((b,i)=>b&&!r.keys[i]),up=button.map((b,i)=>!b&&r.keys[i]);r.keys=button
  return {axes:gp?.axes||[],button,edge,up}
 }
 function point(rec){
  if(rec?.obj.visible){
   rec.obj.getWorldPosition(ar);ad.set(0,0,-1).applyQuaternion(rec.obj.getWorldQuaternion(q))
  }else{ar.copy(head);ad.copy(hd)}
  ray.set(ar,ad)
 }
 function moveHeadTo(x,z){
  cam.getWorldPosition(head)
  rig.position.x+=x-head.x;rig.position.z+=z-head.z
  prevs[0]=prevs[1]=null;cool=.27;rig.updateMatrixWorld()
 }
 function reset(){
  pendingRelease.fill(false);pendingOpen.fill(false)
  ready=false;modal.visible=false;settle=0;offCentre=0;prevs[0]=prevs[1]=null;cool=.55
 }
 function step(dt,frame){
  if(!frame)return false
  // Read the current centre pose without applying any camera shake or artificial tilt.
  const pose=frame.getViewerPose(xr.getReferenceSpace())
  if(!pose){settle=0;prevs[0]=prevs[1]=null;return false}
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
    rig.position.y=api.seated()?Math.max(0,1.55-pt.y):0
    moveHeadTo(x,z);ready=true
    if(menu)anchorMenu()
  }
  rig.updateMatrixWorld();cam.getWorldPosition(head);cam.getWorldDirection(hd)
  const l=hands.left,r=hands.right,a=read(l),b=read(r)
  cool=Math.max(0,cool-dt);menuGrace-=dt
  beam.visible=false;hoop.visible=false;cursor.visible=false
  // B and Y work on standard six-button Touch mappings. Keep the
  // optional left menu button too. Pause is shared by both rooms.
  const pausePressed=a.edge[5]||b.edge[5]||a.edge[6]
  api.gripState?.('left',!!a.button[1]);api.gripState?.('right',!!b.button[1])
  if(menu||pausePressed){
   // Remember releases while paused. Never run a drop or a forge action
   // underneath a menu, and never strand an object after resuming.
   for(const [i,input] of [[0,a],[1,b]]){
    if(input.up[1])pendingRelease[i]=true
    if(input.up[0])pendingOpen[i]=true
   }
   prevs[0]=prevs[1]=null
   if(pausePressed){if(menu)api.close();else api.pause();return}
  }else{
   for(const [i,input] of [[0,a],[1,b]]){
    if(pendingRelease[i])input.up[1]=!input.button[1]
    if(pendingOpen[i])input.up[0]=!input.button[0]
    pendingRelease[i]=pendingOpen[i]=false
   }
  }
  point(a.edge[0]&&!b.edge[0]?l:r||l)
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
   const p=ray.intersectObject(modal)[0]
   let h=-1
   if(p){
    let y=1024*(1-p.uv.y)
    if(p.uv.x>.056&&p.uv.x<.944)h=bounds.findIndex(([a,b])=>a<=y&&b>=y)
    cursor.position.copy(p.point);cursor.visible=true;cursor.scale.setScalar(1.5);laser(p.point)
   }
   if(hover!==h){hover=h;paint()}
   if((b.edge[0]||a.edge[0])&&hover>=0&&!menu.items[hover].disabled&&menuGrace<=0){
    let item=menu.items[hover];pulse(b.edge[0]?'right':'left',.3,27);item.fn()
   }
   prevs[0]=prevs[1]=null;return
  }
  let dx=a.axes[2]||0,dz=a.axes[3]||0,turn=b.axes[2]||0
  if(Math.abs(turn)>.68&&!snap){
   let x=head.x,z=head.z;rig.rotation.y-=Math.sign(turn)*Math.PI/6;moveHeadTo(x,z);snap=true
  }
  if(Math.abs(turn)<.28)snap=false
  if(Math.hypot(dx,dz)>.19){
   let angle=Math.atan2(-hd.x,-hd.z),v=V(dx,0,dz).applyAxisAngle(V(0,1,0),angle)
   api.move(v.x*dt*1.74,v.z*dt*1.74)
  }
  if(a.button[3]||a.edge[3]){
   point(l)
   if(ad.y<-.05){
    let to=ar.clone().addScaledVector(ad,-ar.y/ad.y)
    if(api.valid(to)){
     hoop.position.set(to.x,.1,to.z);hoop.visible=true
     if(a.edge[3])moveHeadTo(to.x,to.z)
    }
   }
  }
  // Context controls (the merge plan's reconciliation, Stage 8's
  // round): in the smithy the grips and triggers are hands — a grip
  // press grabs, a grip release lets go, and the trigger clamps the
  // tongs / presses the stone (FORGEBOUND's scheme), with A/X still
  // opening the shop. In the cave, fighting is PHYSICAL now: there
  // is no assisted strike on the trigger and no grip-hold guard —
  // hits land only from real swings (below), blocking is the drawn
  // shield meeting the blow, and the grips work the loadout (draw
  // and stow at the hips and shoulders, swing the pack round, pick
  // up loose lumps where the hand actually is). The trigger in the
  // cave only talks to the gate — menus are not fighting.
  const smithy=api.combat?!api.combat():false
  if(smithy){
   point(r||l)
   let target=api.pick(ar,ad)
   api.aim(target)
   if(target&&!api.packHeld?.()){
    const d=ar.distanceTo(V(target.x,target.y,target.z))
    cursor.visible=true;cursor.scale.setScalar(clamp(d*.91,.67,6));cursor.position.copy(ar).addScaledVector(ad,d*.93)
   }
   if(b.edge[4]||a.edge[4]){api.switchTool();prevs[0]=prevs[1]=null;cool=.36;if(menu)return}
   if(a.edge[1])api.grab?.('left')
   if(a.up[1])api.release?.('left')
   if(b.edge[1])api.grab?.('right')
   if(b.up[1])api.release?.('right')
   // Pointed at the gate or the shop, a trigger pull still talks to
   // them (that is how a VR player descends); everywhere else the
   // trigger is the clamp/press hand.
   for(const [rec,input,side] of [[l,a,'left'],[r,b,'right']]){
    if(input.edge[0]){
     point(rec)
     const hit=api.pick(ar,ad)
     if(!api.toolHeld(side)&&hit&&['gate','shop','orders'].includes(hit.type)){
      api.act(hit);if(menu||api.combat())return
     }else api.trigger?.(side,true)
    }
    if(input.up[0])api.trigger?.(side,false)
   }
  }else{
  point(r||l)
  let target=api.pick(ar,ad)
  api.aim(target)
  if(target&&!api.packHeld?.()){
   const d=ar.distanceTo(V(target.x,target.y,target.z))
   cursor.visible=true;cursor.scale.setScalar(clamp(d*.91,.67,6));cursor.position.copy(ar).addScaledVector(ad,d*.93);laser(cursor.position)
  }
  if((b.edge[0]||(!r&&a.edge[0]))&&menuGrace<=0&&target&&target.type==='gate'){
   api.act(target);prevs[0]=prevs[1]=null;cool=.27;return
  }
  if(a.edge[1])api.caveGrip?.('left')
  if(a.up[1])api.caveRelease?.('left')
  if(b.edge[1])api.caveGrip?.('right')
  if(b.up[1])api.caveRelease?.('right')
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
    travel.subVectors(rig.position,priorRig[h])
    prev.add(travel);prevBase.add(travel)
    let speed=toolTip.distanceTo(prev)/dt
    if(speed>s.thr&&speed<24){
     const line=new T.Line3(base,toolTip),sweep=new T.Line3(prev,toolTip),half=new T.Line3(prevBase.lerp(prev,.57),base.clone().lerp(toolTip,.57))
     const d=api.strike(h,s.kind,line,sweep,half,speed)
     if(d)cool=.28
    }
   }
   prevs[h]=previousTips[h].copy(toolTip);prevBases[h]=previousBases[h].copy(base)
   priorRig[h].copy(rig.position);priorKind[h]=s.kind
  }

 }
 return {step,setMenu,pulse,reset,moveHeadTo,get hands(){return hands}}
}
