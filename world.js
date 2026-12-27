import * as T from "./three.module.min.js"
import {Shape,V,group,canvas,canvasTex,sprite,dispose,clamp} from "./draw.js"
import {random,HAMMER_SCALE,BELLOWS_SCALE,BELLOWS_SKIN} from "./game.js"
import {animateGoblin,tool,tierMat} from "./models.js"
import {floor,smith,cavern,smithy,swordSlots} from "./scenery.js"
const warm=(x,y,z,r=4)=>[x,y,z,r,3.4,1.28,.26],cold=(x,y,z,r=5)=>[x,y,z,r,.09,1.1,1.4]
// Stage 3 physical-station contact, shared by main.js (which poses the
// piece) and the test harness: the trough only quenches a blade that is
// actually lowered INTO the water — beside it, or held above the rim,
// is not a dip (Stage 2 dipped on 3D proximity alone). The wheel works
// a blade held against its face, as before.
export const TROUGH_C=V(1.67,.85,-1.33),WHEEL_C=V(3.35,.98,-.27)
export const inTrough=p=>Math.hypot(p.x-TROUGH_C.x,p.z-TROUGH_C.z)<.55&&p.y<.88
export const onWheel=p=>p.distanceTo(WHEEL_C)<.62

export function label(parent,text,w=1.6,h=.35){
 const c=canvas(512,112),ctx=c.getContext('2d'),map=canvasTex(c)
 let s=sprite(parent,map,0,0,0,w,h,false,true)
 s.paint=(txt,active=false,progress=null,danger=false,band=false)=>{
  let key=txt+'|'+active+'|'+progress+'|'+danger+'|'+band
  if(s.key===key)return
  s.key=key;ctx.clearRect(0,0,512,112)
  ctx.font='500 46px Jost, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle'
  let b=Math.min(246,ctx.measureText(txt).width*.5+32)
  const c=danger?'#ff5029':active?'#ffca69':'#cab693'
  ctx.fillStyle=active?'#241b10e6':'#051018df'
  ctx.strokeStyle=c;ctx.lineWidth=active?4:2
  ctx.beginPath()
  ctx.moveTo(256-b,46);ctx.lineTo(266-b,8);ctx.lineTo(246+b,8);ctx.lineTo(256+b,46);ctx.lineTo(246+b,84);ctx.lineTo(266-b,84);ctx.closePath();ctx.fill();ctx.stroke()
  ctx.fillStyle=active?'#ffe7ad':'#fff1db';ctx.fillText(txt,256,47,b*2-30)
  if(progress!==null){
   ctx.fillStyle='#181521';ctx.fillRect(256-b,90,2*b,10)
   if(band){ctx.fillStyle='#3f9e4d';ctx.fillRect(256-b+2*b*.7,90,2*b*.1,10)}
   ctx.fillStyle=danger?'#ffcc5b':'#de582d';ctx.fillRect(256-b,90,2*b*progress,10)
  }else{
   ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(243,83);ctx.lineTo(269,83);ctx.lineTo(256,103);ctx.fill()
  }
  map.needsUpdate=true
 }
 s.paint(text);return s
}
// The bins sit against the west wall and face +X. These plaques are
// fixed to the wood, independent of the pile height and the station tags.
const binFields={chest:'iron',coal:'coal',azurite:'crystal'}
function binPlaque(parent,o){
 const c=canvas(512,216),ctx=c.getContext('2d'),map=canvasTex(c)
 const m=new T.Mesh(new T.PlaneGeometry(.68,.287),new T.MeshBasicMaterial({map,fog:false}))
 m.rotation.y=Math.PI/2;m.position.set(o.x+.626,.54,o.z);parent.add(m)
 let last
 return count=>{
  if(last===count)return
  last=count
  ctx.fillStyle='#091823';ctx.fillRect(0,0,512,216)
  ctx.lineWidth=6;ctx.strokeStyle='#cd9b59';ctx.strokeRect(7,7,498,202)
  ctx.textAlign='center';ctx.font='bold 46px Jost, sans-serif';ctx.fillStyle='#f1c079'
  ctx.fillText(o.name.toUpperCase(),256,62,470)
  ctx.font='bold 126px Jost, sans-serif';ctx.fillStyle='#fff4da';ctx.fillText(String(count),256,184,470)
  map.needsUpdate=true
 }
}
// A single fixed nameplate strip on the shelf, redrawn only when the
// contents change. Models belong to the room and are disposed with it.
function buildShelf(w){
 const c=canvas(256*swordSlots.length,72),ctx=c.getContext('2d'),map=canvasTex(c)
 const plate=new T.Mesh(new T.PlaneGeometry(.56*swordSlots.length,.1575),new T.MeshBasicMaterial({map}))
 plate.position.set(3.51,1.614,-5.4);w.root.add(plate)
 w.swords=[]
 w.refreshShelf=shelf=>{
  for(const {slot,x,y,z} of swordSlots){
   const old=w.swords[slot],b=shelf[slot]
   if(old!==undefined&&old?.rank===b?.rank&&old?.grade===b?.grade)continue
   if(old)dispose(old.model)
   w.swords[slot]=null
   if(b){
    const model=tool(w.root,'sword',b.rank,true)
    model.rotation.z=Math.PI;model.position.set(x,y,z)
    w.swords[slot]={rank:b.rank,grade:b.grade,model}
   }
   const u=slot*256
   ctx.fillStyle='#201710';ctx.fillRect(u,0,256,72)
   ctx.lineWidth=3;ctx.strokeStyle=b?'#e5b463':'#8a6031';ctx.strokeRect(u+5,5,246,62)
   ctx.textAlign='center';ctx.font='bold 31px Jost, sans-serif'
   ctx.fillStyle=b?'#fff0c2':'#d7ac6f'
   ctx.fillText(b?b.grade+' · '+(b.rank+1):'Sword '+(slot+1),u+128,46,222)
   map.needsUpdate=true
  }
 }
}
export function build(scene,g){
 const cave=g.floor>0,rng=random(cave?g.run.seed+112*g.floor:18)
 let w={root:group(scene),fires:[],particles:[],rng,targets:[],stage:-1,blade:null,flashes:[]}
 const gates={type:'gate',name:'The gate',x:0,y:1.65,z:-5.5}
 w.targets=cave?[...g.foes,...g.seams,gates]:smith.map(([type,name,x,y,z])=>({type,name,x,y,z}))
 const lights=cave?[cold(0,3.86,-2,7),cold(0,2,-5.49),warm(-1.79,2,-5.25),warm(1.79,2,-5.25),
  warm(-4.26,2.1,3.57),warm(4.26,2.1,3.57),warm(-4.28,2.1,-3.92),warm(4.28,2.1,-3.92),[0,3,3.3,5,1,.81,.56],
  ...g.seams.map(o=>o.rare?cold(o.x,1.18,o.z,3):warm(o.x,1.3,o.z,3.6))]:
  [[-2.22,1.63,-2,4.6,2.18,.93,.19],warm(-2.76,2.68,1,4.61),warm(2.7,2.72,1,4.72),warm(3.6,1.6,2.42,4),
  warm(3.51,2.19,-4.36,2.9),cold(.4,2.08,-5.52),cold(4.83,2.5,-1.35),cold(-4.83,2.5,1.35),[0,3.46,-.79,5.6,.86,.85,.9]]
 if(g.floor===2)lights.push(warm(-2,3,-1,5),warm(2,3,-1,5))
 if(g.floor===3)lights.push([-3,3.1,-2,8,.17,.26,1.71],[3,2,1,7,.75,.28,1.42])
 if(g.floor>=4)lights.push(warm(0,4.5,-4,9),warm(-4,.63,.3,6),warm(4,.63,.3,6))
 const s=new Shape(lights,w.targets.filter(o=>o.type!=='foe').map(o=>[o.x,o.z,1.22]),rng)
 scene.background=new T.Color(!cave?0x38252a:g.floor>=4?0x441e25:0x0d2636)
 scene.fog=new T.Fog(scene.background,3.25,cave?13.7:15)
 floor(s,rng,!cave)
 if(cave)cavern(w,s,g);else{smithy(w,s,g);buildShelf(w)}
 s.mesh(w.root).userData.backdrop=true
 for(let o of w.targets){
  o.y??=o.type==='foe'?o.model.size*.88:.934
  o.tag=label(w.root,o.name)
  if(binFields[o.type])o.paintCount=binPlaque(w.root,o)
  o.labelHeight=o.type==='foe'?o.model.size*1.63:o.type==='ore'?1.62:o.type==='gate'?2.21:o.type==='anvil'?1.37:o.type==='stone'?1.71:o.y+.48
  o.tag.position.set(o.x,o.labelHeight,o.z)
  o.tag.visible=false
 }
 // Stage 2: the smithy's physical items — the workpiece and the two
 // tools as real world objects. main.js poses them every frame from the
 // game state (in a hand, in the tongs, resting at a station or on the
 // floor); the cave has none of this, its hands stay glued as before.
 if(!cave){
  w.piece=group(w.root)
  // Stage 5: the items are built wearing their ladder rungs — the
  // hammer and tongs heads in the rung's metal (the hammer's head a
  // touch bigger per rung), the bellows grown and re-dyed to its own.
  // refreshTools re-dresses them the same way when a rung is bought.
  w.hammerItem=tool(w.root,'hammer',0,true,tierMat(g.p.tiers.hammer),HAMMER_SCALE[g.p.tiers.hammer-1])
  w.tongsItem=tool(w.root,'tongs',0,true,tierMat(g.p.tiers.tongs))
  w.toolKey=g.p.tiers.hammer+'/'+g.p.tiers.tongs+'/'+g.p.tiers.bellows
  // Stage 3: the bellows — a physical station standing east of the
  // forge, worked by its handle. The frame, lower board and nozzle are
  // one static shape; the leather bag squashes and the top board rides
  // a hinge at its forge-side edge, both posed from w.stroke (0–1) by
  // animate(). w.bellowsHandle marks the grip point of the handle —
  // main.js measures hands against it. Same item-group treatment as
  // the tools: a handful of meshes, no new draw-call class.
  w.bellows=group(w.root,-1.15,0,-2.78)
  w.bellows.scale.setScalar(BELLOWS_SCALE[g.p.tiers.bellows-1])
  const bs=new Shape()
  bs.box(0,.03,0,.72,.06,.56,0x57616e)
  for(let j of [-1,1]){bs.box(j*.27,.52,0,.08,1.04,.42,0x77412f);bs.box(0,.99,j*.19,.62,.05,.06,0x77412f)}
  bs.box(0,1.045,0,.62,.05,.42,0x573023)
  bs.rod(V(-.29,1.07,0),V(-.86,1.03,0),.05,.026,0x394557,7)
  bs.mesh(w.bellows)
  w.bellowsBag=group(w.bellows,0,1.07,0)
  const bag=new Shape();bag.box(0,.055,0,.54,.12,.35,BELLOWS_SKIN[g.p.tiers.bellows-1],0,.03);w.bellowsBagMesh=bag.mesh(w.bellowsBag)
  w.bellowsTop=group(w.bellows,0,1.175,-.21)
  const top=new Shape()
  top.box(0,.026,.21,.62,.052,.42,0x77412f,0,.012)
  top.rod(V(0,.055,.4),V(0,.055,.8),.03,.03,0x573023,7)
  top.rock(0,.055,.82,.045,.045,.045,0xd59948)
  top.mesh(w.bellowsTop)
  w.bellowsHandle=group(w.bellowsTop,0,.055,.76)
  w.stroke=0;w.wheelWork=false
 }
 // Ambient dust, sparks and impacts share a small mesh pool.
 w.pool=[]
 const geom=new Shape().rock(0,0,0,1,1,1,0xffffff,0,true)
 for(let i=0;i<58;i++){
  const m=geom.mesh(w.root);m.visible=false;w.pool.push(m)
 }
 w.idx=0
 w.emit=(x,y,z,c,n=12,steam=false)=>{
  for(let i=0;i<n;i++){
   const m=w.pool[w.idx++%w.pool.length],q=Math.random
   m.visible=true;m.position.set(x+(steam?(q()-.5)*.643:0),y,z+(steam?(q()-.5)*.234:0));m.material.color.set(c)
   m.vel=V((q()-.5)*(steam?.46:2.56),steam?.62+q():q()*2.71,(q()-.5)*(steam?.43:2.45))
   m.life=steam?.84+.43*q():q()*.47+.2;
   if(m.material.transparent!==steam){m.material.transparent=steam;m.material.depthWrite=!steam;m.material.needsUpdate=true}
   m.material.opacity=steam?.27:1;m.steam=steam;m.scale.setScalar(steam?.036:.004+.013*q())
  }
 }
 w.free=()=>dispose(w.root)
 refreshPiece(w,g)
 return w
}
// Stage 6: the backpack panel painter — FORGEBOUND's drawPackPanel
// in Emberdelve's keyed-label idiom. The grid painted here and the
// anchors in build() come from the same numbers (centres at
// 120/256/392 × 134/270/406 on the 512×592 canvas, 800 px per
// metre), so the slot a player sees is the slot the hover test
// measures. Repaints only when page, hover, contents or gold move.
// Stage 6: the physical backpack — Emberdelve's own pack, built
// exactly as it was when it lived on its smithy stand: a leather
// bag in the item-group idiom, with FORGEBOUND's panel on its front
// face (a canvas board, 512×592, painting the 3×3 slot grid of the
// current page, the coin counter at the top right and the page
// arrows along the bottom; nine slot anchors sit exactly on the
// painted slots). Stage 8 changes only its CARRIAGE: the pack is
// built ONCE, outside the rooms, and main.js poses it — hanging on
// its smithy hook, worn on the player's back, or held swung round
// in front — in the smithy and down the mine alike.
export function buildPack(scene){
 const w={packMinis:{},packPage:0,packHover:-1,packKey:''}
 w.packGroup=group(scene,-2.9,.59,3.4);w.packGroup.rotation.y=.35
 const pk=new Shape()
 pk.box(0,.25,0,.46,.52,.2,0x593226,0,.03)
 pk.box(0,.47,0,.48,.1,.2,0x77412f,0,.02)
 for(let j of [-1,1]){pk.box(j*.15,.25,-.115,.07,.44,.02,0x77412f);pk.rock(j*.15,.44,-.12,.035,.035,.02,0xd59948)}
 pk.mesh(w.packGroup)
 w.packPanel=group(w.packGroup,0,.3,.12)
 const pc=canvas(512,592),pctx=pc.getContext('2d'),ptex=canvasTex(pc)
 const pgeo=new T.PlaneGeometry(.64,.74);pgeo.computeBoundingSphere()
 const pmesh=new T.Mesh(pgeo,new T.MeshBasicMaterial({map:ptex,fog:false}))
 w.packPanel.add(pmesh);w.packCtx=pctx;w.packTex=ptex
 w.packAnchors=[]
 for(let i=0;i<9;i++){
  const a=group(w.packPanel,(i%3-1)*.17,.2025-Math.floor(i/3)*.17,.055)
  w.packAnchors.push(a)
 }
 w.packArrowL=group(w.packPanel,-.2,-.315,.03)
 w.packArrowR=group(w.packPanel,.2,-.315,.03)
 return w
}
export function paintPack(w,g){
 if(!w.packCtx)return
 const page=w.packPage||0,hover=w.packHover??-1
 const sig=g.p.pack.map(d=>d?d.k+(d.grade||'')+(d.rank??'')+(d.n??'')+(d.k==='piece'?g.p.stage:''):'.').join(',')
 const key=page+'|'+hover+'|'+g.p.gold+'|'+sig
 if(w.packKey===key)return
 w.packKey=key
 const c=w.packCtx
 c.fillStyle='#241a10';c.fillRect(0,0,512,592)
 c.strokeStyle='#876a41';c.lineWidth=6;c.strokeRect(6,6,500,580)
 c.fillStyle='#ffe7ad';c.font='bold 30px Jost, sans-serif';c.textAlign='left';c.textBaseline='middle'
 c.fillText('BACKPACK',28,36)
 c.textAlign='right';c.fillStyle='#ffcd68';c.fillText('● '+g.p.gold,484,36)
 c.textAlign='center'
 const icon={hammer:'H',tongs:'T',piece:'P',blade:'B',ore:'◆',coal:'C'},label={hammer:'Hammer',tongs:'Tongs',piece:'Workpiece'}
 for(let s=0;s<9;s++){
  const idx=page*9+s,cx=120+(s%3)*136,cy=134+Math.floor(s/3)*136,d=g.p.pack[idx]
  const lit=idx===hover
  c.fillStyle=d?'#33270f':'#17110a';c.fillRect(cx-60,cy-60,120,120)
  c.strokeStyle=lit?'#ffd590':d?'#c9a24d':'#4a3a20';c.lineWidth=lit?8:3;c.strokeRect(cx-60,cy-60,120,120)
  if(d){
   c.fillStyle='#ffe7ad';c.font='bold 52px Jost, sans-serif'
   c.fillText(d.k==='blade'?d.grade[0]:icon[d.k],cx,cy-8)
   c.font='20px Jost, sans-serif';c.fillStyle='#d7c9a3'
   c.fillText(d.k==='blade'?swordName(d):d.k==='ore'?(d.rare?'Azurite ×'+d.n:'Iron ×'+d.n):d.k==='coal'?'Coal ×'+d.n:label[d.k],cx,cy+36)
  }
 }
 c.fillStyle='#ffe7ad';c.font='bold 34px Jost, sans-serif'
 c.fillText('◀',88,540);c.fillText('▶',424,540)
 c.font='24px Jost, sans-serif';c.fillStyle='#d7c9a3'
 c.fillText('Page '+(page+1)+' of 3',256,540)
 w.packTex.needsUpdate=true
 function swordName(d){return 'Blade · '+(d.rank+1)}
}
export function refreshTools(w,g){
 // Stage 5: buying a rung re-dresses the one tool that exists — the
 // hammer and tongs items are rebuilt in the new rung's metal (the
 // hammer's head scaled), the bellows grows to its rung's size and
 // its leather bag is rebuilt in the rung's dye. The single-instance
 // rule made visible: the item in your hand or at its rest spot is
 // the same group before and after, only its dressing changes.
 // Keyed exactly like refreshPiece — a purchase is the only thing
 // that moves the key, so this costs nothing per frame, and the
 // baked one-draw-call rooms are never touched.
 if(g.floor||!w.hammerItem)return
 const key=g.p.tiers.hammer+'/'+g.p.tiers.tongs+'/'+g.p.tiers.bellows
 if(w.toolKey===key)return
 w.toolKey=key
 dispose(w.hammerItem);w.hammerItem=tool(w.root,'hammer',0,true,tierMat(g.p.tiers.hammer),HAMMER_SCALE[g.p.tiers.hammer-1])
 dispose(w.tongsItem);w.tongsItem=tool(w.root,'tongs',0,true,tierMat(g.p.tiers.tongs))
 if(w.bellows){
  w.bellows.scale.setScalar(BELLOWS_SCALE[g.p.tiers.bellows-1])
  if(w.bellowsBagMesh){
   dispose(w.bellowsBagMesh)
   const bag=new Shape();bag.box(0,.055,0,.54,.12,.35,BELLOWS_SKIN[g.p.tiers.bellows-1],0,.03);w.bellowsBagMesh=bag.mesh(w.bellowsBag)
  }
 }
}
export function refreshPiece(w,g){
 // The rebuild key includes temperature/grind buckets so the piece visibly
 // cools, heats and sharpens as those numbers move, not only on stage steps.
 // Stage 4 adds the bin stocks: the ore and coal piles (and only they)
 // answer to iron/coal, so a take, a deposit, a banking or a shop purchase
 // repaints the piles the frame the count changes — and never otherwise.
 // Stage 8 adds the third bin: the azurite pile answers to crystal,
 // the field the azurite bin's count has always been.
 const key=g.p.stage+'/'+g.p.n+'/'+Math.round(g.p.grind)+'/'+Math.round(g.p.temp/12)+'/'+g.p.iron+'/'+g.p.coal+'/'+g.p.crystal
 if(g.floor||w.key===key||!w.piece)return
 w.key=key;w.stage=g.p.stage;w.count=g.p.n
 for(const o of w.targets)if(o.paintCount)o.paintCount(g.p[binFields[o.type]])
 w.bin.visible=g.p.iron>0;w.bin.scale.setScalar(clamp(.63+g.p.iron*.093,.65,1))
 if(w.coalBin){w.coalBin.visible=g.p.coal>0;w.coalBin.scale.setScalar(clamp(.63+g.p.coal*.06,.65,1))}
 if(w.azBin){w.azBin.visible=g.p.crystal>0;w.azBin.scale.setScalar(clamp(.63+g.p.crystal*.06,.65,1))}
 if(w.blade){dispose(w.blade);w.blade=null}
 // Stage 2: the piece is drawn around its own group origin — main.js
 // poses the group (forge mouth, anvil face, a hand, the tongs' tips,
 // the floor where it was set down). Same shapes Stage 1 drew at the
 // stations, plus the two it could not show: the cold billet in hand
 // (stage 1) and the carried billet on its way to the anvil (stage 4).
 const s=new Shape(),k=w.stage,hot=g.p.temp>=28
 if(k===1)s.box(0,0,0,.63,.127,.16,0x87959e,0,.021)
 else if(k===2||k===3)s.box(0,0,0,.63,.127,.16,k===3?0xffe178:0xf57726,0,.021,true)
 else if(k===4)s.box(0,0,0,.63,.127,.16,hot?0xf57726:0x87959e,0,.021,hot)
 else if(k===5||k===6){
  const u=k===6?1:w.count/g.hits
  const length=.28+.63*u
  s.box(0,0,0,length,.119-.073*u,.134-.06*u,hot?0xff9020:0x87959e,0,.025,hot)
  s.rod(V(-length/2,0,0),V(-length/2-.147*u,0,0),.058,.009,0xffc644,5,true)
  s.box(0,.065-.035*u,0,length*.83,.008,.033,0xffdd74,0,0,true)
 }else if(k===7){
  s.box(0,0,0,.91,.1,.12,0x87959e,0,.025)
  s.box(0,.055,0,.72,.012,.03,0xdfe9ee,0,0,true)
 }else if(k===8){
  // On the stone the edge visibly tapers as sharpness accrues: the bright
  // edge strip thins toward a hairline as grind climbs to 100.
  const u=g.p.grind/100,edge=Math.max(.004,.03*(1-u*.85))
  s.box(0,0,0,.91,.1,.12,0x87959e,-.5,.025)
  s.box(-.03,-.055,-.045,.8,.05-u*.028,.012+edge,0xdfe9ee,-.5,0,true)
 }else return
 w.blade=s.mesh(w.piece)
}
export function animate(w,g,t,dt,eye,selected){
 for(let {f,spark,x,y,z} of w.fires){
  let k=1+.124*Math.sin(t*16+x)+.099*Math.sin(t*24+z)
  f.scale.y=k;f.rotation.y=t*.79+x;spark.material.opacity=(g.floor?.82:.45)*k
  if(Math.random()<dt*.91)w.emit(x,y+.28,z,0xffca53,1)
 }
 for(let m of w.pool)if(m.visible){
  m.position.addScaledVector(m.vel,dt);m.vel.y-=dt*(m.steam?.15:5.4)
  if(m.steam){m.material.opacity=m.life*.27;m.scale.multiplyScalar(1+dt*1.64);m.material.color.setRGB(.43+m.life*.26,.59+m.life*.31,.79+m.life*.21)}
  else m.scale.y=.027;m.rotation.z=-m.vel.x*.72
  m.life-=dt;if(m.life<=0)m.visible=false
 }
 // Stage 3: the wheel spins when it is worked — main.js raises
 // w.wheelWork while a carried blade is in contact, and the wheel
 // spins up fast and coasts back down to its idle creep when the
 // blade leaves. (Stage 2 spun it on the stage number alone.)
 if(w.wheel){
  w.wheelSpin=w.wheelWork?Math.min(5.4,(w.wheelSpin??.23)+dt*7):Math.max(.23,(w.wheelSpin??.23)-dt*3)
  w.wheel.rotation.x-=dt*w.wheelSpin
 }
 // The bellows pose follows the stroke main.js measured (a held
 // handle's travel, or a flat click's pulse): the top board closes on
 // its hinge and the leather bag squashes as the stroke deepens.
 if(w.bellowsTop){
  const st=w.stroke||0
  w.bellowsTop.rotation.x=st*.28
  if(w.bellowsBag)w.bellowsBag.scale.y=1-st*.45
 }
 for(let o of w.targets){
  let m=o.tag
  const d=Math.hypot(o.x-eye.x,o.z-eye.z)
  if(o.type==='foe')animateGoblin(o,t)
  if(o.type==='ore'){o.model.visible=o.hp>0;o.model.scale.setScalar(.78+o.hp*.22/o.max)}
  m.visible=o.hp!==0&&d>.36&&(o.type!=="ore"||d<5.45||o===selected||o.hp<o.max)
  if(!m.visible)continue
  let size=clamp(d*.314,.484,2.41)
  if(o.type==='foe')size*=1.18
  m.scale.set(size,size*.218,1)
  m.position.set(o.x,o.labelHeight+(o.type==='ore'?.025*Math.sin(2*t):0),o.z)
  let goal=o.type===g.nextStation&&!g.floor&&(g.p.stage||g.stock)||o.type==='gate'&&(g.floor?g.complete:!g.stock&&!g.p.stage)
  let title=o.wind>0?'Guard!':o.stun>0?'Stunned':o.type==='gate'&&g.floor&&g.complete?(g.won?'Victory':'Leave or delve'):o.name
  // Stage 4: the bins wear their counts, FORGEBOUND-style — the number is
  // part of the label's text, and label paint is keyed, so a bin's board
  // repaints only on the frame its stock actually changes.
  if(o.paintCount)title=o.name+' · '+g.p[binFields[o.type]]
  else if(o.type==='stand')title=g.p.gear.shield==='stand'?'Shield stand · shield home':'Shield stand'
  else if(o.type==='orders')title=g.p.order?'Orders · '+g.p.order.have+' / '+g.p.order.need+' delivered':'Order board' // Stage 6: the board wears the live order, like the bins wear their counts
  // Station bars in the same label idiom: cook % at the forge and sharpness %
  // at the stone, both with the 70–80 green band marked on the track.
  let prog=o.max?o.hp/o.max:null,danger=!!o.wind,band=false
  if(!g.floor&&o.type==='forge'&&g.p.stage===2){prog=g.p.cook/100;danger=g.p.cook>80;band=true}
  else if(!g.floor&&o.type==='stone'&&g.p.stage===8){prog=g.p.grind/100;danger=g.p.grind>80;band=true}
  else if(!g.floor&&o.type==='anvil'&&g.p.stage===5){prog=g.p.n/g.hits;danger=g.p.temp<28}
  else if(!g.floor&&o.type==='water'&&g.p.stage===7){prog=g.p.temp/100;danger=g.p.temp<45||g.p.temp>70}
  m.paint(title,!!goal||selected===o,prog,danger,band)
 }
}
