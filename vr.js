import * as T from './three.module.min.js'
import {V,canvas,canvasTex,group,clamp} from './draw.js'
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
 const modal=panel(1024,1024,1.42,scene),hud=panel(856,166,.71,scene)
 const cursor=new T.Mesh(new T.SphereGeometry(.009,8,6),new T.MeshBasicMaterial({color:0xffcd73,depthTest:false,fog:false}))
 cursor.renderOrder=41;cursor.visible=false;scene.add(cursor)
 let hoop=new T.Mesh(new T.RingGeometry(.223,.259,32),new T.MeshBasicMaterial({color:0x6be6ff,side:T.DoubleSide,fog:false}))
 hoop.rotation.x=-Math.PI/2;hoop.visible=false;scene.add(hoop)
 const hands={},records=[]
 let ready=false,bounds=[],hover=-1,menu=null,oldText='',snap=false,cool=0,menuGrace=0
 // Stage 8: swing tracking is per hand now — the sword or pick can
 // ride in either hand, so each hand keeps its own previous tip.
 const prevs={0:null,1:null},prevBases={0:null,1:null}
 const tipT={0:V(),1:V()},baseT={0:V(),1:V()}
 const ar=V(),ad=V(),head=V(),hd=V(),priorRig=V()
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
  records.push(rec)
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
   xr.setFoveation(.5);ready=false;prevs[0]=prevs[1]=null;cool=.5;snap=false;oldText=''
   const session=xr.getSession()
   session.addEventListener('visibilitychange',()=>{if(session.visibilityState!=='visible'&&!menu)api.pause()})
 })
 xr.addEventListener('sessionend',()=>{
   ready=false;beam.visible=cursor.visible=hoop.visible=hud.visible=modal.visible=false
   menu=null;api.end()
 })
 function setMenu(v){
  menu=v;hover=-1;menuGrace=.22;modal.visible=!!v
  if(!v)return
  cam.getWorldPosition(head);cam.getWorldDirection(hd);hd.y=0;hd.normalize()
  modal.position.copy(head).addScaledVector(hd,1.59);modal.position.y-=.061
  modal.lookAt(head);modal.updateMatrixWorld()
  paint()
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
   ctx.font='32px Jost'
   for(let row of menu.text.split('\n')){
    let buff=''
    for(let word of row.split(' ')){
     if(ctx.measureText(buff+word).width>915){lines.push(buff);buff=''}
     buff+=word+' '
    }
    lines.push(buff)
   }
   lines.forEach((l,i)=>line(ctx,l,512,207+i*39,32,'#f0e5d0','Jost',910))
   let items=menu.items,top=211+lines.length*39,hh=Math.min(136,(961-top)/items.length)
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
  ready=false;prevs[0]=prevs[1]=null;cool=.55
 }
 function step(dt,frame){
  if(!frame)return
  // Read the current centre pose without applying any camera shake or artificial tilt.
  const pose=frame.getViewerPose(xr.getReferenceSpace())
  if(!pose)return
  const pt=pose.transform.position,rt=pose.transform.orientation
  cam.position.set(pt.x,pt.y,pt.z);cam.quaternion.set(rt.x,rt.y,rt.z,rt.w)
  if(!ready){
    const forward=V(0,0,-1).applyQuaternion(cam.quaternion)
    const x=rig.position.x,z=rig.position.z
    rig.rotation.y=Math.atan2(forward.x,-forward.z)
    rig.position.y=api.seated()?Math.max(0,1.55-pt.y):0
    moveHeadTo(x,z);ready=true
    if(menu)setMenu(menu)
  }
  rig.updateMatrixWorld();cam.getWorldPosition(head);cam.getWorldDirection(hd)
  const l=hands.left,r=hands.right,a=read(l),b=read(r)
  cool=Math.max(0,cool-dt);menuGrace-=dt
  beam.visible=false;hoop.visible=false;hud.visible=false;cursor.visible=false
  // Stage 8: pause lives on the LEFT controller's menu (≡) button —
  // the extra gamepad button past the standard six (index 6 on the
  // left Touch pad), FORGEBOUND's pause control. B/Y no longer pause.
  if(a.edge[6]){if(menu)api.close();else api.pause();return}
  api.gripState?.('left',!!a.button[1]);api.gripState?.('right',!!b.button[1])
  point(r||l)
  if(menu){
   const p=ray.intersectObject(modal)[0]
   let h=-1
   if(p){
    let y=1024*(1-p.uv.y)
    if(p.uv.x>.056&&p.uv.x<.944)h=bounds.findIndex(([a,b])=>a<=y&&b>=y)
    cursor.position.copy(p.point);cursor.visible=true;cursor.scale.setScalar(1.5);laser(p.point)
   }
   if(hover!==h){hover=h;paint()}
   if((b.edge[0]||a.edge[0])&&hover>=0&&!menu.items[hover].disabled&&menuGrace<=0){
    let item=menu.items[hover];pulse('right',.3,27);item.fn()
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
   const talk=target&&(target.type==='gate'||target.type==='shop'||target.type==='orders') // Stage 6: the order board is talked to, like the gate and the shop — the pack is grabbed, not talked to
   if(a.edge[0]){if(talk)api.act(target);else api.trigger?.('left',true)}
   if(a.up[0])api.trigger?.('left',false)
   if(b.edge[0]){if(talk)api.act(target);else api.trigger?.('right',true)}
   if(b.up[0])api.trigger?.('right',false)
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
   if(prev&&cool<=0&&dt>0){
    let travel=rig.position.clone().sub(priorRig)
    prev.add(travel);prevBase.add(travel)
    let speed=toolTip.distanceTo(prev)/dt
    if(speed>s.thr&&speed<24){
     const line=new T.Line3(base,toolTip),sweep=new T.Line3(prev,toolTip),half=new T.Line3(prevBase.lerp(prev,.57),base.clone().lerp(toolTip,.57))
     const d=api.strike(h,s.kind,line,sweep,half,speed)
     if(d)cool=.28
    }
   }
   prevs[h]=toolTip.clone();prevBases[h]=base.clone();priorRig.copy(rig.position)
  }
  let [stats,goal,hint]=api.hud(),text=stats+goal+hint
  if(text!==oldText){
   const ctx=hud.ctx;ctx.clearRect(0,0,856,166);ctx.fillStyle='#071114de';ctx.fillRect(0,0,856,166)
   ctx.strokeStyle='#af814b';ctx.lineWidth=3;ctx.strokeRect(2,2,852,162);ctx.textAlign='center'
   line(ctx,stats,428,44,32,'#ffd58f','Jost',818)
   line(ctx,goal,428,95,38,'#fff0d1','Jost',818)
   line(ctx,hint,428,139,30,'#aee2eb','Jost',818)
   hud.refresh();oldText=text
  }
  hud.visible=!menu
  let heading=V(hd.x,0,hd.z).normalize()
  if(api.wrist?.()&&l?.grip.visible){
   l.grip.getWorldPosition(hud.position);hud.position.y+=.14
   hud.scale.setScalar(.42)
  }else{
   hud.scale.setScalar(.93)
   hud.position.copy(head).addScaledVector(heading,1.11);hud.position.y-=.64
  }
  hud.lookAt(head)
 }
 return {step,setMenu,pulse,reset,moveHeadTo,get hands(){return hands}}
}
