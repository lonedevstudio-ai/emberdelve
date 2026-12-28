import * as T from './three.module.min.js'
import {Game,CAVE_ENTRY_Z,zones,supplies,ladders,ladderBlurb,HAMMER_SCALE,TONGS_REACH,POS_KEYS,POS_LABEL} from './game.js'
import {readSlot,writeSlot,readMeta,writeMeta,setSlotName,slotName,slotSummary,mostRecent,migrateLegacy,confirmTap,LEGACY_KEY} from './slots.js'
import {listen,fx} from './sound.js'
import {group,V,clamp,dispose} from './draw.js'
import {build,buildPack,refreshPiece,refreshTools,animate,paintPack,inTrough,onWheel,TROUGH_C,WHEEL_C} from './world.js'
import {tool,tierMat,lump} from './models.js'
import {makeArms,blockTest} from './arms.js'
import {Software} from './software.js'
import {swordSlots} from './scenery.js'
import {makeXR,handSettings,applyHandPose} from './vr.js'
import {releaseBody,advanceFall,canStand} from './physics.js'
const $=s=>document.getElementById(s)
const pi=Math.PI,el=$('world'),touch=matchMedia('(pointer: coarse)').matches
// Stage 6: three save slots (slots.js holds the rules; this is the
// localStorage-backed store it runs against). The old single
// profile migrates into Slot 1 at first boot; autosave writes the
// active slot, stamps the meta, and mirrors the legacy key so
// nothing outside the slots can lose the profile.
let persistent=true
const store={
 get:k=>{try{return localStorage.getItem(k)}catch{return null}},
 set:(k,v)=>{try{localStorage.setItem(k,v)}catch{persistent=false}},
 del:k=>{try{localStorage.removeItem(k)}catch{}}
}
migrateLegacy(store)
let meta=readMeta(store)
let activeSlot=readSlot(store,meta.active)?meta.active:(mostRecent(store)||1)
let lastData=readSlot(store,activeSlot)||{}
let g=new Game(lastData.p)
const snapAngles=[15,30,45,60,90],turnSpeeds=[45,60,90,120,150]
function preferences(data){
 const p={sound:true,music:true,seated:false,...data}
 p.handPose=handSettings(p.handPose)
 p.smooth=p.smooth===true;p.indexHold=p.indexHold===true
 if(!snapAngles.includes(p.snapAngle))p.snapAngle=30
 if(!turnSpeeds.includes(p.turnSpeed))p.turnSpeed=90
 return p
}
const prefs=preferences(lastData.prefs)
function save(){
 writeSlot(store,activeSlot,{p:g.p,prefs})
 meta.active=activeSlot;writeMeta(store,meta)
 store.set(LEGACY_KEY,JSON.stringify({p:g.p,prefs}))
}
g.changed=save
const scene=new T.Scene(),cam=new T.PerspectiveCamera(68,1,.04,52),rig=group(scene)
rig.add(cam)
const right=group(cam),left=group(cam),eye=V(),look=V(),aimRay=new T.Raycaster(),mouse=new T.Vector2()
let renderer,xr,room,playing=false,vr=false,menu=null,held=null,offhand=null,weapon='sword',toolId=''
let yaw=0,pitch=0,t=0,last=0,cd=0,attack=0,guard=false,parry=0,hitFade=0,warn=0,step=0
let selected=null,noticeTime=0,walk=null,idle=true,pressed={},drag=null,joy={x:0,z:0},autoEnd=false
let xrSupported=null,busy=false
// Stage 2 physical items (smithy): item targets for the flat ray, where
// each tool was last set down, contact-poll timers, and the station
// geometry the hands work against. Hand indices match game.js (0 left,
// 1 right); flat play uses hand 0 as its one virtual hand.
let grips={},itemTargets=[],toolRest=null,grindCd=0,dipCd=0,hotCd=0,piecePrev=V(),pieceVel=0
// Stage 3: the bellows handle hold (a main.js fixture state, like
// FORGEBOUND's — the bellows is furniture, not a game.js hand item):
// which hand is locked on, the height it grabbed at, and the stroke
// latch (a full push down is one pump; the handle must come back up
// before the next). pumpT drives the flat click's squeeze animation.
let bellowsHand=-1,bellowsGrabY=0,bellowsLatch=false,pumpT=-1
// The backpack stays in its hand through pause. Arrow touches are
// latched so holding a finger on the button only advances one page.
let packHeldBy=-1,arrowLatch=0,pack=null
// World items follow the VR grip poses or the flat hand anchors.
let armsRig=null,gearSword=null,gearShield=null,gearPick=null,gearKey=null,lumps=[],vrGrip=[false,false],shieldRaiseT=-9,shieldWasRaised=false
const headProxy={position:V(),quaternion:new T.Quaternion()},gripProxy=[{position:V(),quaternion:new T.Quaternion()},{position:V(),quaternion:new T.Quaternion()}]
const HOOK_P=V(-2.9,.59,3.4),STAND_P=V(-4.55,1.05,-1.2)
const PACK_HOLD_P=V(0,-.05,-.15),PACK_HOLD_Q=new T.Quaternion().setFromEuler(new T.Euler(-.45,0,0)) // FORGEBOUND's held pose: a hand's length in front of the grip, tipped up, slot face toward the player
const FORGE_C=V(-2.28,1.14,-2.67),ANVIL_C=V(-.28,1,-1.38),BIN_C=V(-3.65,.85,-.25),COALBIN_C=V(-3.65,.85,1.3),AZBIN_C=V(-3.65,.85,2.85)
const PIECE_FORGE=V(-2.28,1.26,-2.31),PIECE_ANVIL=V(-.28,1.07,-1.38)
const HOME_HAMMER={p:V(-.98,.07,-1.38),e:new T.Euler(0,.7,pi/2)},HOME_TONGS={p:V(-1.5,1.13,-2.02),e:new T.Euler(-pi/2,0,pi)}
const stat=(id,s)=>{if($(id).textContent!==String(s))$(id).textContent=s}
function notify(m,d=1.65){noticeTime=d;stat('toast',m)}
function buzz(str=.56,time=55,h='right'){if(vr)xr.pulse(h,str,time)}
function capture(){
 cam.getWorldPosition(eye);cam.getWorldDirection(look)
}
function dist(o){return Math.hypot(eye.x-o.x,eye.z-o.z)}
function setGuard(b){
 // Stage 8: guarding is raising the DRAWN shield — with no shield
 // in a hand there is nothing to guard with, on any input path.
 if(b&&g.floor&&handOfGear('shield')<0)b=false
 if(b&&!guard&&g.floor){fx('guard',-.5,.6);parry=.39}
 guard=b
}
function clearInput(){pressed={};drag=null;joy={x:0,z:0};setGuard(false);walk=null;$('stick').firstChild.style.transform=''}
function showMenu(kicker,title,text,items,back=hideMenu,handDraft=null){
 clearInput()
 menu={kicker,title,text,items,back,handDraft}
 if(vr){xr.setMenu(menu);return}
 $('layer').hidden=false;$('close').hidden=!back
 stat('kicker',kicker);stat('heading',title);stat('detail',text)
 const area=$('choices');area.replaceChildren()
 for(let i of items){
  let b=document.createElement('button');b.className=i.main?'accent':'';b.disabled=!!i.disabled
  const name=document.createElement('span');name.textContent=i.label
  if(i.desc){let small=document.createElement('small');small.textContent=i.desc;name.append(small)}
  b.append(name)
  if(i.price){let price=document.createElement('strong');price.textContent=i.price;b.append(price)}
  b.onclick=()=>{fx('ui');i.fn()};area.append(b)
 }
 $('panel').scrollTop=0
}
function hideMenu(){menu=null;$('layer').hidden=true;if(vr)xr.setMenu(null);last=0}
function back(){if(menu?.back)menu.back()}
const option=(label,fn,main=false,desc,price,disabled)=>({label,fn,main,desc,price,disabled})
const resume=option('Resume',hideMenu,true)
function guide(i=0){
 let pages=[
  ['Into the hollows','Defeat the goblins and mine the orange veins for iron. Blue veins hold azurite for advanced blades. At each gate, return to the smithy or take a relic and go deeper. Falling costs everything in your pack. Banked loot and gear stay safe.'],
  ['Quest controls','Left stick to move, click while moving to sprint. Right stick to turn, click to crouch or stand. Settings lets you choose snap or smooth turning and which button holds items. B or Y pauses and resumes. Aim and use either index trigger on menus. Hold the side grip to carry an item and release to let go. Use the index trigger for tongs, the shop and gates. Choosing index hold swaps these two buttons during play. Swing to strike. Raise the shield to block. Reach to your hips for sword and shield, or a shoulder for your pick. Feel a pulse at a free hip for the sword or a shoulder for the pick. Release there to stow. Elsewhere they fall. Grab the handle to recover them. A or X opens the smithy shop.'],
  ['Sword shelf','Beside the mine gate are five empty sword slots. Release a forged sword with its handle over a slot to leave it there. Hold the handle to take it back. A sword on your hip trades places with the one you take. On screen, click a slot to store or take a sword. Store your current sword before forging its replacement to keep both. Each blade keeps its rank and grade.'],
  ['Screen controls',touch?'Drag to look. Move with the left pad. Tap a target to approach and strike. Use the tool button to draw or stow your sword, Q for the pick, and hold Guard with your shield drawn to block.':'Move with WASD. Drag to look or use the arrow keys. Click a target to approach and strike. E or Space uses the highlighted action. The tool button draws or stows your sword; Q draws or stows the pick on your shoulder. Hold right click or Shift to guard — with your shield drawn. Esc pauses.'],
  ['The smithy','Your hands are real here: squeeze a grip to grab, let go to set things down. The ore, coal and azurite bins hold real, finite stock — their labels show the count, and what you mine only reaches them by banking at the gate. Take a blade’s worth of ore from the ore bin and carry it to the forge; one coal turns it into an ingot when you set it in. Take one blue crystal from the azurite bin and release it back there. Keep it in the bin for advanced recipes. Grip coal to carry it, release over the coal bin to return it or at the forge to fuel the next blade. Otherwise the forge draws fuel automatically. Changed your mind before it is loaded? Let go of the ore at the bin and the recipe goes back into stock. Run a bin dry and there is no smithing until you mine. The forge only heats while you work the bellows beside it: grip the handle and pump — push down, pull up — or it just breathes on the embers. Glowing metal is tong work: grip the tongs, then hold the trigger closed on the metal to clamp it; let the trigger go to set it down. Take the ingot out in the green band, 70–80%: too early is undercooked, too long scorches, and 100% is scrap. Carry it to the anvil, take up the hammer and strike while it glows — cold hits do nothing, so reheat at the forge. Lower the blade right into the trough water at mid-heat, then hold the edge on the stone — it spins up under the blade — and stop in the green again: over-grinding breaks the blade. Cook, quench, hot hits and edge all set the grade — Rough, Fine or Masterwork — and the grade changes the blade’s damage. On a screen: click things to take, carry and use them.'],
  ['Survive the deep','Watch for Guard! above a goblin. Raise your drawn shield into the blow itself to block it — the faster it meets the blow, the longer the goblin is stunned — then counter for bonus damage. Defeat Grimjaw on depth five for a bounty. Visit the striped shop in the smithy to spend your gold.'],
  ['The pack, orders & slots','Your backpack hangs on a hook in the south-west of the smithy. Take it down and put it on by hand before you descend — whatever you carry through the gate is what you have down there; nothing is equipped for you. Reach over a shoulder and squeeze the grip to swing the pack round: hover a held item over a lit slot and let go to store it, grip a filled slot to take the item back, touch the arrows to turn its three pages. A tool stowed on one shoulder means the pack works from the other; with no tool stowed, either shoulder works. Down the mine the worn pack is your run pack made physical: broken veins drop lumps — pick them up with a grip at the piece and store them by hand. Banking at the gate empties the pack into the bins; falling loses what the run holds. At home, hang the pack back on its hook by hand whenever you like — what is in it stays in it. The order board by the gate pays gold for EXTRA blades: set “Forging for: the order board” there, forge as usual, and the blade goes to your ready stock instead of your back; deliver when it fits the order. Orders are never required. Three save slots live on the title screen and in the pause menu — rename them, and a new game over an old save always asks twice. Pause and choose Set item positions to adjust each VR hand. In the smithy you can also choose a pairing and grab the tool to teach its grip.']
 ]
 const exit=playing?pause:hideMenu
 const lastPage=pages.length-1
 let opts=[option(i===lastPage?'Done':'Next',i===lastPage?exit:()=>guide(i+1),true)]
 if(i>0)opts.push(option('Previous',()=>guide(i-1)))
 if(i!==lastPage)opts.push(option('Close guide',exit))
 showMenu('Field guide   ·   '+(i+1)+' / '+pages.length,...pages[i],opts,exit)
}
function audioSettings(){
 $('mute').setAttribute('aria-label',prefs.sound?'Mute audio':'Enable audio')
 $('mute').querySelector('use').setAttribute('href',prefs.sound?'#sound':'#quiet')
}
function toggle(key){
 prefs[key]=!prefs[key];save();audioSettings();listen(prefs)
 if(key==='seated'&&vr)xr.setHeight()
}
function settings(){
 const key=prefs.smooth?'turnSpeed':'snapAngle',choices=prefs.smooth?turnSpeeds:snapAngles
 const cycle=()=>{prefs[key]=choices[(choices.indexOf(prefs[key])+1)%choices.length];save();settings()}
 let exit=playing?pause:hideMenu
 showMenu('Options','Settings',persistent?'Gear and settings save in this browser.':'Storage unavailable. Progress lasts until you close this page.',[
  ...[['sound','Sound'],['music','Music'],['seated','Seated height in VR']].map(([key,l])=>option(l,()=>{toggle(key);settings()},false,'',prefs[key]?'On':'Off')),
  option('Turning',()=>{toggle('smooth');settings()},false,'',prefs.smooth?'Smooth':'Snap'),
  option(prefs.smooth?'Smooth speed':'Snap angle',cycle,false,'',prefs[key]+(prefs.smooth?'°/s':'°')),
  option('Hold items with',()=>{toggle('indexHold');settings()},false,prefs.indexHold?'Side grip operates tongs and gates':'Index trigger operates tongs and gates',prefs.indexHold?'Index trigger':'Side grip'),
  option('Done',exit,true)
 ],exit)
}
function pause(){
 if(!playing)return
 const r=bag()
 const stats=g.hp+' / '+g.maxHP+' HP   ·   '+(g.p.grade?g.damage+' damage   ·   '+g.blade+' '+g.p.grade:g.p.shelf.some(Boolean)?'Sword on the shelf':'No blade forged yet')
 const stock=(g.floor?'Haul':'Stock')+'   ·   '+r.iron+' iron   ·   '+r.crystal+' azurite   ·   '+r.coal+' coal   ·   '+r.gold+' gold'
 showMenu('Emberdelve   ·   Paused',g.floor?zones[g.floor-1]:'The smithy',
  [stats,stock,g.objective,!g.floor&&g.p.order&&orderText(g.p.order),g.run?.mods.length&&g.run.mods.join(', ')].filter(Boolean).join('\n'),
  [resume,...(g.floor?[option(g.complete?'Visit the gate':'Abandon run',g.complete?gate:abandon),option('Set item positions',posMenu)]:[option('Smith’s shop',shop),option('Order board',ordersMenu),option('Backpack',packMenu),option('Set item positions',posMenu),option('Enter the mine',launch,false,'','',g.p.stage!==0)]),
  option('Save slots',()=>slotsMenu(pause)),option('Field guide',()=>guide()),option('Settings',settings),option('Main menu',()=>g.run?abandon(true):quit())])
}
function abandon(title=false){
 showMenu('Leave the cave','Forfeit this haul?','All unbanked iron, azurite and gold from this run will be lost. Your equipment is safe.',
 [option('Stay in the cave',hideMenu,true),option('Forfeit haul',()=>{g.hp=0;g.returnHome();if(title)quit();else changeRoom()})],pause)
}
const recipe=()=>g.cost+' iron'+(g.needGem?' + '+g.needGem+' azurite':'')
function shop(message){
 const opts=[]
 // Stage 5: FORGEBOUND's ten-tier ladders. Each row is the one tool
 // you own — its family, its rung, its name — with the next rung's
 // price and bonus beside it. Buying climbs one rung in order and
 // re-dresses that same tool in place (world.js's refreshTools);
 // there is never a second hammer, pick, tongs, bellows or stone.
 for(let fam of ['hammer','pick','tongs','bellows','stone']){
  const L=ladders[fam],t=g.p.tiers[fam],max=t>=10,cost=max?0:L.price[t]
  opts.push(option(L.noun+'   '+t+'/10 · '+L.names[t-1],()=>{if(g.buyTier(fam)){fx('loot');buzz();shop(L.names[t]+' '+L.noun.toLowerCase()+' — rung '+(t+1)+' of 10')}},false,max?'The top of the ladder — nothing above '+L.names[9]+' '+L.noun.toLowerCase()+'.':ladderBlurb(fam,t+1),max?'Top tier':cost+' gold',max||cost>g.p.gold))
 }
 // Emberdelve's own extras keep their two ranks, as they always were.
 for(let i of [2,5]){
  const [name,desc]=supplies[i],n=g.p.up[i],cost=g.shopPrice(i)
  opts.push(option(name+'   '+['','I','II'][n],()=>{if(g.buy(i)){fx('loot');buzz();shop(name+' upgraded')}},false,desc,n===2?'Max':cost+' gold',n===2||cost>g.p.gold))
 }
 opts.push(option('Coal for the forge   ×3',()=>{if(g.buyCoal()){fx('loot');buzz();shop('Coal stocked — '+g.p.coal+' in the coal bin')}else if(g.msg){shop(g.msg);g.msg=''}},false,'Stocks the coal bin. Loading the forge draws one piece per blade. Iron veins also shake loose coal.','6 gold',g.p.gold<6))
 opts.push(option('Back to smithy',hideMenu,true))
 showMenu('Tool ladders   ·   '+g.p.gold+' gold   ·   '+g.p.coal+' coal in the bin','Smith’s shop',message||'Ten rungs per tool, bought in order — each rung re-dresses the one tool you own. Salts and mail keep their two ranks.',opts)
}
// ---- Stage 6: the order board -------------------------------------------
// Side income only: orders ask for extra blades of a rank and a
// minimum grade. Forging with the order target set sends the blade
// to the ready stock instead of equipping it; delivering here pays
// out. Nothing here is ever required for progression.
function orderText(o){return (o.need>1?o.need+' blades':'A blade')+' of rank '+(o.rank+1)+' or better'+(o.grade?', '+o.grade+' or better':'')+' — '+o.have+' / '+o.need+' delivered'}
function ordersMenu(message){
 const o=g.ensureOrder()
 const stock=g.p.stockBlades.map(b=>b.grade+' · rank '+(b.rank+1)).join(', ')||'none ready'
 showMenu('Order board   ·   '+g.p.ordersDone+' completed','Forge to order',message||orderText(o)+'\nReady blades: '+stock,[
  option(g.p.forOrder?'Forging for: the order board':'Forging for: yourself',()=>{if(g.setForgeForOrder(!g.p.forOrder)){fx('ui');ordersMenu(g.p.forOrder?'New blades now go to the ready stock — your own blade and rank are untouched':'New blades are yours again — forged, graded and equipped')}else ordersMenu('Finish the blade in hand first')},false,g.p.stage?'Unavailable mid-blade':'Tap to switch where the next finished blade goes'),
  option('Deliver ready blades',()=>{const paid=g.deliverOrder();if(paid)fx('loot');ordersMenu(g.msg)},true,'Pays each qualifying blade: Rough 30 · Fine 55 · Masterwork 95, +15 per rank — cheapest qualifying blade first'),
  option('Back to smithy',hideMenu)
 ])
 g.msg=''
}
// ---- Stage 6: the backpack panel (flat + menu access) ---------------------
// The same 27 slots the physical pack shows in VR. On a screen this
// menu is the pack: store what the hand holds, take items back out,
// and move ready blades in and out. In VR the pack itself is the
// interface (grab it off its stand) — this menu is its mirror.
function packLabel(d){
 if(!d)return ''
 if(d.k==='piece')return g.pieceName+' · stage '+g.p.stage+' of the forge'
 if(d.k==='blade')return d.grade+' blade · rank '+(d.rank+1)
 if(d.k==='ore')return (d.rare?'Azurite':'Iron')+' ×'+d.n
 if(d.k==='coal')return 'Coal ×'+d.n
 return d.k==='hammer'?'Forge hammer':'Tongs'
}
function packMenu(){
 const items=[],free=g.packFree()
 const freeHand=[0,1].find(h=>!heldItem(h))
 const busy=freeHand===undefined
 if(g.p.packLoc==='hook'){
  items.push(option('Take the backpack down and wear it',()=>{
   if(g.takePack(freeHand)&&g.wearPack())fx('guard',.2)
   packMenu()
  },false,busy?'Free a hand first':'On its hook in the south-west','',busy))
 }else if(g.p.packLoc==='back'){
  items.push(option('Hang the backpack back up',()=>{
   if(g.swingPack(freeHand,g.packSideOk(0)?0:1)&&g.hangPack())fx('guard',-.2)
   packMenu()
  },false,busy?'Free a hand first':'Everything stored stays in the pack','',busy))
 }
 for(const h of [0,1]){
  const kind=g.carrier()===h?'piece':g.p.hands[h]
  if(!['piece','hammer','tongs'].includes(kind))continue
  const label=vr?'Store '+packLabel({k:kind})+' · '+(h?'right':'left'):'Store what your hand holds'
  items.push(option(label,()=>{
   if(g.packStore(h,free)){fx('loot');syncPackVisuals();equip()}
   packMenu()
  },true,free<0?'All 27 slots are full':'Into slot '+(free+1)+' (page '+(Math.floor(free/9)+1)+')','',free<0))
 }
 if(g.p.stockBlades.length&&free>=0)items.push(option('Store a ready blade',()=>{
  if(g.packStoreBlade(free)){fx('loot');syncPackVisuals()}
  packMenu()
 },false,g.p.stockBlades.length+' ready — the most recent goes in'))
 g.p.pack.forEach((d,i)=>{
  if(!d)return
  const hot=d.k==='piece'&&g.pieceHot
  const h=hot?g.handOf('tongs'):vr?freeHand:0
  const blocked=d.k!=='blade'&&(hot?h<0:h===undefined||!g.loadoutFree(h))
  const desc=blocked?(hot?'Hold the tongs first':'Free a hand first'):'Page '+(Math.floor(i/9)+1)+' — tap to take it out'
  items.push(option('Slot '+(i+1)+' · '+packLabel(d),()=>{
   if(d.k==='blade'?g.packRetrieveBlade(i):g.packRetrieve(h,i)){
    fx('guard',.3);unstowVisual(d.k);syncPackVisuals();equip()
   }
   packMenu()
  },false,desc,'',blocked))
 })
 items.push(option('Back',hideMenu,true))
 const text={
  held:'In your hand — release it to wear it, or release it at the hook to hang it up.',
  back:'On your back — it goes down the mine with you. Store what you mine by hand.',
  hook:'On its hook in the smithy — wear it before you descend to take it with you.'
 }
 showMenu('Backpack   ·   '+g.p.pack.filter(Boolean).length+' / 27 slots','Your backpack',text[g.p.packLoc],items)
}
// ---- Stage 6: Set Item Positions ------------------------------------------
// Arm a pairing here, then grab the item the way you want to hold
// it — the grab itself teaches the position (captureTeach, on the
// grab paths below). Every later join snaps to what was taught.
// Each pairing resets on its own; the setter stays until the player
// has set everything and says to remove it.
let teachArm=null
function posMenu(status=''){
 const intro=g.floor?'Adjust your VR hands here. Teach individual tool grips back in the smithy.':'Adjust your VR hands or choose a pairing and grab the item to teach its grip. Clamp hot metal to teach Piece in Tongs.'
 const items=[option('Hand position & angles',editHands,false,'Left and right · X, Y, Z · Pitch, yaw, roll')]
 if(!g.floor){
  for(const k of POS_KEYS)items.push(option((teachArm===k?'● ':'')+POS_LABEL[k],()=>{
   teachArm=k;hideMenu();notify('Setting: '+POS_LABEL[k]+' — grab it the way you want it held',2.6)
  },false,g.p.pos[k]?'Your taught position':'Default position'))
  items.push(option('Reset taught grips',resetGrips))
 }
 items.push(option('Back',pause,true))
 showMenu('Teach the game','Set item positions',status||intro,items,pause)
}
function resetGrips(){
 showMenu('Set item positions','Reset taught grips','Choose a grip to restore its default. Your hand settings stay the same.',[
  ...POS_KEYS.map(k=>option('Reset '+POS_LABEL[k],()=>{
   if(g.resetPos(k)){if(teachArm===k)teachArm=null;resetGrips()}
  },false,g.p.pos[k]?'Back to the default':'Already the default','',!g.p.pos[k])),
  option('Back',posMenu,true)
 ],posMenu)
}
function editHands(){
 const draft=handSettings(prefs.handPose)
 const labels=['X · Left / right','Y · Down / up','Z · Forward / back','Pitch · X','Yaw · Y','Roll · Z']
 let h=1,axis=0,fine=false
 const cancel=()=>posMenu()
 const commit=()=>{
  prefs.handPose=handSettings(draft);save()
  posMenu(persistent?'Hand settings saved for this forge.':'Settings applied for this session. Browser storage is unavailable.')
 }
 function paint(){
  const pose=draft[h],linear=axis<3,step=linear?(fine?5:20):(fine?1:5)
  const fmt=(value,i)=>(value>0?'+':'')+(i<3?value/10+' cm':value+'°')
  const values=['X','Y','Z','Pitch','Yaw','Roll'].map((name,i)=>name+' '+fmt(pose[i],i))
  const adjust=delta=>{
   pose[axis]=clamp(pose[axis]+delta,linear?-150:-180,linear?150:180)
   paint()
  }
  const hand=h?'Right':'Left',limit=linear?150:180
  showMenu('Set item positions   ·   VR',hand+' hand',values.slice(0,3).join('   ·   ')+'\n'+values.slice(3).join('   ·   '),[
   option('Switch to '+(h?'left':'right')+' hand',()=>{h=1-h;paint()}),
   option('Cycle axis',()=>{axis=(axis+1)%6;paint()},false,'',labels[axis]),
   option('Step size',()=>{fine=!fine;paint()},false,'',(fine?'Fine':'Coarse')+' · '+fmt(step,axis).slice(1)),
   option('−  Decrease',()=>adjust(-step),false,'',fmt(pose[axis],axis),pose[axis]<=-limit),
   option('+  Increase',()=>adjust(step),false,'',fmt(pose[axis],axis),pose[axis]>=limit),
   option('Reset '+hand.toLowerCase()+' hand',()=>{pose.fill(0);paint()}),
   option('Save both hands',commit,true),
   option('Cancel',cancel)
  ],cancel,draft)
 }
 paint()
}
function captureTeach(key,anchor,item){
 // rel = anchorQuat⁻¹ · (itemPos − anchorPos), anchorQuat⁻¹ · itemQuat
 // — FORGEBOUND's captureRel maths, read off the live groups at the
 // grab frame, before poseItems snaps the item to the old position.
 anchor.updateWorldMatrix(true,false);item.updateWorldMatrix(true,false)
 const ap=anchor.getWorldPosition(V()),aq=anchor.getWorldQuaternion(new T.Quaternion())
 const ip=item.getWorldPosition(V()),iq=item.getWorldQuaternion(new T.Quaternion())
 const inv=aq.clone().invert()
 const p=ip.sub(ap).applyQuaternion(inv),q=inv.multiply(iq)
 if(g.teachPos(key,p.toArray(),q.toArray())){
  teachArm=null;fx('loot');notify('Saved: '+POS_LABEL[key]+' — every join uses your position now',2.4)
 }
}
function gate(){
 if(!g.floor){
   if(g.p.stage){notify('Finish the blade first');return}
   launch();return
 }
 if(!g.complete){notify('Defeat the goblins to unlock the gate');return}
 const r=g.run
 let desc=r.iron+' iron   ·   '+r.crystal+' azurite   ·   '+r.gold+' gold'
 if(!g.won&&g.seams.some(o=>o.hp))desc+='\nThere are still veins to mine in this chamber.'
 if(g.won)desc+='\nGrimjaw has fallen. Collect an extra 60 gold and 3 azurite.'
 showMenu('Depth '+g.floor+'   ·   Cleared',g.won?'Crown of the deep':'At the gate',desc,
 [option(g.won?'Claim victory':'Bank loot at the smithy',()=>home(),true),
 ...(!g.won?[option('Descend to '+zones[g.floor],relic,false,'Take a relic, recover 15 health and risk your haul.')]:[]),
 option('Keep exploring',hideMenu)])
}
function relic(){
 showMenu('Next depth   ·   '+(1+g.floor),'Choose a relic','Choose one power for the rest of this run.',
 [...g.choices().map(([name,desc,key])=>option(name,()=>{if(g.descend(key)){changeRoom();notify(name+' acquired')}},false,desc)),option('Back',gate)],gate)
}
function launch(){
 if(!g.start())return
 changeRoom()
}
function home(){
 const r=g.returnHome();changeRoom()
 fx(r.lost?'down':'loot')
 let summary=r.lost?'Your pack was lost. What the bins already held, your upgrades and your sword are safe.':r.iron+' iron   ·   '+r.crystal+' azurite   ·   '+r.gold+' gold   ·   '+(r.coal||0)+' coal banked into the bins\nThe bins now hold '+g.p.iron+' iron · '+g.p.coal+' coal.'
 showMenu('Depth '+r.depth+'   ·   '+r.kills+' slain',r.win?'Grimjaw defeated':r.lost?'Fallen in the dark':'Haul secured',summary+'\nNext blade costs '+recipe()+'.',
 [option('Enter the smithy',hideMenu,true),option('Visit the shop',()=>shop()),option('Start another run',launch)],hideMenu)
}
// ---- Stage 6: save slots — load, new game, rename -----------------------
// FORGEBOUND's flow: Continue is the most recently played slot; a
// new game over an occupied slot takes two taps (confirmTap in
// slots.js); autosave always lands in the active slot. Preferences
// are the player's, not a slot's — they carry across slots and new
// games, as FORGEBOUND carries device settings.
let slotArm=0
function loadSlot(n){
 const data=readSlot(store,n)
 if(!data)return false
 activeSlot=n;slotArm=0
 g=new Game(data.p);g.changed=save
 Object.assign(prefs,preferences(data.prefs))
 meta.active=n;writeMeta(store,meta);save()
 audioSettings();listen(prefs)
 if(playing)changeRoom()
 return true
}
function newGameSlot(n){
 activeSlot=n;slotArm=0
 g=new Game();g.changed=save
 meta.active=n;writeMeta(store,meta);save()
 if(playing)changeRoom()
}
function slotRow(n,fn){
 const s=slotSummary(store,meta,n)
 return option(slotName(meta,n)+(n===activeSlot&&playing?'   ·   playing':''),fn,false,s?s.text:'Empty — a fresh forge',s?(new Date(s.savedAt).toLocaleDateString()+' '+new Date(s.savedAt).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})):'')
}
function slotsMenu(backFn){
 const recent=mostRecent(store)
 showMenu('Save slots   ·   playing '+slotName(meta,activeSlot),'Save slots','Three forges, one anvil each. Autosave keeps the active slot; Continue picks up the most recent.',[
  ...(recent?[option('Continue — '+slotName(meta,recent),()=>{if(loadSlot(recent))hideMenu()},true,'Most recently played')]:[]),
  ...[1,2,3].map(n=>slotRow(n,()=>{
    if(readSlot(store,n)){if(loadSlot(n))hideMenu()}
    else{newGameSlot(n);hideMenu();notify('New game in '+slotName(meta,n))}
  })),
  ...[1,2,3].map(n=>option('New game in '+slotName(meta,n),()=>{
    if(!readSlot(store,n)){newGameSlot(n);hideMenu();notify('New game in '+slotName(meta,n));return}
    const c=confirmTap(slotArm,n);slotArm=c.armed
    if(c.proceed){newGameSlot(n);hideMenu();notify('New game in '+slotName(meta,n)+' — the old save is gone')}
    else slotsMenu(backFn)
  },false,slotArm===n?'Tap again to overwrite this save — this cannot be undone':'Starts fresh; an occupied slot asks twice')),
  option('Rename a slot',()=>renamePick(slotsMenu,backFn)),
  option('Back',backFn||hideMenu,true)
 ],backFn||hideMenu)
 if(slotArm)notify('Tap “New game in '+slotName(meta,slotArm)+'” again to overwrite it')
}
function renamePick(done,backFn){
 showMenu('Save slots','Rename a slot','Names are labels only — they never touch the save itself.',[
  ...[1,2,3].map(n=>option(slotName(meta,n),()=>renameSlot(n,done,backFn),false,readSlot(store,n)?slotSummary(store,meta,n).text:'Empty slot')),
  option('Back',()=>done(backFn),true)
 ],()=>done(backFn))
}
function renameSlot(n,done,backFn){
 if(!vr&&typeof prompt==='function'){
  const name=prompt('Name for '+slotName(meta,n)+' (blank clears it):',meta.names[n]||'')
  if(name!==null){setSlotName(store,n,name);meta=readMeta(store);notify(name.trim()?'Slot renamed “'+slotName(meta,n)+'”':'Name cleared — back to '+slotName(meta,n))}
  done(backFn);return
 }
 // The VR letter board: one shared destination (setSlotName) with
 // the flat prompt above. Letters append to a working string; Done
 // commits, Clear empties, Back keeps the old name.
 let text=meta.names[n]||''
 const board=()=>{
  showMenu('Naming   ·   '+slotName(meta,n),'Rename slot','Current name: '+(text||'(Slot '+n+')'),[
   ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map(ch=>option(ch,()=>{if(text.length<18)text+=ch;board()},false)),
   option('Space',()=>{if(text.length<18)text+=' ';board()}),
   option('Delete',()=>{text=text.slice(0,-1);board()}),
   option('Clear name',()=>{setSlotName(store,n,'');meta=readMeta(store);notify('Name cleared — back to Slot '+n);done(backFn)}),
   option('Done',()=>{setSlotName(store,n,text);meta=readMeta(store);notify(text.trim()?'Slot renamed “'+slotName(meta,n)+'”':'Name cleared — back to '+slotName(meta,n));done(backFn)},true),
   option('Back (keep old name)',()=>renamePick(done,backFn))
  ],()=>renamePick(done,backFn))
 }
 board()
}
// The title flow: with any save on the device, Begin/Enter VR opens
// the picker first (Continue, load, new, rename); the chosen slot
// then starts the way the button asked.
function pickStart(immersive){
 if(!mostRecent(store)){activeSlot=1;start(immersive);return}
 const go=n=>{if(readSlot(store,n))loadSlot(n);else newGameSlot(n);start(immersive)}
 showMenu('Emberdelve','Choose your forge','Continue the most recent forge, load another, or start a new game.',[
  option('Continue — '+slotName(meta,mostRecent(store)),()=>go(mostRecent(store)),true,slotSummary(store,meta,mostRecent(store)).text),
  ...[1,2,3].map(n=>slotRow(n,()=>go(n))),
  option('Rename a slot',()=>renamePick(()=>pickStart(immersive),hideMenu)),
  option('Back',hideMenu)
 ],hideMenu)
}
function quit(){
 if(!g.floor)g.tidyMaterials()
 hideMenu();playing=false;clearInput();room?.free();room=null
 if(vr){autoEnd=true;renderer.xr.getSession()?.end().catch(()=>{})}
 el.hidden=true;$('hud').hidden=true;$('title').hidden=false
 $('play').querySelector('span').textContent=mostRecent(store)?'Continue':'Enter smithy'
}
function init(){
 if(renderer)return
 armsRig=makeArms(scene) // Stage 8: the Stillwatch arms, on the scene for the whole session
 pack=buildPack(scene) // Stage 8: Emberdelve's own backpack, built once — its carriage is posed, never rebuilt per room
 let gl=el.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'high-performance',xrCompatible:true})
 if(gl){
  renderer=new T.WebGLRenderer({canvas:el,context:gl,antialias:true,alpha:false})
  xr=makeXR(renderer,rig,scene,cam,{
   mount:(side,grip)=>{grips[side]=grip;if(vr)grip.add(side==='right'?right:left)},
   toolHeld:side=>['piece','tongs'].includes(handKind(side==='left'?0:1)),seated:()=>prefs.seated,pause,close:back,move,switchTool,
   controls:()=>prefs,turned:angle=>armsRig?.turn(angle),
   pick:targetRay,aim:o=>selected=o,act:o=>use(o||focus()),
   heldItem:side=>heldItem(side==='left'?0:1),
   clamped:side=>g.p.clamp&&g.p.hands[side==='left'?0:1]==='tongs',
   grab:side=>(g.floor?caveGrip:grabWith)(side==='left'?0:1),
   release:(side,velocity)=>(g.floor?caveRelease:releaseWith)(side==='left'?0:1,velocity),
   trigger:(side,down,velocity)=>triggerWith(side==='left'?0:1,down,velocity),
   gripState:(side,down)=>{vrGrip[side==='left'?0:1]=down},
   packHeld:()=>packHeldBy>=0,swingArms,strike:swingContact,
   combat:()=>!!g.floor,
   end:()=>{
    vr=false;cam.add(left,right);cam.position.set(0,1.62,0);rig.position.y=0;cam.rotation.set(0,0,0)
    yaw=rig.rotation.y;pitch=-.16;equip(true);resize();$('hud').hidden=!playing
    if(!autoEnd&&playing)pause()
    autoEnd=false
   }
  })
  renderer.setAnimationLoop(frame)
 }else{
  renderer=new Software(el)
  const draw=ms=>{frame(ms);requestAnimationFrame(draw)}
  requestAnimationFrame(draw)
 }
 resize()
}
function resize(){
 if(!renderer||vr)return
 let w=innerWidth,h=innerHeight
 cam.aspect=w/h;cam.fov=clamp(68+(1-w/h)*31,67,93);cam.updateProjectionMatrix()
 if(xr){renderer.setPixelRatio(Math.min(devicePixelRatio,1.45));renderer.setSize(w,h,false)}
 else renderer.resize(w,h)
}
function detect(){
 if(!navigator.xr){xrSupported=false;return}
 navigator.xr.isSessionSupported('immersive-vr').then(ok=>{
  xrSupported=ok
  if(ok){$('vr').classList.add('primary');$('play').classList.remove('primary');$('vr').parentNode.prepend($('vr'))}
 }).catch(()=>{xrSupported=false})
}
function vrHelp(detail){
 showMenu('Meta Quest 3','Enter VR',detail||'Open Emberdelve in the browser on your Quest 3. Select Enter VR and allow the immersive session. Use both Touch controllers.',
 [option('Play on this screen',()=>start(false),true),option('View Quest controls',()=>guide(1)),option('Back',hideMenu)])
}
async function start(immersive){
 if(busy)return
 hideMenu();listen(prefs)
 if(immersive&&(!navigator.xr||xrSupported===false)){vrHelp();return}
 busy=true;$('loading').hidden=false
 try{
   init()
   if(immersive){
    if(!xr){vrHelp('VR needs WebGL 2. Open this game in your Quest browser to enter VR.');return}
    let session=await navigator.xr.requestSession('immersive-vr',{requiredFeatures:['local-floor'],optionalFeatures:['bounded-floor']})
    vr=true;rig.add(left,right)
    try{await renderer.xr.setSession(session)}catch(e){vr=false;cam.add(left,right);await session.end().catch(()=>{});throw e}
   }else await new Promise(res=>requestAnimationFrame(res))
   playing=true;$('title').hidden=true;el.hidden=false;$('hud').hidden=vr
   // New players need the smithy to forge and equip their first sword.
   if(!g.run&&!g.p.runs)save()
   changeRoom()
   if(vr)showMenu('Touch controllers',g.floor?'Enter the hollows':'Welcome to the smithy',
    'Move with the left stick. Turn with the right stick. Aim and pull an index trigger to select. Press B or Y to pause or resume.\n'+
    (g.floor?'Draw gear from your hips or shoulders. Swing to strike and raise your shield to block.':'Hold at the ore bin to take raw ore. Release it at the forge, then hold and pump the bellows. Find the full steps in the Field guide.'),
    [option('Begin',hideMenu,true),option('Settings',settings)])
 }catch(err){
   console.error(err)
   if(immersive)vrHelp('The browser could not start VR. Check the immersive session permission on your headset, then try Enter VR again.')
   else showMenu('Game error','Could not start',err.message,[option('Return',hideMenu)])
 }finally{$('loading').hidden=true;busy=false}
}
function changeRoom(){
 hideMenu();clearInput()
 for(const grp of Object.values(packSmithyMini))if(grp.parent!==room?.root)dispose(grp)
 packSmithyMini={};posCacheV=-1
 room?.free();room=build(scene,g);gearFalls={}
 yaw=0;pitch=g.floor?-.139:-.176
 rig.position.set(0,0,g.floor?CAVE_ENTRY_Z:4.12);rig.rotation.set(0,0,0)
 if(vr)xr.reset()
 else{cam.position.set(0,1.62,0);cam.rotation.set(pitch,0,0)}
 capture();idle=true;selected=null;noticeTime=0;stat('toast','')
 cd=attack=hitFade=warn=parry=0;equip(true)
 // Stage 2: tools start each smithy visit on their spots (a reload puts
 // them home too), and the flat ray gains the three physical items.
 toolRest={hammer:{p:HOME_HAMMER.p.clone(),q:new T.Quaternion().setFromEuler(HOME_HAMMER.e)},tongs:{p:HOME_TONGS.p.clone(),q:new T.Quaternion().setFromEuler(HOME_TONGS.e)}}
 bellowsHand=-1;pumpT=-1
 // Stage 8: the loadout crosses the gate untouched — hands, hips,
 // shoulder and the pack's carriage are exactly what they were on
 // the other side. A pack caught mid-swing by the room change
 // settles onto the back (it was worn; it still is). Loose lumps
 // belong to the cave room that made them and are gone with it.
 for(let L of lumps)dispose(L.grp)
 lumps=[]
 packHeldBy=-1;pack.packHover=-1;arrowLatch=0
 if(g.p.packLoc==='held'){g.p.packLoc='back';g.p.packBy=-1;g.validateItems()}
 ensureGear();syncPackVisuals() // stored items take their slots — the smithy items of the new room at home, the loot and riding minis in the cave
 if(!g.floor)g.ensureOrder() // the order board always has an order pinned when the smithy stands
 itemTargets=g.floor?[]:['piece','hammer','tongs'].map(type=>({type,name:type==='piece'?'Workpiece':type==='hammer'?'Forge hammer':'Tongs',x:0,y:-9,z:0,labelHeight:-8.7,hp:0}))
 if(!g.floor&&!vr)itemTargets.push(...swordSlots)
 piecePrev.set(0,-9,0);pieceVel=0
 $('block').hidden=!g.floor
 stat('region',g.floor?'Depth '+g.floor+'  ·  '+zones[g.floor-1]:'The smithy')
 stat('help',touch?'Drag to look  ·  Tap to interact':'WASD  Move     ·     Drag  Look     ·     Click  Use     ·     Q  Pick     ·     Tool button  Sword')
 fx(g.floor?'down':'fire');last=0
}
function heldItem(h){
 if(packHeldBy===h)return 'pack'
 if(bellowsHand===h)return 'bellows'
 return handKind(h)||(lumpInHand(h)>=0?'loot':'')
}
function handKind(h){
 // What a hand holds, across every system: a smithy item, or a
 // carried loadout item (sword / shield / pick).
 if(g.p.hands[h])return g.p.hands[h]
 return g.gearHand(h)
}
function handOfGear(kind){return g.p.gear[kind]==='hand0'?0:g.p.gear[kind]==='hand1'?1:-1}
function swordDrawn(){return handOfGear('sword')>=0}
function weaponName(){
 const nm=k=>k==='azurite'?'Azurite':k==='coal'?'Coal':k==='piece'?g.pieceName:k==='hammer'?'Hammer':k==='tongs'?(g.p.clamp?'Tongs + '+g.pieceName:'Tongs'):k==='sword'?g.blade:k==='pick'?'Pickaxe':k==='shield'?'Shield':''
 return nm(handKind(1))||nm(handKind(0))||'Bare hands'
}
function equip(force=false){
 // Stage 8: the hand groups carry no models any more — the
 // Stillwatch gloves ARE the hands, and every item (the smithy
 // tools, the carried sword/shield/pick) is a world group posed
 // from state each frame (poseItems / poseGear). equip() only
 // keeps the flat arm pose's weapon and the tool button honest.
 weapon=handKind(1)||'sword'
 let id='E'+g.p.hands.join('|')+(g.p.clamp?'c':'')+g.p.gear.sword+'/'+g.p.gear.shield+'/'+g.p.pickLoc+'/'+g.p.grade+'/'+g.swordRank
 if(toolId===id&&!force)return
 toolId=id
 if(held){dispose(held);held=null}
 if(offhand){dispose(offhand);offhand=null}
 if(vr){left.scale.setScalar(1);right.scale.setScalar(1)}
 $('tool').querySelector('use').setAttribute('href',g.floor?(handKind(1)==='pick'?'#pick':'#cross'):'#coin')
 $('tool').querySelector('span').textContent=g.floor?weaponName():'Shop'
}
function switchTool(){
 if(menu||!playing)return
 if(!g.floor){shop();return}
 // Stage 8: the flat tool button draws or stows the sword (right
 // hand ↔ its home hip). Q works the pick (pickToggle). VR never
 // calls this in the cave — A/X does nothing down there.
 if(g.p.gear.sword==='hand1'){if(g.stowGear(1,'sword',g.p.gearHome.sword)){fx('guard',-.2,.5);notify('Sword stowed on your hip',.9)}}
 else if(g.drawGear(1,'sword')){fx('guard',.4);notify(g.blade+' drawn',.9)}
 else notify(g.p.grade?'The sword is in your other hand':'No sword yet — forge your first blade at the smithy',1.5)
 equip()
}
function pickToggle(){
 if(menu||!playing||!g.floor)return
 if(g.p.pickLoc==='hand1'){if(g.stowPick(1,g.pickFrom??1)){fx('guard',-.2,.5);notify('Pick back on your shoulder',.9)}}
 else if(g.drawPick(1)){fx('guard',.4);notify('Pickaxe in hand',.9)}
 else notify('The pick is in your other hand',1.2)
 equip()
}
function bag(){return g.run||g.p}
function targetRay(origin,dir){
 if(!room)return
 let score=Infinity,best=null
 for(let o of [...room.targets,...itemTargets]){
  if(o.hp===0)continue
  let range=V(o.x,o.y,o.z).distanceTo(origin)
  let radius=o.type==='shelf'?.25:o.type==='gate'?.88:o.type==='foe'?.46*o.model.size:o.type==='ore'?.71:o.type==='piece'||o.type==='hammer'||o.type==='tongs'?.5:.592
  for(let y of [o.y,o.labelHeight,o.y*.63]){
   let delta=V(o.x,y,o.z).sub(origin),len=delta.dot(dir)
   if(len<=0)continue
   let d=delta.addScaledVector(dir,-len).length()
   let a=o.type!=='shelf'&&y===o.labelHeight?clamp(range*.133,.33,.91):radius
   let cost=d/a+.036*len
   if(d<a&&cost<score){best=o;score=cost}
  }
 }
 return best
}
function focus(){
 let close=room.targets.filter(o=>o.hp!==0&&o.type==='foe'&&dist(o)<2.16).sort((a,b)=>dist(a)-dist(b))[0]
 let straight=targetRay(eye,look)
 if(close&&straight?.type!=='foe'&&swordDrawn())return close
 if(g.floor){
  if(straight&&straight.type!=='gate')return straight
  if(!g.complete)return g.foes.filter(f=>f.hp).sort((a,b)=>dist(a)-dist(b))[0]
  if(bag().iron<g.cost){let o=g.seams.find(o=>o.hp&&!o.rare);if(o)return o}
  return room.targets.at(-1)
 }
 // Smithy: focus follows the work — what the flat hand should act on.
 const carrying=g.p.hands[0]==='piece'||(g.p.hands[0]==='tongs'&&g.p.clamp)
 if(['coal','azurite'].includes(g.p.hands[0]))return room.targets.find(o=>o.type===g.p.hands[0])
 if(carrying)return room.targets.find(o=>o.type===({1:'forge',4:'anvil',5:'anvil',6:'water',7:'water',8:'stone'}[g.p.stage]||'forge'))
 if(g.p.hands[0]==='hammer'&&g.p.stage===5&&g.p.loc==='anvil')return room.targets.find(o=>o.type==='anvil')
 if(g.p.stage===2&&g.p.loc==='forge')return room.targets.find(o=>o.type==='bellows') // heating is pumping work now (Stage 3)
 if(g.p.stage&&itemTargets[0]?.hp)return itemTargets[0]
 if(!g.p.stage&&!g.stock)return room.targets.at(-1)
 return room.targets.find(o=>o.type==='chest')
}
function actionName(o){
 if(!o)return 'Swing'
 if(o.type==='foe')return 'Strike '+o.name.toLowerCase()
 if(o.type==='ore')return 'Mine '+o.name.toLowerCase()
 if(o.type==='gate')return !g.floor?'Enter mine':g.won?'Claim victory':g.complete?'Visit gate':'Gate locked'
 if(o.type==='shop')return 'Open shop'
 if(o.type==='orders')return 'Order board'
 if(o.type==='pack')return 'Backpack · '+g.p.pack.filter(Boolean).length+' / 27'
 if(o.type==='azurite')return (g.p.hands[0]==='azurite'?'Return azurite':'Take azurite')+' · '+g.p.crystal
 if(o.type==='shelf'){
  const blade=g.p.shelf[o.slot]
  return blade?'Take '+blade.grade+' sword · rank '+(blade.rank+1):'Store sword · slot '+(o.slot+1)
 }
 if(o.type==='stand')return g.p.gear.shield==='stand'?'Take the shield':handOfGear('shield')===0?'Rest the shield on its stand':'Shield stand'
 if(!g.floor){
  const carrying=g.p.hands[0]==='piece'||(g.p.hands[0]==='tongs'&&g.p.clamp)
  if(o.type==='piece')return g.pieceHot?'Hot metal — tongs needed':'Take the '+g.pieceName.toLowerCase()
  if(o.type==='hammer')return g.p.hands.includes('hammer')?'Put the hammer down':'Take the hammer'
  if(o.type==='tongs')return g.p.hands.includes('tongs')?'Put the tongs down':'Take the tongs'
  if(o.type==='chest')return g.p.stage===1&&carrying?'Put the ore back in the bin':!g.p.stage?'Take '+recipe()+' from the bin':'Ore bin · '+g.p.iron
  if(o.type==='coal')return (g.p.hands[0]==='coal'?'Return coal':'Take coal')+' · '+g.p.coal
  if(o.type==='forge'&&g.p.hands[0]==='coal')return 'Fuel the forge'
  if(o.type==='forge')return carrying?'Set it in the forge':g.p.loc==='forge'?(g.pieceHot?'Take it out — with tongs':'Take the ingot out'):'Forge'
  if(o.type==='bellows')return g.p.stage===2?'Pump the bellows':'Bellows'
  if(o.type==='anvil')return carrying?'Set it on the anvil':g.p.loc==='anvil'?(g.p.hands[0]==='hammer'&&g.p.stage===5?'Hammer the blade':'Lift the '+g.pieceName.toLowerCase()):'Anvil'
  if(o.type==='water')return carrying?'Quench the blade':'Water trough'
  if(o.type==='stone')return carrying&&g.p.stage===8?'Sharpen on the stone':'Whetstone'
 }
 return o.name
}
function move(x,z){
 if(x===0&&z===0)return
 idle=false;capture()
 const tx=eye.x+x,tz=eye.z+z
 if(!canStand(tx,tz,room.targets,g.floor,eye)){
  if(x&&canStand(tx,eye.z,room.targets,g.floor,eye))z=0
  else if(z&&canStand(eye.x,tz,room.targets,g.floor,eye))x=0
  else return
 }
 rig.position.x+=x;rig.position.z+=z
 step+=Math.hypot(x,z)
 if(step>.83){step=0;fx('step')}
}
function approach(o,reach){
 let a=Math.atan2(eye.x-o.x,eye.z-o.z)
 for(let i=0;i<24;i++){
  let ang=a+(i%2?-1:1)*Math.ceil(i/2)*pi/12
  let to=V(o.x+Math.sin(ang)*reach,0,o.z+Math.cos(ang)*reach)
  if(canStand(to.x,to.z,room.targets,g.floor))return to
 }
 return V(0,0,0)
}
function use(o,physical=false,speed=0){
 if(!playing||menu||cd>0||o?.hp===0)return false
 idle=false;walk=null
 if(!o){attack=.319;cd=.31;fx('whoosh');return false}
 const type=o.type
 if(type==='gate'){gate();return true}
 if(type==='shop'){shop();return true}
 if(type==='orders'){ordersMenu();return true}
 if(type==='pack'){packMenu();return true}
 if(!g.floor)return useHome(o,physical)
 // Stage 8: no tool is ever swapped or auto-selected — a foe needs
 // the sword actually drawn (in either hand), a vein the pick
 // actually drawn. Anything else is a reminder, not a swap.
 if(type==='foe'&&!swordDrawn()){notify(g.p.gear.sword==='floor'?'Pick up your sword by its handle':g.p.grade?'Draw your sword first — reach to its hip and grip':'No sword yet — forge your first blade at the smithy',1.4);return false}
 if(type==='ore'&&g.p.pickLoc!=='hand0'&&g.p.pickLoc!=='hand1'){notify(g.p.pickLoc==='floor'?'Pick up your pickaxe by its handle':'Draw your pick first — reach over your shoulder and grip',1.4);return false}
 let reach=type==='foe'?1.99:type==='ore'?1.88:1.8
 if(!physical&&dist(o)>reach){
  if(vr){buzz(.21,32);return false}
  let to=approach(o,type==='foe'?1.48:type==='forge'?1.61:type==='ore'?1.46:1.21)
  walk={o,to,timeout:3};return false
 }
 cd=physical?.285:.325
 if(!physical){
   attack=.315
   if(!vr&&type!=='foe'){
    yaw=Math.atan2(eye.x-o.x,eye.z-o.z)
    pitch=Math.atan2(o.y-eye.y,Math.max(.98,dist(o)))
   }
  }
 let px=o.x,py=o.y,pz=o.z
 if(type==='foe'){
  const reward=g.hit(o,(o.stun>0?6:0)+(physical&&speed>3.5?2:0))
  fx('whoosh',.24,.68);fx('hit',pan(o));buzz(.83,61);room.emit(px,py,pz,0xff9e46,o.hp?8:22)
  if(!o.hp){
    fx('loot');notify(o.name+' defeated    '+reward,1.45)
  }else{notify(reward,.52);o.awake=true}
  return true
 }
 if(type==='ore'){
  const msg=g.mine(o);fx('mine',pan(o));buzz(.85,54)
  room.emit(px,1.1,pz,o.rare?0x64eeff:0xffad3a,o.hp?13:28)
  if(!o.hp){fx('loot');if(g.lastLoot){spawnLumps(o);g.lastLoot=null}} // Stage 8: the broken seam drops its yield as lumps, to be picked up and stored by hand
  notify(msg,o.hp?.67:2.18);return true
 }
 return true
}
// ---- Stage 2: physical smithy interaction -------------------------------
// VR drives these from vr.js's context branch (grip = grab/release,
// trigger = clamp/press); flat play drives the same verbs through
// useHome's clicks with hand 0 as its one virtual hand. game.js owns
// every rule; this section only supplies positions, zones and feedback.
const tv1=V(),tv2=V(),tq1=new T.Quaternion(),tvQ=new T.Quaternion(),tvE=new T.Euler()
function handGroup(h){return h?right:left}
function carrying(h){return g.p.hands[h]==='piece'||(g.p.hands[h]==='tongs'&&g.p.clamp)}
function zoneAt(pos){
 if(pos.distanceTo(FORGE_C)<1.02)return 'forge'
 if(pos.distanceTo(ANVIL_C)<.92)return 'anvil'
 return 'floor'
}
function afterSmith(){
 if(room){const tk=room.toolKey;refreshPiece(room,g);refreshTools(room,g);if(room.toolKey!==tk)syncPackVisuals()}
 equip()
 if(!g.p.stage&&g.finished==='order'){
  // An order blade went to the ready stock, not onto the player's
  // back: speak its forging message and stay at the forge. It was
  // never equipped, and the worn blade's completion menu must not
  // pop for a blade the player does not wear.
  g.finished=false
  fx('loot');notify(g.msg,2.36);g.msg=''
 }else if(!g.p.stage&&g.finished){
  g.finished=false;g.msg=''
  fx('loot');notify(g.blade+' equipped',2.36)
  showMenu('Blade completed',(g.p.grade?g.p.grade+' ':'')+g.blade,g.damage+' damage   ·   '+g.p.blades+' forged\n'+(g.p.rank===6?'At maximum rank each extra blade earns 90 gold.':'Your blade is ready for the next descent.'),
  [option('Enter the mine',launch,true),option('Visit the shop',()=>shop()),option('Stay at the forge',hideMenu)])
 }else if(g.msg){notify(g.msg,1.9);g.msg=''}
}
function failMsg(){notify(g.msg||g.objective,1.7);g.msg=''}
// Take the resting workpiece with this hand: in the tongs it already
// holds, or bare — with FORGEBOUND's refusal for glowing metal.
function takePieceWith(h){
 if(g.p.hands[h]==='tongs'){
  if(g.clampPiece(h)){fx('parry');buzz(.62,44,h?'right':'left');if(teachArm==='pieceTongs')captureTeach('pieceTongs',room.tongsItem,room.piece);afterSmith();return true}
  failMsg();return false
 }
 if(g.p.hands[h]){notify('That hand is full — set down what it holds first');return false}
 if(g.pieceHot){
  if(hotCd<=0){hotCd=2.6;notify(g.msg||'Too hot to touch — use the tongs',2.2);g.msg='';buzz(.5,60,h?'right':'left')}
  return false
 }
 if(g.grabPiece(h)){fx('guard',-.3,.7);if(teachArm==='pieceHand')captureTeach('pieceHand',handGroup(h),room.piece);afterSmith();return true}
 failMsg();return false
}
function placeCarried(h,zone,pos){
 if(g.placePiece(zone,zone==='floor'?pos:null)){fx(zone==='forge'?'fire':'guard');if(zone==='forge')room.emit(-2.28,1.37,-2.67,0xffac34,18);afterSmith();return true}
 failMsg();return false
}
// Test the mouth of each bin, including its near edge, without
// overlapping the next bin or accepting an item on the floor below it.
function atBin(p,c){
 return Math.abs(p.x-c.x)<.94&&Math.abs(p.z-c.z)<.66&&p.y>.48&&p.y<1.68
}
function getMaterial(h,kind,loose=null){
 if(!g.takeMaterial(h,kind,!!loose)){failMsg();buzz(.15,32,h?'right':'left');return}
 const L=loose||{grp:lump(scene,kind),kind,n:1}
 if(!loose)lumps.push(L)
 L.fall=null;L.heldBy=h;fx('guard',.3);buzz(.34,38,h?'right':'left');afterSmith()
 notify(kind==='azurite'?'Azurite in hand — return it to the blue bin for crafting':'Coal in hand — return it to the coal bin or fuel the forge')
}
function putMaterial(h,zone,pos,velocity){
 const i=lumpInHand(h)
 if(i<0||!g.dropHand(h,zone))return
 const L=lumps[i]
 if(zone==='floor'){
  dropLump(L,pos,velocity)
 }else{dispose(L.grp);lumps.splice(i,1)}
 fx(zone==='forge'?'fire':'guard');afterSmith()
}
function depositAtBin(h){
 // Stage 4: raw ore let go at the ore bin goes
 // back into stock instead of onto the floor — game.js's returnIron
 // refunds the recipe to the bins.
 g.msg=''
 if(g.returnIron(h)){fx('loot');notify(g.msg,1.7);g.msg='';afterSmith();return true}
 return false
}
// ---- Stage 8: the carried loadout, worked by hand -----------------------
// Grab near the handle. Only release very close to a slot to stow.
const slotP={position:V(),quaternion:new T.Quaternion()}
// Even the wider draw radii fit between the shoulders (38 cm apart).
const gearRadii={hip:{draw:.16,store:.105},shoulder:{draw:.18,store:.125}}
function nearestSlot(pos,zone,limit=Infinity){
 let best
 for(const name of ['hip0','hip1','shoulder0','shoulder1']){
  const hip=name.startsWith('hip')
  if(zone&&!name.startsWith(zone))continue
  if(!zone&&(hip?g.p.gear.sword!==name&&g.p.gear.shield!==name:g.p.pickLoc!==name&&g.p.packLoc!=='back'))continue
  if(!armsRig?.anchor(name,slotP.position,slotP.quaternion))continue
  const distance=pos.distanceTo(slotP.position)
  const radius=gearRadii[hip?'hip':'shoulder']
  if(distance<limit&&distance<(zone?radius.store:radius.draw)){limit=distance;best=name}
 }
 return best
}
function shelfNear(pos){
 if(g.floor)return -1
 return swordSlots.findIndex(s=>Math.abs(pos.x-s.x)<=.28&&Math.abs(pos.y-s.y)<.39&&Math.abs(pos.z-s.z)<.49)
}
let gearFalls={}
const bladeRoll=new T.Quaternion().setFromAxisAngle(V(0,1,0),-pi/2)
function flatGear(kind,yaw,q){
 q.setFromEuler(tvE.set(0,yaw,-pi/2,'YXZ'))
 if(kind==='sword')q.multiply(bladeRoll)
 return q
}
function looseYaw(body,yaw,kind){
 const length=kind==='pick'?.68:1.1
 const x=body.x+Math.cos(yaw)*length,z=body.z-Math.sin(yaw)*length
 return (body.cave?Math.hypot(x,z)>5.1:Math.abs(x)>5||Math.abs(z)>5)?Math.atan2(body.z,-body.x):yaw
}
function dropWeapon(h,kind,pos,velocity){
 const body=releaseBody(pos,velocity,.055,!!g.floor,.08)
 const q=handGroup(h).getWorldQuaternion(new T.Quaternion())
 const dir=V(0,1,0).applyQuaternion(q)
 const yaw=looseYaw(body,Math.hypot(dir.x,dir.z)<.1?pi/2:Math.atan2(-dir.z,dir.x),kind)
 // Save a recoverable landing point even if the page closes mid-flight.
 if(g.dropGear(h,{x:body.x,y:body.rest,z:body.z,yaw})){
  gearFalls[kind]={body,q,flat:flatGear(kind,yaw,new T.Quaternion())}
 }
}
function stepWeapons(dt){
 for(const kind of ['sword','pick']){
  const fall=gearFalls[kind]
  if(!fall)continue
  const d=g.p.gearDrop[kind]
  if(!d){delete gearFalls[kind];continue}
  const {body,q,flat}=fall
  if(advanceFall(body,dt))fx('guard',0,.4)
  q.slerp(flat,body.done?1:1-Math.exp(-10*dt))
  if(body.done){
   const {x,y,z}=body
   Object.assign(d,{x,y,z,yaw:looseYaw(body,d.yaw,kind)})
   delete gearFalls[kind];g.changed()
  }
 }
}
function poseLoose(kind,grp){
 const fall=gearFalls[kind],d=g.p.gearDrop[kind]
 grp.position.copy(fall?.body||d)
 if(fall)grp.quaternion.copy(fall.q)
 else flatGear(kind,d.yaw,grp.quaternion)
 grp.visible=true
}
function storageTarget(kind,pos){
 if(kind==='pick')return nearestSlot(pos,'shoulder')
 const hip=nearestSlot(pos,'hip')
 return hip&&hip!==g.p.gear[kind==='sword'?'shield':'sword']?hip:null
}
const lastTarget=[null,null]
function storageFeedback(h){
 const kind=g.gearHand(h)
 if(menu||!vr||(kind!=='sword'&&kind!=='pick')){lastTarget[h]=null;return}
 const target=storageTarget(kind,gripProxy[h].position)
 // One short pulse as the hand enters a valid slot, before release.
 if(target&&lastTarget[h]!==target)buzz(.22,24,h?'right':'left')
 lastTarget[h]=target
}
function releaseGear(h,velocity){
 const held=g.gearHand(h)
 if(!held)return false
 const pos=handGroup(h).getWorldPosition(tv1)
 let stored=false
 if(held==='pick'){
  const shoulder=storageTarget(held,pos)
  stored=shoulder&&g.stowPick(h,+shoulder.at(-1))
 }else if(held==='shield'&&!g.floor&&pos.distanceTo(STAND_P)<.55)stored=g.stowGear(h,held,'stand')
 else{
  const slot=held==='sword'?shelfNear(pos):-1
  if(slot>=0)stored=g.shelfSword(h,slot)
  if(!stored){
   const hip=storageTarget(held,pos)
   stored=hip&&g.stowGear(h,held,hip)
  }
 }
 if(stored)buzz(.4,36,h?'right':'left')
 else if(held==='shield'){g.stowHeldHome(h);g.changed()}
 else dropWeapon(h,held,pos,velocity)
 fx('guard',-.2,.5);equip();return true
}
function loadoutGrip(h,worldDistance,looseDistance=worldDistance){
 const pos=handGroup(h).getWorldPosition(tv1)
 let loose=null,limit=Math.min(.32,looseDistance)
 for(const kind of ['sword','pick']){
  const d=g.p.gearDrop[kind]
  if(!d)continue
  const dist=pos.distanceTo(gearFalls[kind]?.body||d)
  if(dist<limit){limit=dist;loose=kind}
 }
 if(loose&&(loose==='pick'?g.drawPick(h):g.drawGear(h,'sword'))){
  delete gearFalls[loose];fx('guard',.35);buzz(.4,40,h?'right':'left');equip();return true
 }
 const slot=shelfNear(pos)
 if(slot>=0&&g.p.shelf[slot]){
  if(g.takeSword(h,slot)){fx('guard',.35);buzz(.4,40,h?'right':'left');equip()}
  else if(g.p.gear.sword==='floor')notify('Stow your loose sword before taking another',1.5)
  return true
 }
 const nearest=nearestSlot(pos,null,worldDistance)
 if(nearest?.startsWith('hip')){
  const there=g.p.gear.sword===nearest?'sword':'shield'
  if(there&&g.drawGear(h,there)){fx('guard',.35);buzz(.4,40,h?'right':'left');notify((there==='sword'?g.blade:'Shield')+' in hand',.9);equip();return true}
 }
 if(!g.floor&&g.p.gear.shield==='stand'&&pos.distanceTo(STAND_P)<.55){
  if(g.drawGear(h,'shield')){fx('guard',.35);notify('Shield in hand',1);equip();return true}
 }
 if(nearest?.startsWith('shoulder')){
  const s=+nearest.at(-1)
  if(g.p.pickLoc==='shoulder'+s){
   if(g.drawPick(h)){fx('guard',.35);notify('Pickaxe in hand',.9);equip()}
   return true
  }
  // The pack, worked from this shoulder — game.js checks the
  // allocation (a tool stowed on this side refuses the swing).
  if(g.p.packLoc==='back'&&packHeldBy<0&&g.swingPack(h,s)){packHeldBy=h;fx('guard',.2);notify('Backpack swung round — hover an item over a slot and let go to store it; grip a filled slot to take it out',2.4);return true}
  return false
 }
 // The pack on its hook: a grip at the pack takes it down.
 if(!g.floor&&g.p.packLoc==='hook'&&pack&&pos.distanceTo(HOOK_P)<Math.min(.62,worldDistance)){
  if(g.takePack(h)){packHeldBy=h;fx('guard',.2);notify('Backpack in hand — let go to wear it on your back, or let go at the hook to hang it back',2.4);return true}
 }
 return false
}
function packSlotNear(h,lootOnly=false,tip=null){
 // The filled slot nearest this hand, while the pack is held up by
 // the other one — the retrieve gesture, in either room. In the
 // cave (lootOnly) only loot stacks are candidates: a smithy
 // descriptor is nearer on paper but the cave retrieve refuses it,
 // so counting it would leave the grip dead in front of a stack
 // the hand could actually take.
 if(packHeldBy<0||!pack)return -1
 poseHeldPack()
 const pos=tip||handGroup(h).getWorldPosition(tv1)
 let best=-1,bd=.16
 for(let s=0;s<9;s++){
  const idx=pack.packPage*9+s
  const d=g.p.pack[idx]
  if(!d||tip&&d.k!=='piece')continue
  if(lootOnly&&d.k!=='ore'&&d.k!=='coal')continue
  pack.packAnchors[s].getWorldPosition(tv2)
  const dist=pos.distanceTo(tv2)
  if(dist<bd){bd=dist;best=idx}
 }
 return best
}
// ---- Stage 8: loose lumps in the cave -------------------------------------
// A broken seam drops its yield as physical lumps (the run counters
// were credited at the break — the economy of record, as Stage 7's
// checks pin). A lump is picked up by a grip with the hand at the
// piece, carried hold-to-hold, and stored into the worn pack by
// hand; banking empties the pack's stacks into the bins, and a fall
// loses them with the rest of the run.
function spawnLumps(o){
 const loot=g.lastLoot
 const mk=(kind,n,dx,dz)=>{
  const grp=lump(scene,kind,n)
  grp.position.set(o.x+dx,o.y*.8,o.z+dz)
  lumps.push({grp,kind,n,heldBy:-1,fall:releaseBody(grp.position,V(0,.8,0),.05,true,.21)})
 }
 mk(loot.kind,loot.n,0,0)
 if(loot.coal)mk('coal',loot.coal,.34,.22)
}
function lumpInHand(h){return lumps.findIndex(L=>L.heldBy===h)}
function storeLump(h,slot){
 const li=lumpInHand(h);if(li<0)return false
 const L=lumps[li]
 if(g.packStoreLoot(slot,L.kind,L.n)){
  dispose(L.grp);lumps.splice(li,1);pack.packHover=-1
  fx('loot');notify('Stored in the backpack',1.2);syncPackVisuals();return true
 }
 notify('The pack cannot take that',1.2);return false
}
function caveGrip(h){
 if(!playing||menu||!g.floor)return
 if(packHeldBy===h||lumpInHand(h)>=0)return
 if(g.gearHand(h))return
 if(packHeldBy>=0){
  // The pack is up: a grip at a filled loot slot takes the stack
  // back out into this hand. Smithy contents stay packed down here.
  const best=packSlotNear(h,true)
  if(best>=0){
   const out=g.packRetrieveLoot(best)
   if(out){const grp=lump(scene,out.kind,out.n);lumps.push({grp,kind:out.kind,n:out.n,heldBy:h});fx('guard',.3);syncPackVisuals()}
   return
  }
 }
 const pos=handGroup(h).getWorldPosition(tv1)
 let best=null,bd=.5
 for(const L of lumps){
  if(L.heldBy>=0)continue
  const d=pos.distanceTo(L.grp.position)
  if(d<bd){bd=d;best=L}
 }
 if(loadoutGrip(h,bd))return
 if(best){best.fall=null;best.heldBy=h;fx('guard',.3);notify((best.kind==='azurite'?'Azurite':best.kind==='coal'?'Coal':'Iron')+' in hand — swing your pack round and store it',1.4)}
}
function caveRelease(h,velocity){
 if(!playing||menu||!g.floor||releaseGear(h,velocity))return
 if(packHeldBy===h){
  packHeldBy=-1;pack.packHover=-1;arrowLatch=0
  if(g.wearPack())fx('guard',-.2,.5)
  return
 }
 const slot=packDropSlot()
 if(slot>=0&&storeLump(h,slot))return
 const li=lumpInHand(h)
 if(li>=0)dropLump(lumps[li],handGroup(h).getWorldPosition(tv1),velocity)
}
function grabWith(h){
 if(!playing||menu||g.floor||g.p.hands[h]||packHeldBy===h||bellowsHand===h)return
 const pos=handGroup(h).getWorldPosition(tv1)
 // Stage 3: the bellows handle — a grip on it locks this hand on, and
 // pumping is that hand's travel (tracked in smithyFrame). The handle
 // wins over the loose items: it stands apart from all of them.
 if(bellowsHand<0&&!g.gearHand(h)&&room.bellowsHandle){
  room.bellowsHandle.getWorldPosition(tv2)
  if(pos.distanceTo(tv2)<.42){
   bellowsHand=h;bellowsGrabY=pos.y-rig.position.y;bellowsLatch=false
   fx('guard',.2);notify('Hand on the bellows — push down, pull up to pump',1.5)
   return
  }
 }
 if(g.gearHand(h))return

 // Stage 6's pack, Stage 8's carriage: with the pack held in the
 // OTHER hand, a grip at a filled slot takes that slot's item out
 // into this one.
 if(pack&&packHeldBy>=0){
   const best=packSlotNear(h)
   if(best>=0){
    const d=g.p.pack[best]
    if(d.k==='blade'){if(g.packRetrieveBlade(best)){fx('loot');notify('Ready blade back in stock — deliver it at the order board',1.8);syncPackVisuals()}else failMsg()}
    else if(g.packRetrieve(h,best)){fx('guard',.3);unstowVisual(d.k);afterSmith();syncPackVisuals()}
    else failMsg()
    return
   }
 }
 // Pick up a loose item first, including one resting on the wrong bin.
 // The player must be able to recover it without withdrawing more stock.
 let best=null,bd=.55
 const consider=(kind,p)=>{const d=pos.distanceTo(p);if(d<bd){bd=d;best=kind}}
 if(room.piece&&(g.p.loc==='forge'||g.p.loc==='anvil'||g.p.loc==='floor'))consider('piece',room.piece.position)
 if(room.hammerItem&&!g.p.hands.includes('hammer')&&g.packSlotOf('hammer')<0)consider('hammer',room.hammerItem.position)
 if(room.tongsItem&&!g.p.hands.includes('tongs')&&g.packSlotOf('tongs')<0)consider('tongs',room.tongsItem.position)
 for(const L of lumps)if(L.heldBy<0)consider(L,L.grp.position)
 // Compare a hand at the bin rim to the actual lip, not the bin centre.
 // Otherwise a sword on the near hip can intercept a scoop of coal.
 const bin=!g.p.stage&&atBin(pos,BIN_C)?BIN_C:atBin(pos,COALBIN_C)?COALBIN_C:atBin(pos,AZBIN_C)?AZBIN_C:null
 const looseDistance=bd
 if(!best&&bin)bd=Math.hypot(Math.max(0,Math.abs(pos.x-bin.x)-.62),pos.y-.96,Math.max(0,Math.abs(pos.z-bin.z)-.41))
 if(loadoutGrip(h,bd,looseDistance))return
 if(!best&&bin===BIN_C){
  g.msg=''
  if(g.takeIron(h)){fx('guard',.3);notify('Iron ore in hand — carry it to the forge',1.5);afterSmith()}
  else{notify(g.msg||('You need '+recipe()));g.msg=''}
  return
 }
 if(!best&&bin){getMaterial(h,bin===AZBIN_C?'azurite':'coal');return}
 if(best&&typeof best==='object')getMaterial(h,best.kind,best)
 else if(best==='piece')takePieceWith(h)
 else if(best){g.msg='';if(g.grabTool(h,best)){fx('guard',.3);if(teachArm===best+'Hand')captureTeach(best+'Hand',handGroup(h),best==='hammer'?room.hammerItem:room.tongsItem);afterSmith()}else failMsg()}

}
function releaseWith(h,velocity){
 if(!playing||menu||g.floor||releaseGear(h,velocity))return
 // Letting go of the bellows handle is just letting go — the hand was
 // never holding a game.js item, so this comes before the hand check.
 if(bellowsHand===h){bellowsHand=-1;fx('guard',-.2,.5);return}
 // Stage 6: letting go of an item while it hovers over a lit slot
 // stores it in that slot instead of dropping it — FORGEBOUND's
 // release-to-store. Stage 8: letting go of the PACK itself is a
 // carriage choice, made by where the hand lets go — at the hook
 // it hangs back up; anywhere else it goes on the player's back.
 if(packHeldBy===h){
  packHeldBy=-1;pack.packHover=-1;arrowLatch=0
  const pos=handGroup(h).getWorldPosition(tv1)
  if(pos.distanceTo(HOOK_P)<.55&&g.hangPack()){fx('guard',-.2,.5);notify('Backpack hung back up — what is in it stays in it',1.5)}
  else if(g.wearPack()){fx('guard',-.2,.5);notify('Backpack on your back',1.1)}
  return
 }
 if(!g.p.hands[h])return
 // Grip and pack can both move on the release frame. Use the current
 // transforms, even when the previous highlight was over a different slot.
 poseItems()
 const slot=packDropSlot()
 if(slot>=0&&g.packStore(h,slot)){
  fx('loot');notify('Stored in the backpack — slot '+(slot+1),1.5)
  pack.packHover=-1;afterSmith();syncPackVisuals()
  // A clamped workpiece stores separately. The released tongs still fall.
  if(!g.p.hands[h])return
 }
 const held=g.p.hands[h],pos=handGroup(h).getWorldPosition(tv1)
 if(held==='coal'||held==='azurite'){
  const bin=held==='azurite'?AZBIN_C:COALBIN_C
  const zone=atBin(pos,bin)?held:held==='coal'&&zoneAt(pos)==='forge'?'forge':'floor'
  putMaterial(h,zone,pos,velocity);return
 }
 const piecePos=held==='tongs'&&g.p.clamp?room.piece.position:pos
 const hasPiece=carrying(h)
 const zone=hasPiece?zoneAt(piecePos):'floor'
 const returned=g.p.stage===1&&hasPiece&&atBin(piecePos,BIN_C)&&depositAtBin(h)
 if(returned&&held==='piece')return
 // Grip release also lets go of the tongs when they returned the iron.
 g.msg=''
 const fall=hasPiece?releaseBody(piecePos,velocity,.07):null
 if(!g.dropHand(h,zone,fall&&[fall.x,fall.rest,fall.z])){failMsg();return}
 if(fall&&g.p.loc==='floor')room.pieceFall=fall
 if(held==='hammer'||held==='tongs'){
  const hammer=held==='hammer',model=hammer?room.hammerItem:room.tongsItem
  const p=model.position.clone(),q=model.quaternion.clone()
  const dir=V(0,1,0).applyQuaternion(q)
  const yaw=Math.hypot(dir.x,dir.z)<.1?0:Math.atan2(-dir.z,dir.x)
  // Put the long face of the hammer parallel to the ground.
  const flat=new T.Quaternion().setFromEuler(new T.Euler(0,yaw,-pi/2,'YXZ'))
  const pad=hammer?.08*HAMMER_SCALE[g.p.tiers.hammer-1]:.038
  toolRest[held]={p,q,flat,fall:releaseBody(p,velocity,pad,false,.08)}
 }
 fx('guard',-.2,.6);afterSmith()
}
function dropLump(L,pos,velocity){
 L.heldBy=-1;L.grp.quaternion.identity()
 L.grp.position.copy(pos)
 L.fall=releaseBody(pos,velocity,.05,!!g.floor,.18)
}
function stepDrops(dt){
 stepWeapons(dt)
 for(const L of lumps)if(L.fall&&L.heldBy<0){
  advanceFall(L.fall,dt)
  L.grp.position.set(L.fall.x,L.fall.y,L.fall.z)
  if(L.fall.done)L.fall=null
 }
 if(g.floor)return
 if(g.p.loc!=='floor')room.pieceFall=null
 if(room.pieceFall){
  advanceFall(room.pieceFall,dt)
  if(room.pieceFall.done){
   const {x,y,z}=room.pieceFall
   room.pieceFall=null
   if(x!==g.p.drop[0]||y!==g.p.drop[1]||z!==g.p.drop[2]){
    g.p.drop=[x,y,z];g.changed()
   }
  }
 }
 for(const kind of ['hammer','tongs']){
  const body=toolRest[kind]
  if(!body.fall)continue
  if(g.p.hands.includes(kind)){body.fall=null;continue}
  if(advanceFall(body.fall,dt))fx('guard',0,.4)
  body.p.set(body.fall.x,body.fall.y,body.fall.z)
  body.q.slerp(body.flat,body.fall.done?1:1-Math.exp(-10*dt))
  if(body.fall.done)body.fall=null
 }
}
function triggerWith(h,down,velocity){
 if(!playing||menu||g.floor)return
 poseItems()
 if(down){
  if(g.p.hands[h]==='tongs'&&!g.p.clamp&&room.tongsItem){
   // Clamp: the tongs' tips must actually reach the workpiece —
   // Stage 5 adds the tongs ladder's reach to Stage 2's base .58
   // (tier 1 adds nothing; the Long-Reach rung adds its .22).
   room.tongsItem.updateMatrixWorld()
   const tip=room.tongsItem.localToWorld(V(0,.5,0))
   if(g.p.loc==='pack'&&g.pieceHot&&packHeldBy===1-h){
    const slot=packSlotNear(h,false,tip)
    if(slot>=0&&g.packRetrieve(h,slot)){
     unstowVisual('piece');fx('parry');afterSmith();syncPackVisuals()
    }
   }else if(room.piece&&(g.p.loc==='forge'||g.p.loc==='anvil'||g.p.loc==='floor')&&tip.distanceTo(room.piece.position)<.58+TONGS_REACH[g.p.tiers.tongs-1])takePieceWith(h)
   else if(g.p.stage)notify('The tongs close on air — get their tips to the metal',1.2)
  }else if(carrying(h)&&g.p.stage===8&&room.piece&&room.piece.position.distanceTo(WHEEL_C)<.9)grindContact(0)
 }else if(g.p.hands[h]==='tongs'&&g.p.clamp&&room.piece){
  // Trigger released: the tongs open and the piece is placed where it is
  // — or, at the ore bin with raw ore, put back into stock.
  if(g.p.stage===1&&atBin(room.piece.position,BIN_C)&&depositAtBin(h))return
  const zone=zoneAt(room.piece.position)
  const fall=releaseBody(room.piece.position,velocity,.07)
  const point=[fall.x,fall.rest,fall.z]
  g.msg=''
  // A refused station placement must still release the metal.
  if(g.placePiece(zone,point)||g.placePiece('floor',point)){
   if(g.p.loc==='floor')room.pieceFall=fall
   fx('guard',-.2,.6);afterSmith()
  }else failMsg()
 }
}
// ---- Stage 6: the physical backpack's presentation ------------------------
// Contents are game.js state (p.pack descriptors); this section only
// dresses them. A stored item becomes a small 3D picture recessed
// into its slot on the pack's face — the real item group, parented
// to the slot anchor, shrunk and sunk back (FORGEBOUND's
// packPlaceSilent). It is not grabbable or physical while stored:
// the grab search skips packed tools, poseItems leaves their
// transforms to this sync, and only gripping the filled slot (or
// the pack menu) takes an item out, which un-parents it back into
// the room as a physical object again. Ready blades have no world
// object in Emberdelve, so their picture is a miniature sword built
// in the slot. Off-page items are simply hidden — the donor's
// packPark, by visibility.
// Stage 6 fix (checker Pass 1, third restarted count): per-kind
// dressing for the stored pictures, mirroring the donor's PACK_INFO.
// Emberdelve's tool models are grip-origin — their geometry runs
// almost entirely +y from the grip (hammer y −.23…+.47, tongs
// −.11…+.47, sword −.23…+.96 and up with rank) — so dressing them
// at the slot anchor with a bare scale left every head and blade
// poking far above its own square, into the slot above and, in a
// top-row slot, past the panel's top edge. Each kind now gets the
// donor's fit and rotation (sword fit .15, rot z −.65; hammer and
// tongs fit .34, no rotation; the piece keeps its .30), the dressed
// miniature is RECENTRED on its slot by its measured bounding box
// (offset −centre, so the picture sits in the middle of its square),
// and the fit is shrunk whenever the measured box would still
// exceed the painted square (.15 across, ±.075 of the centre) —
// these models are longer than the donor's, so at the donor's raw
// fits the hammer would stand .24 tall and the tongs .20; the
// shrink-to-square is the documented deviation, and it is what
// guarantees nothing bleeds into a neighbour square or off the
// panel. Dressing only: anchors, recess, hover maths and every
// verb are untouched. Measured at dress time (store / retrieve /
// page flip / tier re-dress — never per frame).
const PACK_DRESS={hammer:{fit:.34,rot:[0,0,0]},tongs:{fit:.34,rot:[0,0,0]},piece:{fit:.3,rot:[0,0,0]},blade:{fit:.15,rot:[0,0,-.65]},loot:{fit:.5,rot:[0,0,0]}}
const _packBox=new T.Box3(),_packInv=new T.Matrix4(),_packM=new T.Matrix4(),_packV=new T.Vector3()
function packAnchorBox(grp,anchor){
 // The group's bounding box measured in the ANCHOR's own frame
 // (mesh geometry corners carried through each mesh's matrix
 // relative to the anchor) — a world AABB would inflate under the
 // pack's yaw and misjudge both the fit and the centring.
 _packBox.makeEmpty();_packInv.copy(anchor.matrixWorld).invert()
 grp.traverse(o=>{
  if(!o.isMesh)return
  if(!o.geometry.boundingBox)o.geometry.computeBoundingBox()
  const gb=o.geometry.boundingBox;_packM.multiplyMatrices(_packInv,o.matrixWorld)
  for(const px of [gb.min.x,gb.max.x])for(const py of [gb.min.y,gb.max.y])for(const pz of [gb.min.z,gb.max.z])_packBox.expandByPoint(_packV.set(px,py,pz).applyMatrix4(_packM))
 })
 return _packBox
}
function dressPackMini(grp,kind,anchor){
 const d=PACK_DRESS[kind]||{fit:.3,rot:[0,0,0]}
 anchor.add(grp);grp.rotation.set(d.rot[0],d.rot[1],d.rot[2]);grp.visible=true
 let fit=d.fit
 for(let pass=0;pass<2;pass++){
  grp.scale.setScalar(fit);grp.position.set(0,0,-.038);grp.updateWorldMatrix(true,true)
  const box=packAnchorBox(grp,anchor);if(box.isEmpty())break
  const sx=box.max.x-box.min.x,sy=box.max.y-box.min.y,over=Math.max(sx,sy)/.15
  if(over>1&&pass===0){fit/=over;continue} // too big for its square: shrink the fit and measure again
  grp.position.x-=(box.min.x+box.max.x)/2;grp.position.y-=(box.min.y+box.max.y)/2 // recentre: the box's centre lands on the slot's centre
  break
 }
}
// Stage 8: the pack is one persistent object (buildPack), so its
// minis are tracked by kind across rooms: blade and loot minis are
// pack-owned builds, disposed and rebuilt here; a smithy item's
// mini is the CURRENT room's item group, and the tracked reference
// lets a room rebuild retire the old room's group (still riding in
// its slot) and dress the new one. Down the mine, smithy minis are
// left exactly as they were dressed at home — the pack is their
// home until the player comes back up.
let packSmithyMini={}
function syncPackVisuals(){
 if(!pack)return
 for(let k in pack.packMinis){dispose(pack.packMinis[k]);delete pack.packMinis[k]}
 for(let i=0;i<27;i++){
  const d=g.p.pack[i]
  if(!d)continue
  const onPage=Math.floor(i/9)===pack.packPage,anchor=pack.packAnchors[i%9]
  if(d.k==='blade'){
   if(onPage){const m=tool(anchor,'sword',d.rank);dressPackMini(m,'blade',anchor);pack.packMinis[i]=m}
   continue
  }
  if(d.k==='ore'||d.k==='coal'){
   if(onPage){const m=lump(anchor,d.k==='coal'?'coal':d.rare?'azurite':'iron',d.n);dressPackMini(m,'loot',anchor);pack.packMinis[i]=m}
   continue
  }
  if(g.floor)continue
  const grp=d.k==='hammer'?room?.hammerItem:d.k==='tongs'?room?.tongsItem:room?.piece
  if(!grp)continue
  if(packSmithyMini[d.k]&&packSmithyMini[d.k]!==grp)dispose(packSmithyMini[d.k])
  packSmithyMini[d.k]=grp
  if(onPage)dressPackMini(grp,d.k,anchor)
  else grp.visible=false
 }
 paintPack(pack,g)
}
function unstowVisual(kind){
 // An item leaves the pack: back into the room root at full size,
 // where poseItems takes over its transform again.
 if(!room)return
 const grp=kind==='hammer'?room.hammerItem:kind==='tongs'?room.tongsItem:kind==='piece'?room.piece:null
 if(!grp)return
 room.root.add(grp);grp.scale.setScalar(1);grp.visible=true
 if(packSmithyMini[kind]===grp)delete packSmithyMini[kind]
}
// Interaction tests and rendering share the same grip-relative transform.
// The painted hover is feedback only, never the source of a drop decision.
function poseHeldPack(){
 const hand=handGroup(packHeldBy),group=pack.packGroup
 hand.getWorldPosition(group.position)
 hand.getWorldQuaternion(group.quaternion)
 group.position.add(tv2.copy(PACK_HOLD_P).applyQuaternion(group.quaternion))
 group.quaternion.multiply(PACK_HOLD_Q)
}
function packDropSlot(updatePose=true){
 if(packHeldBy<0)return -1
 const h=1-packHeldBy,li=g.floor?lumpInHand(h):-1
 let pos
 if(li>=0)pos=handGroup(h).getWorldPosition(tv1)
 else if(!g.floor){
  if(g.carrier()===h)pos=room.piece.position
  else if(g.p.hands[h]==='hammer')pos=room.hammerItem.position
  else if(g.p.hands[h]==='tongs')pos=room.tongsItem.position
 }
 if(!pos)return -1
 if(updatePose)poseHeldPack()
 let best=-1,bd=.16
 for(let s=0;s<9;s++){
  const idx=pack.packPage*9+s,slot=g.p.pack[idx]
  if(slot){
   const kind=slot.k==='coal'?'coal':slot.k==='ore'?(slot.rare?'azurite':'iron'):null
   if(li<0||kind!==lumps[li].kind)continue
  }
  pack.packAnchors[s].getWorldPosition(tv2)
  const d=pos.distanceTo(tv2)
  if(d<bd){bd=d;best=idx}
 }
 return best
}
function posePack(){
 const w=pack
 if(!w)return
 if(packHeldBy>=0){
  // Hide it behind the menu without changing hands or saving a stow.
  w.packGroup.visible=!menu
  if(menu)return
  poseHeldPack()
  const fp=handGroup(1-packHeldBy).getWorldPosition(tv1)
  let touch=0
  w.packArrowL.getWorldPosition(tv2);if(fp.distanceTo(tv2)<.1)touch=-1
  w.packArrowR.getWorldPosition(tv2);if(fp.distanceTo(tv2)<.1)touch=1
  if(touch&&!arrowLatch){w.packPage=(w.packPage+touch+3)%3;fx('ui');syncPackVisuals()}
  arrowLatch=touch
 }else if(g.p.packLoc==='back'){
  armsRig.anchor('back',tv1,tq1)
  w.packGroup.position.copy(tv1).add(tv2.set(0,-.1,.06).applyQuaternion(tq1))
  w.packGroup.quaternion.copy(tq1)
  w.packGroup.visible=true
 }else{
  w.packGroup.position.copy(HOOK_P);w.packGroup.rotation.set(0,.35,0)
  w.packGroup.visible=!g.floor
 }
 w.packHover=packDropSlot(false)
 paintPack(w,g)
}
function doDip(){
 g.msg=''
 if(g.dip()){fx('steam');buzz(.8,90);room.emit(1.67,.82,-1.33,0xcbeaff,31,true);afterSmith()}
 else failMsg()
}
function doPump(){
 // One full stroke reached the bottom: game.js turns it into heat,
 // the forge flares, and the bellows' whoosh answers. A stroke with
 // nothing seated in the forge still moves the boards — it just
 // blows on cold coals.
 g.msg=''
 if(g.pump()){fx('whoosh',-.5,.8);buzz(.5,60,bellowsHand===0?'left':'right');room.emit(-2.28,1.37,-2.67,0xffac34,12);refreshPiece(room,g)}
 else fx('whoosh',-.5,.4)
}
function grindContact(speed){
 g.msg=''
 if(g.grindPass(speed)){fx('grind');buzz(.49,144);room.emit(3.35,1.06,-.27,0xffca65,16);afterSmith()}
 else if(g.msg)failMsg()
}
function strikeHammer(speed){
 if(cd>0)return false
 g.msg=''
 if(g.hammerHit(speed)){cd=.285;fx('strike');buzz(.99,67,g.p.hands[1]==='hammer'?'right':'left');room.emit(-.28,1.19,-1.38,0xffc03d,21);afterSmith();return true}
 if(g.msg)failMsg()
 return false
}
function useHome(o,physical){
 const type=o.type,h=0
 if(!physical&&dist(o)>1.85){
  if(vr){buzz(.21,32);return false}
  let to=approach(o,type==='foe'?1.48:type==='forge'?1.61:type==='ore'?1.46:1.21)
  walk={o,to,timeout:3};return false
 }
 cd=.3
 if(!vr){attack=.315;yaw=Math.atan2(eye.x-o.x,eye.z-o.z);pitch=Math.atan2(o.y-eye.y,Math.max(.98,dist(o)))}
 g.msg=''
 if(type==='shelf'){
  const occupied=g.p.shelf[o.slot]
  const hand=handOfGear('sword')
  if(occupied){
   if(!g.takeSword(1,o.slot)){notify('Stow your weapon and free your right hand first',1.4);return false}
  }else{
   if(hand<0&&(!g.loadoutFree(1)||!g.drawGear(1,'sword'))){notify('Draw a forged sword first',1.4);return false}
   if(!g.shelfSword(hand<0?1:hand,o.slot))return false
  }
  fx('guard',.2);equip();return true
 }
 if(type==='chest'){
  if(g.p.stage===1&&carrying(h)){if(!depositAtBin(h))failMsg()} // clicking the bin with the ore in hand puts it back
  else if(g.p.stage)notify(g.objective)
  else if(g.p.hands[h])notify('Your hand is full — set down what it holds first')
  else if(g.takeIron(h)){fx('guard',.3);notify('Iron ore in hand — carry it to the forge',1.5);afterSmith()}
  else{notify(g.msg||('You need '+recipe()));g.msg=''}
 }else if(type==='coal'||type==='azurite'){
  if(g.p.hands[h]===type)putMaterial(h,type)
  else getMaterial(h,type)
 }else if(type==='stand'){
  // Stage 8: the shield stand, flat-style — click to take the
  // shield off it, click with the shield in hand to rest it back.
  if(g.p.gear.shield==='stand'){if(g.drawGear(h,'shield')){fx('guard',.3);notify('Shield in hand — stow it on a hip to carry it down the mine',1.7);equip()}else notify('Your hand is full — set down what it holds first',1.4)}
  else if(handOfGear('shield')===h){if(g.stowGear(h,'shield','stand')){fx('guard',-.2,.6);notify('Shield back on its stand',1.2);equip()}}
  else notify('The shield is on your hip — draw it into your hand to rest it here',1.5)
 }else if(type==='piece')takePieceWith(h)
 else if(type==='hammer'||type==='tongs')clickTool(h,type)
 else if(type==='forge'){
  if(g.p.hands[h]==='coal')putMaterial(h,'forge')
  else if(carrying(h))placeCarried(h,'forge')
  else if(g.p.loc==='forge')takePieceWith(h)
  else notify(g.objective)
 }else if(type==='anvil'){
  if(carrying(h))placeCarried(h,'anvil')
  else if(g.p.loc==='anvil'){
   if(g.p.hands[h]==='hammer'&&g.p.stage===5)strikeHammer(0)
   else takePieceWith(h)
  }
  else notify(g.objective)
 }else if(type==='bellows'){
  // Flat pumping: one click, one full stroke — the pulse animates the
  // boards while game.js turns the stroke into heat.
  pumpT=0
  if(g.pump()){fx('whoosh',-.5,.8);room.emit(-2.28,1.37,-2.67,0xffac34,12);refreshPiece(room,g)}
  else{fx('whoosh',-.5,.4);notify('Work the bellows while the ingot is in the forge',1.5)}
 }else if(type==='water'){
  if(carrying(h))doDip()
  else notify('Carry the hot blade here and dip it in the trough')
 }else if(type==='stone'){
  if(carrying(h)){
   if(g.p.stage===8)grindContact(0)
   else notify('The blade is not ready for the stone yet')
  }
  else notify(g.objective)
 }
 return true
}
function clickTool(h,kind){
 // Flat tool handling: click a resting tool to take it, click the held
 // tool to set it back on its spot. Taking a tool while the tongs clamp
 // a piece sets the piece down first — hands are never silently emptied.
 if(g.p.hands[h]===kind){
  if(g.releaseTool(h)){toolRest[kind]={p:(kind==='hammer'?HOME_HAMMER:HOME_TONGS).p.clone(),q:new T.Quaternion().setFromEuler((kind==='hammer'?HOME_HAMMER:HOME_TONGS).e)};fx('guard',-.2,.6);afterSmith()}
  return
 }
 if(['coal','azurite'].includes(g.p.hands[h])){notify('Return the '+g.p.hands[h]+' to its bin first');return}
 if(g.p.hands[h]==='piece'){notify('Set down the '+g.pieceName.toLowerCase()+' first');return}
 if(g.p.hands[h]==='tongs'&&g.p.clamp&&room.piece){
  const pz=[room.piece.position.x,.07,room.piece.position.z]
  if(!g.placePiece('floor',pz)){failMsg();return}
 }
 if(g.p.hands[h])g.releaseTool(h)
 g.msg=''
 if(g.grabTool(h,kind)){fx('guard',.3);if(teachArm===kind+'Hand')captureTeach(kind+'Hand',handGroup(h),kind==='hammer'?room.hammerItem:room.tongsItem);afterSmith()}
 else failMsg()
}
const hpP=[V(),V()],hpQ=[new T.Quaternion(),new T.Quaternion()]
let lastLoc='none'
// Stage 6: the taught item positions, converted once per teach/reset
// (game.js bumps posV) — poseItems then poses every held item at the
// player's own relative transform for its pairing. The defaults are
// Stage 2's hard-coded poses, so an untaught game poses identically.
let posCacheV=-1,posCache={}
function relOf(key){
 if(posCacheV!==g.p.posV){posCacheV=g.p.posV;posCache={};for(let k of POS_KEYS){const r=g.relFor(k);posCache[k]={p:V(...r.p),q:new T.Quaternion(...r.q)}}}
 return posCache[key]
}
function poseItems(dt){
 const P=room.piece
 for(let h=0;h<2;h++){handGroup(h).getWorldPosition(hpP[h]);handGroup(h).getWorldQuaternion(hpQ[h])}
 for(const [kind,grp] of [['hammer',room.hammerItem],['tongs',room.tongsItem]]){
  if(g.packSlotOf(kind)>=0)continue // stored in the backpack: syncPackVisuals owns its transform
  const h=g.p.hands.indexOf(kind)
  if(h>=0){const rel=relOf(kind+'Hand');grp.position.copy(hpP[h]).add(tv1.copy(rel.p).applyQuaternion(hpQ[h]));grp.quaternion.copy(hpQ[h]).multiply(rel.q)}
  else if(toolRest){grp.position.copy(toolRest[kind].p);grp.quaternion.copy(toolRest[kind].q)}
 }
 const loc=g.p.loc
 if(loc==='pack'){
  // The workpiece is a picture in a pack slot: syncPackVisuals owns
  // its transform and visibility; nothing here poses or tracks it.
  if(dt!==undefined){pieceVel=0;lastLoc='pack'}
 }else{
  P.visible=loc!=='none'
  if(loc==='hand'){const h=Math.max(0,g.p.by),rel=relOf('pieceHand');P.position.copy(hpP[h]).add(tv1.copy(rel.p).applyQuaternion(hpQ[h]));P.quaternion.copy(hpQ[h]).multiply(rel.q)}
  else if(loc==='tongs'){room.tongsItem.updateMatrixWorld();const rel=relOf('pieceTongs');P.position.copy(room.tongsItem.localToWorld(tv1.copy(rel.p)));P.quaternion.copy(room.tongsItem.quaternion).multiply(rel.q)}
  else if(loc==='forge'){P.position.copy(PIECE_FORGE);P.quaternion.identity()}
  else if(loc==='anvil'){P.position.copy(PIECE_ANVIL);P.quaternion.identity()}
  else if(loc==='floor'){
   const body=room.pieceFall
   if(body)P.position.set(body.x,body.y,body.z)
   else P.position.fromArray(g.p.drop)
   P.quaternion.identity()
  }
  if(dt===undefined)return
  if(loc!==lastLoc){lastLoc=loc;piecePrev.copy(P.position);pieceVel=0}
  else if(dt>0){pieceVel=P.position.distanceTo(piecePrev)/dt;piecePrev.copy(P.position)}
 }
 const sync=(t,grp,on)=>{t.hp=on?1:0;if(on){t.x=grp.position.x;t.y=grp.position.y;t.z=grp.position.z;t.labelHeight=t.y+.34}}
 if(itemTargets.length){
  itemTargets[0].name=g.pieceName
  sync(itemTargets[0],P,loc==='forge'||loc==='anvil'||loc==='floor')
  sync(itemTargets[1],room.hammerItem,!g.p.hands.includes('hammer')&&g.packSlotOf('hammer')<0)
  sync(itemTargets[2],room.tongsItem,!g.p.hands.includes('tongs')&&g.packSlotOf('tongs')<0)
 }
}
function smithyFrame(dt){
 if(!room||g.floor||!room.piece)return
 poseItems(dt)
 if(menu){
  // Keep a held handle through pause without pumping via menu gestures.
  if(bellowsHand>=0)bellowsGrabY=handGroup(bellowsHand).getWorldPosition(tv1).y-rig.position.y+.22*room.stroke
  return
 }
 hotCd=Math.max(0,hotCd-dt);dipCd=Math.max(0,dipCd-dt);grindCd=Math.max(0,grindCd-dt)
 const P=room.piece,carried=g.p.loc==='hand'||g.p.loc==='tongs'
 // Stage 3, the bellows: while a hand is locked on the handle, its
 // travel IS the stroke (FORGEBOUND's latch — a full push down pumps,
 // the handle must come back up before the next stroke counts). On
 // flat, a click's pulse plays the same squeeze. Either way the
 // measured stroke poses the boards in world.js's animate().
 let stroke=0
 if(bellowsHand>=0){
  const y=handGroup(bellowsHand).getWorldPosition(tv1).y-rig.position.y
  stroke=clamp((bellowsGrabY-y)/.22,0,1)
  if(stroke>.8&&!bellowsLatch){bellowsLatch=true;doPump()}
  if(stroke<.25)bellowsLatch=false
 }else if(pumpT>=0){
  pumpT+=dt/.45;stroke=Math.sin(Math.min(1,pumpT)*Math.PI)
  if(pumpT>=1)pumpT=-1
 }
 room.stroke=stroke
 // The dip (Stage 3): the blade must be lowered INTO the water — the
 // shared inTrough test, not Stage 2's proximity. Hovering over the
 // rim does nothing; the warning for an early dip still uses reach.
 if(carried&&inTrough(P.position)){
  if(g.p.stage===7)doDip()
  else if((g.p.stage===5||g.p.stage===6)&&g.pieceHot&&dipCd<=0){dipCd=3;notify('Shape it on the anvil first — then quench',1.4)}
 }else if(carried&&P.position.distanceTo(TROUGH_C)<.58&&(g.p.stage===5||g.p.stage===6)&&g.pieceHot&&dipCd<=0){dipCd=3;notify('Shape it on the anvil first — then quench',1.4)}
 // The wheel: a carried blade held on the stone accrues passes — still
 // contact grinds carefully (press force), moving contact by its speed.
 // Contact is also what spins the wheel up (world.js reads wheelWork).
 const contact=g.p.stage===8&&carried&&onWheel(P.position)
 room.wheelWork=contact
 if(contact&&grindCd<=0){
  grindCd=.3;grindContact(pieceVel<.25?0:Math.min(pieceVel,4.5))
 }
}
// ---- Stage 8: the carried gear, posed -------------------------------------
// The sword, shield and pick are world groups posed every frame
// from the loadout state: in a hand they ride the glove; stowed,
// the sword and shield ride the carry frame's hip anchors and the
// pick rides across the back at its shoulder; the shield at home
// can also rest on its stand. Dressing is keyed (rank for the
// sword, the pick ladder's rung for the pick), like every other
// rebuild in the game. The hip/shoulder angles are first-pass
// values — how they sit is a headset judgement (STAGE8-NOTES).
const HIP_Q=[new T.Quaternion().setFromEuler(new T.Euler(2.75,0,-.15)),new T.Quaternion().setFromEuler(new T.Euler(2.75,0,.15))]
const SHIP_Q=[new T.Quaternion().setFromEuler(new T.Euler(0,-Math.PI/2,0)),new T.Quaternion().setFromEuler(new T.Euler(0,Math.PI/2,0))]
const STAND_Q=new T.Quaternion().setFromEuler(new T.Euler(0,Math.PI/2,0))
function ensureGear(){
 if(!g.floor)room.refreshShelf(g.p.shelf)
 const key=g.swordRank+'/'+g.p.grade+'/'+g.p.tiers.pick
 if(gearKey===key)return
 gearKey=key
 if(gearSword){dispose(gearSword);gearSword=null}
 if(gearPick){dispose(gearPick);gearPick=null}
 if(g.p.grade)gearSword=tool(scene,'sword',g.swordRank,true) // bare: the Stillwatch glove is the hand now
 gearPick=tool(scene,'pick',0,true,tierMat(g.p.tiers.pick,1))
 if(!gearShield)gearShield=tool(scene,'shield',0,true)
}
function poseGear(){
 ensureGear()
 const atHand=(grp,h)=>{const hg=handGroup(h);hg.getWorldPosition(grp.position);hg.getWorldQuaternion(grp.quaternion);grp.visible=true}
 if(gearSword){
  const loc=g.p.gear.sword
  if(loc==='hand0'||loc==='hand1')atHand(gearSword,+loc.slice(-1))
  else if(loc==='hip0'||loc==='hip1'){armsRig.anchor(loc,gearSword.position,gearSword.quaternion);gearSword.quaternion.multiply(HIP_Q[+loc.slice(-1)]);gearSword.visible=true}
  else if(loc==='floor')poseLoose('sword',gearSword)
  else gearSword.visible=false
 }
 if(gearShield){
  const loc=g.p.gear.shield
  if(loc==='hand0'||loc==='hand1')atHand(gearShield,+loc.slice(-1))
  else if(loc==='hip0'||loc==='hip1'){armsRig.anchor(loc,gearShield.position,gearShield.quaternion);gearShield.quaternion.multiply(SHIP_Q[+loc.slice(-1)]);gearShield.visible=true}
  else{ // its stand: visible only in the smithy it stands in
   gearShield.visible=!g.floor
   if(!g.floor){gearShield.position.copy(STAND_P);gearShield.quaternion.copy(STAND_Q)}
  }
 }
 if(gearPick){
  const loc=g.p.pickLoc
  if(loc==='hand0'||loc==='hand1')atHand(gearPick,+loc.slice(-1))
  else if(loc==='floor')poseLoose('pick',gearPick)
  else{
   const s=+loc.slice(-1)
   armsRig.anchor(loc,gearPick.position,gearPick.quaternion)
   gearPick.quaternion.multiply(tvQ.setFromEuler(tvE.set(.35,0,s?-.55:.55,'XYZ')))
   gearPick.visible=true
  }
 }
 // Held lumps ride their hand; loose ones rest where they fell.
 for(let L of lumps)if(L.heldBy>=0)atHand(L.grp,L.heldBy)
}
function swingArms(){
 // Which hands are armed, for vr.js's swing sweep: in the cave,
 // whichever hand holds the sword or the pick (either hand — the
 // hips are interchangeable); at home, the hammer hand, as ever.
 const out=[]
 if(!room)return out
 if(g.floor){
  const sh=handOfGear('sword')
  if(sh>=0&&gearSword)out.push({h:sh,grp:handGroup(sh),tip:V(0,.96+g.swordRank*.021,0),kind:'sword',thr:1.14})
  if(g.p.pickLoc.startsWith('hand')){
   const h=+g.p.pickLoc.slice(-1)
   out.push({h,grp:handGroup(h),tip:V(0,.485,-.346),kind:'pick',thr:1.14})
  }
 }else if(room.hammerItem&&g.p.hands.includes('hammer')){
  const h=g.p.hands.indexOf('hammer'),rel=relOf('hammerHand')
  out.push({h,grp:handGroup(h),tip:V(0,.4,0).applyQuaternion(rel.q).add(rel.p),kind:'hammer',thr:1.14})
 }
 return out
}
function swingContact(h,kind,line,sweep,half,speed){
 if(cd>0||menu)return false
 if(!g.floor){
  // Smithy: swings only matter for the hammer, and only onto the piece
  // resting on the anvil — physical contact, judged by game.js's rules.
  if(kind!=='hammer'||!room.piece||g.p.loc!=='anvil'||g.p.stage!==5||!g.p.hands.includes('hammer'))return false
  const c=V(-.28,1.14,-1.38)
  // Register the head crossing the ingot on the downstroke, never
  // the wrist or handle brushing past it during the return stroke.
  if(sweep.end.y<sweep.start.y&&sweep.closestPointToPoint(c,true,V()).distanceTo(c)<.27)return strikeHammer(speed)
  return false
 }
 // Stage 8: the sweeping item decides what it can hit — the sword
 // (in whichever hand swings it) cuts foes, the pick breaks veins.
 // There is no other way to land a hit in the cave.
 for(let o of room.targets){
  if(o.hp===0||dist(o)>2.42)continue
  let p
  if(o.type==='foe'&&kind==='sword')p=.395*o.model.size
  else if(o.type==='ore'&&kind==='pick')p=.57
  else continue
  const segments=kind==='pick'?[sweep]:[sweep,half,line]
  for(let height of [o.y*.61,o.y,o.y*1.35]){
    let v=V(o.x,height,o.z)
    for(let seg of segments){
     if(seg.closestPointToPoint(v,true,V()).distanceTo(v)<p)return use(o,true,speed)
    }
  }
 }
 return false
}
function pan(o){
 return clamp(((o.x-eye.x)*-look.z+(o.z-eye.z)*look.x)/Math.max(.1,dist(o)),-1,1)
}
function enemies(dt){
 if(!g.floor)return
 if(idle){
   for(let f of g.foes)f.model.root.rotation.y=Math.atan2(eye.x-f.x,eye.z-f.z)
   return
 }
 for(let f of g.foes){
  if(!f.hp)continue
  let d=dist(f),dx=(eye.x-f.x)/(d||1),dz=(eye.z-f.z)/(d||1)
  f.model.root.rotation.y=Math.atan2(dx,dz)
  if(!f.awake){
   if(d<(g.floor===1?6.85:5.37)||g.run.kills>0||f.boss){f.awake=true;fx('snarl',pan(f),.7)}
   else continue
  }
  f.stun=Math.max(0,f.stun-dt);f.flash=Math.max(0,f.flash-dt);f.swing=Math.max(0,f.swing-dt)
  if(f.stun>0)continue
  f.cool-=dt
  const range=f.boss?1.6:1.23
  if(f.wind>0){
    f.wind=Math.max(0,f.wind-dt)
    if(!f.wind){
     f.swing=.264;f.cool=f.boss?.93:1.354
     if(d<=range+.39&&warn<=0){
      // Stage 8: blocking is physical — the blow is stopped when
      // it actually meets the drawn shield: arms.js's blockTest
      // against the shield hand's real position. A stowed shield
      // (or one left on its stand) blocks nothing. Flat play keeps
      // its guard button as the shield-raise, but the button only
      // works with the shield actually in hand (setGuard refuses
      // otherwise) and the facing test stands in for the shield's
      // position on a screen. A block that connects within ~0.25 s
      // of the shield coming up into the blow's path (or of the
      // flat parry window) keeps the old timed-parry stun.
      const sh=handOfGear('shield')
      let block=false
      if(sh>=0){
       handGroup(sh).getWorldPosition(tv1)
       block=blockTest(tv1,eye,f)
       if(!vr&&guard)block=block||(-dx*look.x-dz*look.z>-.15)
      }
      if(block){
       const parryBlock=parry>0||(t-shieldRaiseT<=.25)
       f.stun=parryBlock?1.49:.58
       notify(parryBlock?'Parried   ·   Counter now':'Blocked',.771)
       fx('parry',-.48);buzz(.77,87,sh===0?'left':'right');room.emit(f.x,f.y,f.z,0xffcf76)
      }else{
       g.hp=Math.max(0,g.hp-f.damage);hitFade=.66;warn=.57
       fx('hurt');buzz(1,123,'left');notify('−'+f.damage+' health',.67)
       if(!g.hp){home();return}
      }
     }
    }
  }else if(d>range&&f.swing<=0){
   let speed=(g.run.slow?.8:1)*(f.brute?.78:1)*(1.037+g.floor*.116)
   let x=dx*speed,z=dz*speed
   for(let j of [...g.foes,...g.seams]){
     if(j===f||j.hp===0)continue
     const a=f.x-j.x,b=f.z-j.z,k=Math.hypot(a,b),min=j.type==='foe'?.754:.924
     if(k<min&&k>.001){
      x+=a/k*(min-k)*4;z+=b/k*(min-k)*4
      if(j.type==='ore'){x+=dz*.84;z-=dx*.84}
     }
   }
   f.x+=x*dt;f.z+=z*dt;f.age+=dt
  }else if(f.cool<=0){
    f.wind=f.boss?.623:.84;fx('snarl',pan(f),.42)
  }
 }
}
function hud(){
 const r=bag()
 stat('hp',g.hp+' / '+g.maxHP);$('life').firstChild.style.width=100*g.hp/g.maxHP+'%'
 for(let k of ['gold','iron','crystal'])stat(k,r[k])
 stat('goal',g.objective)
 $('hurt').style.opacity=hitFade
 $('gateLink').hidden=!!(g.floor?!g.complete:g.p.stage)
 stat('gateLink',g.floor?'Gate':'Mines')
 stat('do',walk?'Approaching '+walk.o.name.toLowerCase():actionName(selected))
}
function approachTarget(dt){
 let {o,to}=walk
 if(o.hp===0){walk=null;return}
 let delta=to.clone().sub(eye);delta.y=0
 let d=delta.length(),factor=Math.min(1,dt*10)
 yaw+=Math.atan2(Math.sin(Math.atan2(eye.x-o.x,eye.z-o.z)-yaw),Math.cos(Math.atan2(eye.x-o.x,eye.z-o.z)-yaw))*factor
 pitch+=(Math.atan2(o.y-eye.y,Math.max(.94,dist(o)))-pitch)*factor
 if((walk.timeout-=dt)<0){walk=null;notify('Move closer for a clear path',1.2);return}
 if(d<.1||dist(o)<(o.type==='foe'?1.44:1.28)){
  walk=null;use(o);return
 }
 let k=Math.min(1,dt*4.2/d)
 move(delta.x*k,delta.z*k)
}
function screenInput(dt){
 let x=joy.x+Number(!!pressed.KeyD)-Number(!!pressed.KeyA),z=joy.z+Number(!!pressed.KeyS)-Number(!!pressed.KeyW)
 if(x||z){
   walk=null
   const v=V(x,0,z).applyAxisAngle(V(0,1,0),yaw)
   v.multiplyScalar((guard?1.42:2.63)*dt/Math.max(1,v.length()))
   move(v.x,v.z)
 }
 if(pressed.ArrowLeft)yaw+=dt*2
 if(pressed.ArrowRight)yaw-=dt*2
 if(pressed.ArrowDown)pitch-=dt*1.67
 if(pressed.ArrowUp)pitch+=dt*1.67
 if(walk)approachTarget(dt)
 pitch=clamp(pitch,-1.35,1.31)
 rig.rotation.y=yaw;cam.rotation.set(pitch,0,0);capture()
 selected=walk?.o||focus()
}
function arms(){
 let a=Math.sin(clamp(attack/.315,0,1)*pi),s=weapon==='sword'
 if(vr){
   left.visible=!!xr.hands.left?.grip.visible&&!menu
   right.visible=!!xr.hands.right?.grip.visible&&!menu
   // The glove, tool, grip tests and physical strike share one pose.
   // Menu pointers remain on the unmodified XR target rays.
   const hands=menu?.handDraft||prefs.handPose
   applyHandPose(right,hands[1],-.47-.65*a,s?.08+.64*a:0)
   applyHandPose(left,hands[0],-.21)
   return
 }
 let w=clamp(cam.aspect,.58,1.58),bob=Math.sin(step*pi/.83)*.012
 right.visible=true;left.visible=!!g.floor
 let k=cam.aspect<.8?.62:.79
 right.scale.setScalar(k);left.scale.setScalar(k)
 right.position.set((s?.298:.257)*w-(s?.44:.16)*a,-.295+bob-.032*a+Math.sin(t*2)*.004,-.55-.176*a)
 left.position.set(-(.292*w)+(guard?.206:0),guard?-.111:-.367+bob,-.48)
 left.rotation.set(guard?.07:-.45,-.49,0)
 right.rotation.set((s?-.762:-.64)-1.14*a,-.072,s?-.078+1.32*a:.159+.21*a)
 if(weapon==='hammer'){
  right.rotation.set(-.35-.73*a,-.05,.25+.14*a)
  right.position.set(.241*w-.244*a,-.25+.082*a,-.49-.295*a)
 }
 if(weapon==='tongs'&&g.p.stage===8){
  right.rotation.set(-1.02+.236*a,-.14,.48+a*.21)
  right.position.y+=a*.161
 }
}
function frame(time,xframe){
 if(!playing||!room)return
 const real=last?clamp((time-last)/1000,0,.6):.016,dt=Math.min(vr?.057:.112,real);last=time
 if(menu&&!vr)return
 if(!menu){
   t+=dt;cd=Math.max(0,cd-real);attack=Math.max(0,attack-real);warn-=dt;parry-=dt
   hitFade=Math.max(0,hitFade-dt*1.68)
   if(noticeTime>0&&(noticeTime-=real)<=0){stat('toast','')}
 }
 if(vr){if(xr.step(dt,xframe)===false)return}
 else screenInput(dt)
 if(!playing||!room)return
 capture()
 { // Stage 8: the parry window — remember the moment the drawn
   // shield comes up into the front arc; a block that connects
   // within ~0.25 s of it keeps the timed-parry stun.
  const sh=handOfGear('shield')
  let raised=false
  if(sh>=0&&g.floor){handGroup(sh).getWorldPosition(tv1);tv1.sub(eye);const l=tv1.length();raised=l>.08&&l<.95&&(tv1.x*look.x+tv1.z*look.z)/l>.5}
  if(raised&&!shieldWasRaised)shieldRaiseT=t
  shieldWasRaised=raised
 }
 if(!menu){
  stepDrops(dt)
  enemies(dt)
  const heatEvent=g.heat(real)
  if(heatEvent==='ready'){refreshPiece(room,g);equip();fx('parry');notify('In the green — take the ingot out!',2.2)}
  else if(heatEvent==='scrap'){refreshPiece(room,g);equip();fx('down');notify(g.msg,2.6);g.msg=''}
  else refreshPiece(room,g)
  const toolKeyBefore=room.toolKey
  refreshTools(room,g) // Stage 5: a bought rung re-dresses its tool the frame the shop closes — keyed, so this is free every other frame
  if(room.toolKey!==toolKeyBefore)syncPackVisuals() // Stage 6: a re-dress rebuilds the tool group at the room root — if that tool is sitting in the pack, the rebuild just pulled it out of its slot, so the pack sync puts the new group straight back
  if(Math.random()<dt*2.1){
    let f=room.fires[Math.floor(Math.random()*room.fires.length)]
    fx('coal',pan(f),Math.min(.8,1.54/(dist(f)+.3)))
  }
  animate(room,g,t,dt,eye,selected)
  if(!vr)hud()
 }
 if(menu)for(const o of room.targets)o.tag.visible=false
 arms();smithyFrame(real);armsFrame(real);renderer.render(scene,cam)
}
function armsFrame(dt){
 // Stage 8: the Stillwatch arms follow the head and the two hand
 // anchors (the left/right groups — posed by arms() on flat, by
 // the XR grips in VR), the gloves clenching on whatever each hand
 // is holding or gripping; then the carried gear and the pack are
 // posed off the same frame's anchors.
 if(!armsRig)return
 cam.getWorldPosition(headProxy.position);cam.getWorldQuaternion(headProxy.quaternion)
 for(let h=0;h<2;h++){const hg=handGroup(h);hg.getWorldPosition(gripProxy[h].position);hg.getWorldQuaternion(gripProxy[h].quaternion)}
 const held=h=>vrGrip[h]||!!heldItem(h)
 armsRig.update(headProxy,gripProxy[0],gripProxy[1],held(0),held(1),dt)
 storageFeedback(0);storageFeedback(1)
 poseGear()
 if(pack)posePack()
}
function flatGuard(){
 // Stage 8, flat: the guard control raises the shield — drawing
 // it into the left hand first if it is stowed ON A HIP, the only
 // place a carried shield can be drawn from. drawGear itself has
 // no location gate (the VR caller, loadoutGrip, gates by reach),
 // so this caller gates by location: a shield left on its stand
 // at home stays there — you descend with what you carry, and no
 // input reaches back up the mine for gear left behind.
 if(handOfGear('shield')<0){
  const loc=g.p.gear.shield
  if(loc!=='hip0'&&loc!=='hip1'){notify(loc==='stand'?'The shield is on its stand at home':'Your left hand is busy',1.2);return}
  if(g.drawGear(0,'shield'))equip();else{notify('Your left hand is busy',1.2);return}
 }
 setGuard(true)
}
function screenAct(x,y){
 mouse.set(x/innerWidth*2-1,1-y/innerHeight*2)
 cam.updateMatrixWorld();aimRay.setFromCamera(mouse,cam)
 let o=targetRay(aimRay.ray.origin,aimRay.ray.direction)
 if(!o&&Math.hypot(mouse.x,mouse.y)<.24)o=focus()
 use(o)
}
function bind(){
 $('play').onclick=()=>pickStart(false);$('vr').onclick=()=>pickStart(true)
 $('guide').onclick=()=>guide();$('settings').onclick=settings
 $('mute').onclick=()=>toggle('sound')
 $('full').onclick=async()=>{
  try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
  catch{showMenu('Display','Full screen','This browser manages full screen itself. Rotate to landscape for a wider view.',[option('Back',hideMenu)])}
 }
 $('close').onclick=back
 $('gateLink').onclick=gate
 $('pauseBtn').onclick=pause;$('tool').onclick=switchTool;$('do').onclick=()=>use(focus())
 $('block').onpointerdown=e=>{$('block').setPointerCapture(e.pointerId);flatGuard()}
 $('block').onlostpointercapture=()=>setGuard(false)
 $('stick').onpointerdown=e=>{$('stick').setPointerCapture(e.pointerId);stick(e)}
 function stick(e){
  let b=$('stick').getBoundingClientRect(),x=(e.clientX-b.left)/b.width*2-1,z=(e.clientY-b.top)/b.height*2-1,d=Math.max(1,Math.hypot(x,z))
  joy={x:x/d,z:z/d};$('stick').firstChild.style.transform='translate('+joy.x*27+'px,'+joy.z*27+'px)'
 }
 $('stick').onpointermove=e=>{if($('stick').hasPointerCapture(e.pointerId))stick(e)}
 $('stick').onlostpointercapture=()=>{joy={x:0,z:0};$('stick').firstChild.style.transform=''}
 el.oncontextmenu=e=>e.preventDefault()
 el.onpointerdown=e=>{
  if(menu||vr||!playing)return
  el.setPointerCapture(e.pointerId)
  if(e.button===2){flatGuard();return}
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,m:0}
 }
 el.onpointermove=e=>{
  if(!drag||drag.id!==e.pointerId||menu)return
  let dx=e.clientX-drag.x,dy=e.clientY-drag.y
  drag.x=e.clientX;drag.y=e.clientY;drag.m+=Math.abs(dx)+Math.abs(dy)
  if(drag.m>4){walk=null;yaw-=dx*.0053;pitch=clamp(pitch-dy*.0048,-1.35,1.32)}
 }
 el.onpointerup=e=>{
  if(e.button===2){setGuard(false);return}
  if(drag&&e.pointerId===drag.id&&drag.m<9&&!menu)screenAct(e.clientX,e.clientY)
  drag=null
 }
 el.onpointercancel=()=>{drag=null;setGuard(false)}
 document.addEventListener('keydown',e=>{
   if(e.code==='Escape'){if(menu)back();else if(playing)pause();return}
   if(!playing||menu||vr)return
   if(e.code==='Space'||e.code.startsWith('Arrow'))e.preventDefault()
   pressed[e.code]=true
   if(e.code==='KeyQ'&&!e.repeat)(g.floor?pickToggle():switchTool())
   if(e.code==='KeyE'||e.code==='Space')use(focus())
   if(e.code==='ShiftLeft'||e.code==='ShiftRight')flatGuard()
 })
 document.addEventListener('keyup',e=>{delete pressed[e.code];if(e.code.startsWith('Shift'))setGuard(false)})
 window.addEventListener('blur',()=>{if(playing&&!menu&&!vr)pause()})
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden&&!vr){$('music').pause();if(playing&&!menu)pause()}
  else if(playing)listen(prefs)
 })
 document.addEventListener('pointerdown',()=>listen(prefs),{once:true})
 window.addEventListener('resize',resize)
 if(!document.fullscreenEnabled)$('full').hidden=true
 for(let i=0;i<50;i++){
  let x=document.createElement('i'),a=Math.random()
  x.style.cssText='width:'+(1+a*1.9)+'px;height:'+(2+a*3.61)+'px;left:'+Math.random()*100+'%;animation-duration:'+(6+Math.random()*12)+'s;animation-delay:'+(-Math.random()*18)+'s'
  $('sparks').append(x)
 }
 if(mostRecent(store))statPlay()
 function statPlay(){$('play').querySelector('span').textContent='Continue'}
 detect();audioSettings()
}
bind()
