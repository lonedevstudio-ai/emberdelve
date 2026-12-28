// Exercise the real WebXR input loop with two simulated Touch controllers.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../three.module.min.js'
import {makeXR,handSettings,applyHandPose} from '../vr.js'

function setup(){
 const scene=new T.Scene(),rig=new T.Group(),cam=new T.PerspectiveCamera()
 scene.add(rig);rig.add(cam)
 const inputs=['left','right'].map(handedness=>({
  handedness,gamepad:{axes:[0,0,0,0],buttons:Array.from({length:7},()=>({pressed:false}))}
 }))
 const grips=[new T.Group(),new T.Group()],rays=[new T.Group(),new T.Group()]
 const manager=Object.assign(new T.EventDispatcher(),{
  setReferenceSpaceType(){},setFramebufferScaleFactor(){},getReferenceSpace(){},
  getController:i=>rays[i],getControllerGrip:i=>grips[i]
 })
 const prefs={snapAngle:30,turnSpeed:90},held=new Set(),events=[]
 const api={
  controls:()=>prefs,seated:()=>false,combat:()=>!!prefs.cave,
  mount(){},turned(){},gripState(){},aim(){},pick(){},clamped:()=>false,
  heldItem:side=>held.has(side)?'pick':'',
  grab(side){held.add(side);events.push('grab '+side)},
  release(side){held.delete(side);events.push('release '+side)},
  move(x,z){rig.position.x+=x;rig.position.z+=z},
  swingArms:()=>held.has('right')?[{h:1,grp:grips[1],kind:'pick',tip:new T.Vector3(0,0,-1),thr:1.14}]:[],
  strike(){events.push('strike')}
 }
 const original=globalThis.document
 const ctx={clearRect(){},strokeRect(){},fillRect(){},fillText(){},measureText:()=>({width:100})}
 globalThis.document={createElement:()=>({getContext:()=>ctx})}
 let xr
 try{xr=makeXR({xr:manager},rig,scene,cam,api)}
 finally{if(original)globalThis.document=original;else delete globalThis.document}
 inputs.forEach((data,i)=>rays[i].dispatchEvent({type:'connected',data}))
 const transform={position:{x:.7,y:1.67,z:-.38},orientation:{x:0,y:0,z:0,w:1}}
 const tick=(n=1)=>{while(n-->0)xr.step(.02,{getViewerPose:()=>({transform})})}
 const key=(hand,button,down)=>{inputs[hand].gamepad.buttons[button].pressed=down;tick()}
 tick(31)
 return {tick,key,prefs,events,grips,rig,rays,api,inputs,xr,scene,head:()=>cam.getWorldPosition(new T.Vector3()),axes:inputs.map(i=>i.gamepad.axes)}
}
for(const cave of [false,true])for(const indexHold of [false,true]){
 test('Independent holds, release and disconnect in '+(cave?'cave':'smithy')+' with '+(indexHold?'trigger':'grip'),()=>{
  const {prefs,key,tick,events,rays}=setup()
  Object.assign(prefs,{indexHold,cave})
  const button=indexHold?0:1
  key(1,button,true);tick(14);key(0,button,true);tick(10)
  key(1,button,false);tick(15)
  assert.deepEqual(events,['grab right','grab left','release right'])
  rays[0].dispatchEvent({type:'disconnected'});tick(5)
  assert.deepEqual(events,['grab right','grab left','release right','release left'])
 })
}
test('Turning pivots at the head and only physical motion causes a strike',()=>{
 const {prefs,axes,key,tick,events,grips,rig,head}=setup()
 key(1,1,true)
 const initial=head()
 axes[1][2]=1;tick(10)
 assert.ok(Math.abs(rig.rotation.y+Math.PI/6)<1e-8)
 axes[1][2]=0;tick()
 prefs.snapAngle=45;axes[1][2]=-1;tick(15)
 assert.ok(Math.abs(rig.rotation.y-Math.PI/12)<1e-8)
 prefs.smooth=true;tick(50)
 assert.ok(Math.abs(rig.rotation.y-7*Math.PI/12)<1e-8)
 assert.ok(head().distanceTo(initial)<1e-8)
 axes[1][2]=0;key(0,3,true);tick(5)
 assert.ok(head().distanceTo(initial)<1e-8)
 key(0,3,false);axes[0][3]=-1;key(0,3,true);tick(9)
 assert.ok(Math.abs(head().distanceTo(initial)-3.15*.2)<1e-8)
 key(1,3,true);tick(30)
 assert.ok(Math.abs(head().y-1.07)<1e-8)
 assert.deepEqual(events,['grab right'])
 grips[1].position.x+=.1;tick()
 assert.deepEqual(events,['grab right','strike'])
})

test('Both hand layouts load the last coal first and put the backpack away last',()=>{
 for(const indexHold of [true,false])for(const hand of [0,1]){
  const {prefs,api,tick,key,inputs}=setup()
  prefs.indexHold=indexHold
  const button=indexHold?0:1
  const sides=['left','right']
  for(const pair of [['coal','piece'],['hammer','pack'],['loot','pack']]){
   const items={[sides[hand]]:pair[0],[sides[1-hand]]:pair[1]}
   prefs.cave=pair[0]==='loot'
   key(0,button,true);key(1,button,true)
   const releases=[]
   api.heldItem=side=>items[side]
   api.release=side=>{releases.push(items[side]);delete items[side]}
   for(const input of inputs)input.gamepad.buttons[button].pressed=false
   tick(2)
   assert.deepEqual(releases,pair)
  }
 }
})

test('Drop velocity follows grip motion and ignores rig motion and tracking jumps',()=>{
 const {grips,key,tick,api,axes}=setup()
 const drops=[]
 let holding=false
 api.heldItem=side=>side==='left'&&holding?'piece':''
 api.grab=()=>{holding=true}
 api.release=(side,v)=>{holding=false;drops.push(v?.clone())}
 key(0,1,true)
 for(let i=0;i<10;i++){grips[0].position.x+=.02;tick()}
 grips[0].position.x+=.02;key(0,1,false)
 assert.ok(Math.abs(drops[0].x-1)<.01)
 key(0,1,true);axes[0][3]=-1;axes[1][2]=1;key(1,3,true);tick(48)
 key(0,1,false)
 assert.ok(drops[1].length()<.001)
 key(0,1,true);grips[0].position.z+=1.2;key(0,1,false)
 assert.equal(drops[2].length(),0)
})

test('Pause defers a release and keeps the other hand occupied in both rooms',()=>{
 for(const cave of [true,false])for(const indexHold of [true,false]){
  const {prefs,key,tick,xr,events,api,grips}=setup()
  Object.assign(prefs,{cave,indexHold})
  const button=indexHold?0:1
  api.pause=()=>xr.setMenu({title:'Pause',kicker:'Game',text:'Paused',items:[{label:'Resume'}]})
  api.close=()=>xr.setMenu(null)
  key(0,button,true);key(1,button,true)
  key(0,5,true);key(0,5,false);tick(2)
  grips[1].position.x+=.09
  key(1,button,false);tick(10)
  assert.deepEqual(events,['grab left','grab right'])
  key(1,5,true);key(1,5,false);tick(5)
  assert.deepEqual(events,['grab left','grab right','release right'])
  key(0,button,false)
  assert.equal(events.at(-1),'release left')
 }
})

test('The left pointer can hover before pressing, and the other trigger cannot click for it',()=>{
 const {xr,rays,tick,key,scene}=setup()
 let selected=0
 xr.setMenu({title:'Pause',kicker:'Game',text:'Paused',items:[{label:'Resume',fn:()=>selected++}]})
 const panel=scene.children.find(o=>o.ctx)
 const beam=scene.children.find(o=>o.geometry?.type==='CylinderGeometry')
 rays[1].rotation.y=Math.PI
 rays[0].position.set(.7,1.67,-.38)
 const target=panel.localToWorld(new T.Vector3(0,.29,0))
 rays[0].quaternion.setFromUnitVectors(new T.Vector3(0,0,-1),target.sub(rays[0].getWorldPosition(new T.Vector3())).normalize())
 tick(16)
 assert.ok(beam.visible)
 key(1,0,true);key(1,0,false)
 assert.equal(selected,0)
 key(0,0,true)
 assert.equal(selected,1)
})

test('Hand calibration drafts are independent, bounded and safe for old saves',()=>{
 const empty=[[0,0,0,0,0,0],[0,0,0,0,0,0]]
 const saved=handSettings()
 assert.deepEqual(saved,empty)
 const draft=handSettings(saved)
 draft[1][3]=15
 assert.deepEqual(saved,empty)
 assert.deepEqual(draft[0],empty[0])
 assert.deepEqual(handSettings([[999,-200,'50',Infinity,181,-182]]),[[150,-150,0,0,180,-180],empty[1]])
 assert.deepEqual(handSettings(JSON.parse(JSON.stringify(draft))),draft)
})

test('Hand offsets use controller space and angles do not accumulate between frames',()=>{
 const grip=new T.Group(),glove=new T.Group()
 grip.add(glove)
 grip.rotation.y=Math.PI/2
 const pose=[20,10,-50,5,10,-15]
 for(let i=0;i<90;i++)applyHandPose(glove,pose,-.47,.08)
 assert.ok(glove.getWorldPosition(new T.Vector3()).distanceTo(new T.Vector3(-.05,.01,-.02))<1e-6)
 const deg=Math.PI/180
 const expected=new T.Quaternion().setFromEuler(new T.Euler(-.47+5*deg,10*deg,.08-15*deg))
 assert.ok(glove.quaternion.angleTo(expected)<1e-6)
 applyHandPose(glove,handSettings()[0],-.21)
 assert.equal(glove.position.length(),0)
 assert.deepEqual(glove.rotation.toArray(),[-.21,0,0,'XYZ'])
})
