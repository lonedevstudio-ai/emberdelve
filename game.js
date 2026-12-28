// Game rules independent of rendering, browser APIs and input method.
export const supplies = [
  ['Bellows','Smelt iron 30% faster per rank.',12],
  ['Forge hammer','One fewer strike at the anvil per rank.',16],
  ['Tempering salts','Add 2 damage per rank to every blade.',22],
  ['Diamond whetstone','One fewer pass at the stone per rank.',15],
  ['Steel pick','Extract an extra ore per vein per rank.',18],
  ['Mail shirt','Gain 20 maximum health per rank.',24]
]
export const relics = [
  ['Blood opal','Recover 12 health on each kill.','leech'],
  ['Frost sigil','Slow goblins by 20%.','slow'],
  ['Cinder rune','Add 4 damage to each strike.','fire'],
  ['Hoard charm','Earn 5 more gold per kill.','hoard'],
  ['Iron heart','Heal now and gain 35 maximum health.','heart'],
  ['Stone tooth','A single blow breaks each vein.','miner']
]
// Stage 5: FORGEBOUND's ten-tier ladders replace four of the six old
// upgrades (Bellows, Forge hammer, Diamond whetstone, Steel pick) and
// add the tongs, which never had an upgrade. Tempering salts (up[2])
// and Mail shirt (up[5]) have no FORGEBOUND counterpart and stay
// two-rank extras, bought with buy() as before. Names and prices are
// FORGEBOUND's own; each price array is indexed by the rung you stand
// on (price[t] buys rung t+1), so the starter rung of hammer, tongs,
// bellows and stone costs 0 — those tools are owned from the start.
// The pickaxe's 60-gold first rung is FORGEBOUND's buy-your-first-pick
// price; Emberdelve miners start with their pick (tier 1), so it is
// never charged here. The whetstone is the one ladder FORGEBOUND does
// not have: grind speed gets a ladder of its own rather than riding on
// the tongs or bellows, because the stone is a station of its own and
// Emberdelve already owned a whetstone upgrade. Its names follow the
// same material ladder, its prices sit with the tongs', and its first
// three steps are the old ranks' steps exactly (19/22/25), so a
// migrated whetstone bites exactly as hard as the one it replaces.
export const HAMMER_GAIN=[5.5,7,8.5,9.8,11.2,12.6,14,15.5,17,18.5] // FORGEBOUND: shaping per hot hit
export const HAMMER_SCALE=[1,1.09,1.18,1.22,1.26,1.3,1.34,1.38,1.42,1.46] // FORGEBOUND: the hammer head grows a touch per rung
export const PICK_DMG=[1,1,1.5,1.5,2,2,2.5,3,3.5,4] // FORGEBOUND: rock damage per swing — a 4 hp vein breaks in 4,4,3,3,2,2,2,2,2,1 swings
export const PICK_BONUS=[0,0,0,1,1,1,2,2,2,3] // FORGEBOUND: extra pieces shaken loose when a vein is mined out
export const TONGS_REACH=[0,.22,.27,.32,.37,.42,.47,.52,.57,.62] // FORGEBOUND: added clamp reach, metres — rung 2 keeps the Long-Reach pair's +0.22
export const TONGS_KEEP=[1,.9,.85,.8,.74,.68,.62,.56,.5,.44] // FORGEBOUND: metal cooling-rate multiplier while carried in the tongs
export const BELLOWS_PUMP=[10,15,19,23,27,31,35,39,43,48] // FORGEBOUND: heat per full stroke — rung 2 keeps the Grand Bellows' 15
export const BELLOWS_DECAY=[.55,.28,.25,.22,.2,.18,.16,.14,.12,.1] // FORGEBOUND: forge heat fade — rung 2 keeps the Grand Bellows' 0.28
export const BELLOWS_COOL=[.97,.63,.6,.57,.54,.51,.48,.46,.44,.42] // FORGEBOUND: loose-metal cooling rate — rung 2 keeps the Grand Bellows' 0.63
export const BELLOWS_COOK=[1,.7,.67,.64,.61,.58,.55,.52,.5,.48] // FORGEBOUND: cook-climb multiplier — steadier heat, wider green window
export const BELLOWS_SCALE=[1,1.16,1.19,1.22,1.25,1.28,1.31,1.34,1.37,1.4] // FORGEBOUND: the bellows grow per rung
export const BELLOWS_SKIN=[0x8a5a2b,0x7a4a26,0x6e4436,0x74553a,0x8a6a35,0x9aa5ad,0x7fb6c4,0x5a6e64,0x7a6ab0,0xb05a28] // FORGEBOUND: the leather re-dyed toward each rung's metal
export const GRIND_STEP=[19,22,25,28,31,34,37,40,43,46] // sharpness per careful pass: the old ranks' 19+3×rank, extended up the ladder
export const ladders={
 hammer:{noun:'Forge hammer',names:["Smith's",'Journeyman','Master','Hardened Steel','Bronze-Gilt','Silversteel','Mithril','Adamantine','Starfall','Emberheart'],price:[0,90,200,380,700,1200,1900,3000,4800,12000]},
 pick:{noun:'Pickaxe',names:['Iron','Steel','Hardened Steel','Bronze-Gilt','Silversteel','Mithril','Adamantine','Starfall','Emberheart','Heavenforged'],price:[60,150,320,600,1000,1600,2500,4000,6500,10000]},
 tongs:{noun:'Tongs',names:["Smith's",'Long-Reach','Hardened Steel','Bronze-Gilt','Silversteel','Mithril','Adamantine','Starfall','Emberheart','Heavenforged'],price:[0,110,240,450,800,1350,2100,3300,5200,8500]},
 bellows:{noun:'Bellows',names:["Smith's",'Grand','Hardened','Bronze-Bound','Silversteel','Mithril','Adamantine','Starfall','Emberheart','Heavenforged'],price:[0,120,260,500,900,1500,2400,3800,6000,9500]},
 stone:{noun:'Whetstone',names:["Smith's",'Diamond','Hardened Steel','Bronze-Gilt','Silversteel','Mithril','Adamantine','Starfall','Emberheart','Heavenforged'],price:[0,100,230,430,780,1300,2050,3200,5000,8200]}
}
export function ladderBlurb(fam,tier){
 // The bonus at a rung, in plain words — FORGEBOUND's wall-sign text,
 // adapted to Emberdelve's numbers. The shop shows the NEXT rung's.
 if(tier===1&&fam!=='pick')return 'Your starting tool — the ladder starts here'
 if(fam==='hammer')return 'Shapes in '+Math.max(1,Math.round(27.5/HAMMER_GAIN[tier-1]))+' hot strikes · grade luck +'+(tier-1)+'%'
 if(fam==='pick'){const hits=Math.ceil(4/PICK_DMG[tier-1]),bp=PICK_BONUS[tier-1];return 'Veins crack in '+hits+' swing'+(hits>1?'s':'')+(bp?' · +'+bp+' extra ore shaken loose per vein':' · a truer, harder swing')}
 if(fam==='tongs')return 'Reach +'+Math.round(TONGS_REACH[tier-1]*100)+'cm · metal cools '+Math.round((1-TONGS_KEEP[tier-1])*100)+'% slower in the grip'
 if(fam==='bellows')return 'Pump +'+BELLOWS_PUMP[tier-1]+' heat a stroke · forge heat fades '+Math.round((1-BELLOWS_DECAY[tier-1]/.55)*100)+'% slower'
 return 'The stone bites +'+Math.round((GRIND_STEP[tier-1]/19-1)*100)+'% a pass — fewer passes to the green'
}
export const SHELF_SIZE=5
export const swordNames=['Worn shortsword','Hearthsteel','Wolf’s tooth','Cinderbrand','Kingsunder','Starforged','Ashen crown']
export const zones=['Copper Hollows','Lantern Deep','Cobalt Vault','The Fault','Throne of Ash']
export const stages=['stock','load','heat','take','place','hammer','lift','water','stone']
export const stations=['chest','forge','forge','forge','anvil','anvil','anvil','water','stone']
export const instruction=['Take raw ore from the ore bin','Carry the ore to the forge','Pump the bellows to heat the ingot','Lift the hot ingot with tongs','Lay the ingot on the anvil','Hammer the glowing blade','Lift the blade with tongs','Quench the blade in water','Sharpen the edge on the stone']
export function random(seed) {
  return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
}
export function fresh(){
  // Stage 4: a new game seeds the bins — 3 iron in the ore bin (a first
  // blade's worth at rank 0) and 3 coal in the coal bin. After that the
  // bins only fill from what is mined and banked at the gate.
  return {rank:0,iron:3,crystal:0,gold:0,coal:3,looseCoal:0,looseAzurite:0,fuelReady:false,up:[0,0,0,0,0,0],tiers:{hammer:1,pick:1,tongs:1,bellows:1,stone:1},runs:0,wins:0,best:0,kills:0,stage:0,n:0,heat:0,alloy:false,blades:0,
  temp:0,cook:0,cookQ:.25,cookDone:false,quenchQ:0,grind:0,grindQ:.25,hot:0,cold:0,tot:0,grade:'',gradeDmg:0,swordRank:null,shelf:Array(SHELF_SIZE).fill(null),
  loc:'none',by:-1,hands:['',''],clamp:false,drop:[-2.28,.07,-1.55],
  // Stage 6: the physical backpack's 27 slots (null or a descriptor:
  // {k:'hammer'} / {k:'tongs'} / {k:'piece'} / {k:'blade',grade,
  // gradeDmg,rank}), the order board's state, the ready blades forged
  // for it, the forge-target flag, and the taught item positions
  // (p.pos[key] = {p:[x,y,z], q:[x,y,z,w]} — only the pairings the
  // player has taught; the rest read POS_DEF below). posV bumps on
  // every teach/reset so main.js can cache the converted transforms.
  pack:Array(27).fill(null),order:null,ordersDone:0,stockBlades:[],forOrder:false,pos:{},posV:0,
  // Each piece has a single location. Floor coordinates belong to the
  // current room. A transition keeps loose gear loose at the next entrance.
  gearDrop:{sword:null,pick:null},
  gear:{sword:'none',shield:'stand'},gearHome:{sword:'hip1',shield:'hip0'},
  pickLoc:'shoulder1',packLoc:'hook',packBy:-1}
}
// Stage 6 teach-the-game positions: the smithy pairings Emberdelve's
// physical layer actually has. A saved value is the item's transform
// relative to its anchor (the hand, or the tongs for the clamped
// piece), captured at the grab the player chose. The defaults
// reproduce Stage 2's hard-coded poses EXACTLY — piece in hand rode
// at (0,.13,-.03) with the hand's own angle, the clamped piece sat
// at the tongs' (0,.5,0) tip point, tools rode at the grip itself —
// so an untaught game plays identically to Stage 5.
export const POS_KEYS=['pieceHand','pieceTongs','hammerHand','tongsHand']
export const POS_LABEL={pieceHand:'Piece in Hand',pieceTongs:'Piece in Tongs',hammerHand:'Hammer in Hand',tongsHand:'Tongs in Hand'}
export const POS_DEF={pieceHand:{p:[0,.13,-.03],q:[0,0,0,1]},pieceTongs:{p:[0,.5,0],q:[0,0,0,1]},hammerHand:{p:[0,0,0],q:[0,0,0,1]},tongsHand:{p:[0,0,0],q:[0,0,0,1]}}
const posVecOk=(v,n)=>Array.isArray(v)&&v.length===n&&v.every(Number.isFinite)
export function posEntryOk(e){return e&&typeof e==='object'&&posVecOk(e.p,3)&&posVecOk(e.q,4)&&Math.hypot(...e.q)>.01}
// Stage 6 orders: FORGEBOUND's pay table (Rough 30 · Fine 55 ·
// Masterwork 95), plus 15 gold per rank of the delivered blade —
// Emberdelve's blades have ranks FORGEBOUND's don't.
export const GRADE_PAY={Rough:30,Fine:55,Masterwork:95}
export const GRADE_RANK={Rough:0,Fine:1,Masterwork:2}
// Stage 1 quality core (FORGEBOUND rules in Emberdelve's idiom): the workpiece
// carries a real temperature, a cook %, a sharpness % and per-stage quality
// scores. Bands mirror FORGEBOUND: cook and grind are perfect in the 70–80
// green, poor outside it, and 100 ruins the piece (scrap / a broken blade).
export const GREEN=[70,80],HOT_ENOUGH=28,QUENCH_BAND=[45,70]
export const CAVE_ENTRY_Z=4.43

// Enemies and ore use the same seeded path. Separate any shared cells
// before building models and lights, without drawing more random numbers.
function clearSpawns(seams,foes){
 const placed=[]
 for(const obj of [...seams,...foes]){
  const ore=obj.type==='ore',radius=ore?.79:obj.boss?.72:.56
  const clear=(x,z)=>Math.hypot(x,z)<=4.4&&
   Math.hypot(x,z-CAVE_ENTRY_Z)>=(ore?1.6:2.2)&&
   placed.every(p=>Math.hypot(x-p.x,z-p.z)>=radius+p.radius)
  if(!clear(obj.x,obj.z)){
   // Search outwards from the intended position. The small rings
   // preserve the path even if the walk visited very few cells.
   let found=false
   for(let ring=1;ring<=36&&!found;ring++){
    const count=ring*6
    for(let i=0;i<count;i++){
     const a=i*2*Math.PI/count
     const x=obj.x+.25*ring*Math.cos(a),z=obj.z+.25*ring*Math.sin(a)
     if(clear(x,z)){obj.x=x;obj.z=z;found=true;break}
    }
   }
  }
  placed.push({x:obj.x,z:obj.z,radius})
 }
}

export function level(seed,floor){
  const rand=random(seed+floor*7331)
  const foes=[],seams=[]
  for(let i=0;i<[1,2,2,3,2][floor-1];i++){
    const boss=floor===5&&i===0
    const brute=!boss&&floor>1&&(rand()<.36||i===1)
    const hp=boss?148:15+7*floor+(brute?14:0)
    foes.push({type:'foe',x:(boss?0:i===0?1.12:i===1?-2.5:2.42)+rand()*.72,z:(i? -3.6: -.7)-rand()*1.5,
      name:boss?'Grimjaw':brute?'Goblin brute':'Goblin raider',hp,max:hp,brute,boss,
      damage:boss?26:brute?19:10+floor,cool:1.3+i*.5,wind:0,stun:0,flash:0,age:0,swing:0,awake:false})
  }
  for(let i=0;i<3+(floor%2===0?1:0);i++){
    const rare=i===2
    const p=[[-1.58,1.79],[3.54,-.85],[-3.65,-2.1],[3,2.8]][i]
    if(floor>1){
      let variant=(seed+floor)%3
      if(variant===0)p[1]*=.59
      if(variant===1&&i!==0)p[1]+=i===1?1.15:-.77
      if(variant===2)p[0]*=-1
    }
    seams.push({type:'ore',x:p[0]+rand()*.55-.275,z:p[1]+rand()*.62-.31,rare,
      hp:rare?4:3,max:rare?4:3,name:rare?'Azurite':'Iron ore',yield:rare?1:3+Math.floor(rand()*2)})
  }
  // Stage 6 cave variety: FORGEBOUND's random-walk carving, as the
  // plan framed it — dressing, not a new place. Depths 2 and 4 lay
  // their foes and seams along a path walked from the entry: start
  // at the gate-side cell, step in random compass directions on a
  // 1.05 m grid, never leaving the chamber's walkable radius, and
  // remember every cell stepped on. The walk is connected by
  // construction, so everything placed on it is reachable on foot;
  // foes spread over the walk's middle, seams toward its far end.
  // Counts, hp, yields and the boss are untouched — depths 1, 3 and
  // the boss depth 5 keep the seeded chamber layout above, and the
  // walk is a pure function of (seed, floor), so a depth is the
  // same every time it is entered within a run.
  if(floor===2||floor===4){
    const wr=random(seed+floor*7331+999983)
    const cells=[[0,4]],seen=new Set(['0,4'])
    let cx=0,cz=4
    for(let s=0;s<80&&cells.length<16;s++){
      const d=[[1,0],[-1,0],[0,1],[0,-1]][Math.floor(wr()*4)],nx=cx+d[0],nz=cz+d[1]
      if(Math.hypot(nx,nz)>4)continue
      cx=nx;cz=nz
      const k=cx+','+cz
      if(!seen.has(k)){seen.add(k);cells.push([cx,cz])}
    }
    const spot=(list,i,n)=>list[Math.min(list.length-1,Math.floor((i+1)*list.length/(n+1)))]
    foes.forEach((f,i)=>{const c=spot(cells,i,foes.length);f.x=c[0]*1.05+(wr()-.5)*.3;f.z=c[1]*1.05+(wr()-.5)*.3})
    const far=[...cells].reverse()
    seams.forEach((s,i)=>{const c=spot(far,i,seams.length);s.x=c[0]*1.05+(wr()-.5)*.3;s.z=c[1]*1.05+(wr()-.5)*.3})
  }
  clearSpawns(seams,foes)
  return {foes,seams}
}
export class Game{
  constructor(data){
    this.p=Object.assign(fresh(),data);this.floor=0;this.run=null
    this.changed=()=>{};this.msg=''
    // Legacy saves (pre-Stage-1) have no temp/cook fields: fresh() defaults
    // fill them, and a work-in-progress keeps its stage with a plausible heat
    // so an old half-made blade still finishes instead of starting cold-dead.
    if(data&&data.temp===undefined&&this.p.stage){
      const s=this.p.stage
      // Stage 1 is loaded into the forge but not yet heated (stage 2 is
      // the heating), so it starts cold like a fresh load — a hot temp
      // with cook 0 sat above heat()'s follow threshold and crawled.
      this.p.temp=s===1?0:s===2?62:s<5?78:s===5?64:s<7?46:18
      if(s>=3)this.p.cook=72
      if(s>=3)this.p.cookQ=1
      if(s>=3)this.p.cookDone=true
      if(s>=8)this.p.grind=40
    }
    // Stage 2: the workpiece and the tools became physical. A pre-Stage-2
    // save has no loc/hands: seat the piece where its stage says it rests
    // (forge, anvil, or the floor in front of the station it was heading
    // to) with both hands empty, so an old half-made blade can be picked
    // up — in tongs if it is hot — and finished exactly as before.
    if(data&&data.loc===undefined){
      const s=this.p.stage
      this.p.loc=s===0?'none':s===2||s===3?'forge':s===5||s===6?'anvil':'floor'
      this.p.drop=s===4?[-2.28,.07,-1.55]:[-.28,.07,-.55]
      this.p.hands=['',''];this.p.clamp=false;this.p.by=-1
    }
    // Stage 5: the ten-tier ladders. A save from before them has no
    // tiers field: each purchased upgrade rank becomes the next rung
    // up from the starter tool — rank 0/1/2 → tier 1/2/3, FORGEBOUND's
    // own precedent (Iron Pickaxe = tier 1, Steel = 2; the starter,
    // Journeyman and Master hammers = tiers 1/2/3; the Grand Bellows
    // = tier 2). The tongs never had an upgrade: they start at tier 1.
    // Nobody is charged again for a rung they already own — the next
    // purchase is always the rung above — and at the migration rungs
    // the effects match or better the old ranks (STAGE5-NOTES has the
    // table). Salts (up[2]) and Mail shirt (up[5]) are not ladders
    // and keep their ranks exactly as they were.
    if(data&&data.tiers===undefined){
      const u=this.p.up||[]
      this.p.tiers={hammer:1+(u[1]||0),pick:1+(u[4]||0),tongs:1,bellows:1+(u[0]||0),stone:1+(u[3]||0)}
    }
    this.validateItems('load')
    this.tidyMaterials()
    // Stage 7 (checker Pass 3, then Pass 1 restarted): hp is read
    // from maxHP only AFTER the load sweep has repaired the Mail
    // rank — never before it. The constructor once read it on its
    // first line, which sized hp for health the player does not
    // have when up[5] was corrupt (2080, 130, 20, NaN) — and THREW
    // outright when up itself was null or missing, because null[5]
    // cannot be indexed at all: construction bricked before the
    // sweep that exists to repair it could run. So hp stays unset
    // until here. validateItems' own reconciliation already set it
    // (its up[] sweep runs before its hp lines, so its maxHP reads
    // are post-sweep too), and this assignment re-asserts the
    // constructor's contract — load means full health; hp is never
    // part of the saved data. Identical for every legitimate save;
    // exact for a corrupt one. (validateItems itself only clamps
    // hp down to the swept cap, never raises it: a damaged player's
    // health is not the sweep's to restore.)
    this.hp=this.maxHP
  }
  get maxHP(){return 100+20*this.p.up[5]+(this.run?.heart||0)*35}
  // Smithing progress prices the next recipe. A retrieved sword keeps
  // the rank it actually had when forged, even after later upgrades.
  get swordRank(){return this.p.swordRank??this.p.rank}
  get damage(){return 9+this.swordRank*5+this.p.up[2]*2+(this.run?.fire||0)*4+(this.p.gradeDmg||0)}
  get cost(){return 3+this.p.rank}
  get needGem(){return this.p.rank>=2?this.p.rank-1:0}
  get stock(){return this.p.iron>=this.cost&&this.p.crystal>=this.needGem}
  get blade(){return swordNames[this.swordRank]}
  get shopPrice(){return i=>supplies[i][2]*(this.p.up[i]+1)}
  get complete(){return !this.foes.some(f=>f.hp>0)}
  get won(){return this.floor===5&&this.complete}
  // Stage 5: the old rank getters read the ladders now. heatTime and
  // passes are nominal estimates kept for compatibility (nothing in
  // the loop drives off them); hits is live — it is FORGEBOUND's
  // HAMMER_GAIN table expressed in Emberdelve's strike count: 27.5 is
  // the starter hammer's five strikes at 5.5 shaping each, so tiers
  // 1–3 need 5/4/3 strikes, exactly the old ranks' counts, and the
  // ladder keeps thinning them to a single strike at tier 10.
  get heatTime(){return Math.round(40/BELLOWS_PUMP[this.p.tiers.bellows-1]*10)/10}
  get hits(){return Math.max(1,Math.round(27.5/HAMMER_GAIN[this.p.tiers.hammer-1]))}
  get passes(){return Math.max(1,Math.round(76/GRIND_STEP[this.p.tiers.stone-1]))}
  tierPrice(fam){const L=ladders[fam],t=this.p.tiers[fam];return L&&t<10?L.price[t]:null}
  get nextStation(){return stations[this.p.stage]}
  get objective(){
    if(this.floor){
      if(!this.complete)return 'Defeat '+(this.floor===5?'Grimjaw and his guard':'the goblin'+(this.foes.length>1?'s':''))
      if(!this.won&&this.run.iron+this.p.iron<this.cost&&this.seams.some(s=>s.hp&&!s.rare))return 'Break an iron vein with your pick'
      return this.won?'Claim victory at the gate':'Take the gate to bank loot or descend'
    }
    if(!this.p.stage&&this.p.crystal<this.needGem&&this.azuriteOut)return 'Return loose azurite to the blue bin to use it in your blade'
    if(!this.p.stage&&!this.stock)return this.p.iron<this.cost?(this.p.iron?'The ore bin holds '+this.p.iron+' of '+this.cost+' iron — mine more and bank it at the gate':'The ore bin is empty — enter the mine, and bank what you find at the gate'):'A blade of this rank needs azurite — the blue veins in the deep hold it'
    let n=this.p.stage,p=this.p
    if(n===1&&!p.coal&&!p.fuelReady&&this.coalOut)return 'Put your coal in the forge or return it to the coal bin'
    if(n===1&&!p.coal&&!p.fuelReady)return 'The coal bin is empty — mine iron veins for coal, or buy coal at the shop'
    if(n===1)return 'Carry the ore to the forge and set it in — loading burns 1 coal'
    if(n===2)return p.cookDone?'Reheating — pump the bellows till it glows again, then take the ingot out':'Pump the bellows — cooking '+Math.round(p.cook)+'% — take it out in the green (70–80%). Past 80% it scorches, at 100% it is scrap'
    if(n===4)return 'Carry the ingot to the anvil and set it down'+(p.temp<HOT_ENOUGH?' — it has gone cold: reheat it in the forge first':'')
    if(n===5)return p.loc==='anvil'?'Hammer the blade — '+Math.round(100*p.n/this.hits)+'% shaped · '+Math.round(p.temp)+'° heat'+(p.temp<HOT_ENOUGH?' — TOO COLD: reheat at the forge':''):'Set the ingot back on the anvil to hammer it — or carry it to the forge to reheat'
    if(n===6)return 'Lift the blade off the anvil — tongs if it glows — and carry it to the water trough'
    if(n===7)return 'Dip the blade in the water trough — best at mid-heat (45–70), now '+Math.round(p.temp)+'°'
    if(n===8)return p.grind>GREEN[1]?'Over-ground at '+Math.round(p.grind)+'% — press the trigger at the stone to take the blade as it is, or keep it on the wheel and risk the break':'Sharpen the edge on the stone — '+Math.round(p.grind)+'% · stop in the green (70–80%). At 100% the blade breaks'
    return instruction[n]+(n===5?'  '+this.p.n+' / '+this.hits:'')
  }
  start(seed=Math.floor(Math.random()*1e8)){
    if(this.p.stage||this.run)return false
    // Smithy tools go back to their spots when you descend: p.hands
    // is a smithy idea. The Stage 8 loadout (gear, pickLoc, the
    // pack's carriage) is NOT touched — you drop into the cave with
    // exactly what you are holding and wearing, by the user's rule.
    this.tidyMaterials()
    this.p.hands=['',''];this.p.clamp=false;this.validateItems('start')
    this.run={seed,gold:0,iron:0,crystal:0,coal:0,kills:0,mods:[]};this.p.runs++
    this.hp=this.maxHP;this.enter(1);return true
  }
  enter(d){this.floor=d;Object.assign(this,level(this.run.seed,d));this.p.best=Math.max(this.p.best,d);this.reconcileDrops();this.changed()}
  choices(){
    const r=random(this.run.seed+this.floor*7919)
    return relics.filter(([,,key])=>!this.run[key]).map(v=>[r(),v]).sort((a,b)=>a[0]-b[0]).slice(0,3).map(a=>a[1])
  }
  descend(key){
    if(!this.run||!this.complete||this.floor>=5||!this.choices().some(r=>r[2]===key))return false
    this.validateItems('descend') // entry sweep, as in buyCoal: the heal below reads maxHP off the Mail ranks in up[], so it judges on repaired state — on legitimate state the sweep changes nothing
    this.run[key]=1;this.run.mods.push(relics.find(r=>r[2]===key)[0])
    this.hp=Math.min(this.maxHP,this.hp+(key==='heart'?55:15));this.enter(this.floor+1);return true
  }
  returnHome(){
    if(!this.run)return
    this.validateItems('bank') // entry sweep, as in buyCoal: the banking below is judged on repaired state, and the closing hp re-read (maxHP off the Mail ranks) must come after the sweep, never before it — the pre-sweep read items 3–4 removed from the constructor lived on here, in front of this verb's own trailing sweep. On legitimate state the sweep changes nothing
    const lost=this.hp<=0,win=this.won&&!lost
    if(win){this.run.gold+=60;this.run.crystal+=3;this.p.wins++}
    const loot={...this.run,lost,win,depth:this.floor}
    // Stage 4: banking at the gate is the bins' refill — what the pack
    // carried home becomes bin stock (iron to the ore bin, coal to the
    // coal bin, azurite to its bin — a real bin since Stage 8; gold to
    // the purse, as ever). A fall loses the unbanked pack and the bins
    // keep only what they already held.
    if(!lost)for(let k of ['gold','iron','crystal','coal'])this.p[k]+=(loot[k]||0)
    this.p.kills+=this.run.kills
    this.floor=0;this.run=null;this.hp=this.maxHP;this.foes=[];this.seams=[]
    this.validateItems('bank');this.changed();return loot
  }
  mine(o){
    if(!this.floor||o.hp<=0)return ''
    this.validateItems('mine') // entry sweep, as in buyCoal: the swing below prices its bite off the pick rung in tiers, so it judges on repaired state — on legitimate state the sweep changes nothing
    // Stage 5: the pick ladder swings in the cave. FORGEBOUND's
    // PICK_DMG is damage per swing (its veins have 4 hp; Emberdelve's
    // azurite does too, and its iron has 3, so the ladder bites one
    // swing sooner there), and PICK_BONUS replaces the old Steel
    // pick's flat +rank: extra ore shaken loose when the vein breaks.
    // Fractional damage can carry hp past 0, where the old truthiness
    // test (`if(o.hp)`) would never see the break — clamp at 0 and
    // test the clamp, so a vein always breaks on the swing that
    // finishes it, at every rung.
    o.hp=this.run.miner?0:Math.max(0,o.hp-PICK_DMG[this.p.tiers.pick-1])
    if(o.hp>0)return o.name+'  '+Math.round(o.max-o.hp)+' / '+o.max
    const n=o.yield+PICK_BONUS[this.p.tiers.pick-1]
    this.run[o.rare?'crystal':'iron']+=n
    const coins=o.rare?6:3;this.run.gold+=coins
    // Coal rides with the iron: every broken iron vein shakes loose fuel for
    // the forge (banked at the gate like the rest of the pack).
    if(!o.rare)this.run.coal=(this.run.coal||0)+2
    // Stage 8: the counters above stay the economy of record, and the
    // broken seam's yield is ALSO a physical thing now — main.js reads
    // lastLoot on the break and drops lumps the player picks up and
    // stores into the worn pack by hand (packStoreLoot). Gold has no
    // lump: coins go to the pack's coin counter, as FORGEBOUND's does.
    this.lastLoot={kind:o.rare?'azurite':'iron',n,coal:o.rare?0:2}
    return '+'+n+(o.rare?' azurite':' iron')+'    +'+coins+' gold'+(o.rare?'':'    +2 coal')
  }
  hit(f,bonus=0){
    if(!this.floor||f.hp<=0)return ''
    this.validateItems('hit') // entry sweep, as in buyCoal: the damage getter below reads the Salts rank in up[], so it judges on repaired state — on legitimate state the sweep changes nothing
    const n=this.damage+bonus
    f.hp=Math.max(0,f.hp-n);f.flash=.15
    if(f.hp)return '−'+n
    let coins=(f.boss?38:10+this.floor*2)+(this.run.hoard?5:0)
    this.run.gold+=coins;this.run.kills++
    if(this.run.leech)this.hp=Math.min(this.maxHP,this.hp+12)
    return '+'+coins+' gold'
  }
  buyCoal(){
    // The shop also sells forge coal: 3 pieces for 6 banked gold,
    // stocked straight into the coal bin. Stage 7: the sale is
    // transactional, like takeIron and the forge load — the bin is
    // capped at 999 (Stage 4's sweep), so a bin that cannot take the
    // full 3 refuses the whole sale and charges nothing, rather than
    // charging 6 gold for 1 piece (at 998) or none at all (at 999).
    if(this.floor)return false
    this.validateItems('buy-coal') // judge the bin and the purse on repaired state, never a hand-corrupted count — the buyTier precedent; on legitimate state the sweep changes nothing
    if(this.p.gold<6)return false
    if(this.p.coal+this.coalOut>996){this.msg='The coal bin is FULL — it holds '+this.p.coal+' of the 999 pieces it can take. Burn some at the forge before buying more';return false}
    this.p.gold-=6;this.p.coal+=3;this.changed();this.validateItems('buy-coal');return true
  }
  buy(i){
    // Stage 5: only Emberdelve's two extras still buy by index —
    // Tempering salts (2) and Mail shirt (5), two ranks each, exactly
    // as before. The other four supplies became ladders; refusing
    // them here means gold can never be spent on a rank nothing in
    // the game reads any more.
    const p=this.p
    if(!Number.isInteger(i)||(i!==2&&i!==5)||this.floor)return false // the guard runs before shopPrice is touched: an invalid index (2.5, -1, null, 'x', an object…) must refuse, never throw on supplies[i]
    this.validateItems('buy') // Stage 7: price from repaired ranks, never hand-corrupted ones — the buyTier precedent. The up[] sweep below keeps shopPrice and the gold arithmetic honest; on legitimate state it changes nothing
    if(p.up[i]>=2)return false
    const v=this.shopPrice(i)
    if(p.gold<v)return false
    p.gold-=v;p.up[i]++;this.hp=this.maxHP;this.changed();this.validateItems('buy');return true
  }
  buyTier(fam){
    // One rung up a ladder, strictly in order, at FORGEBOUND's price
    // for that rung. The single-instance rule is structural here:
    // there is only ever one of each tool — the hammer and tongs are
    // Stage 2's world items, the pick is the cave hand, the bellows
    // and the stone are stations — so a purchase re-dresses and
    // re-tunes the tool that already exists, wherever it currently
    // is (in a hand, at rest, down the mine). Nothing spawns and
    // nothing duplicates; the tier is the item's state, and the
    // purchase passes the shared check like every state change.
    const p=this.p,L=ladders[fam]
    if(!L||this.floor)return false
    this.validateItems('buy-tier') // price from a repaired rung, never a hand-corrupted one: on legitimate state the shared check changes nothing, so the pricing below is untouched
    const t=p.tiers[fam]
    if(!Number.isInteger(t)||t>=10)return false
    const cost=L.price[t] // price[t] is the cost of rung t+1 — the array is indexed by the rung you stand on
    if(p.gold<cost)return false
    p.gold-=cost;p.tiers[fam]=t+1;this.changed();this.validateItems('buy-'+fam);return true
  }
  resetWork(){
    const p=this.p
    p.temp=0;p.cook=0;p.cookQ=.25;p.cookDone=false;p.quenchQ=0;p.grind=0;p.grindQ=.25;p.hot=0;p.cold=0;p.tot=0;p.n=0
    this._ready=false
  }
  // ---- Stage 2: physical hands in the smithy -----------------------------
  // The workpiece is a real object with a place (p.loc): 'none', 'hand'
  // (bare hand p.by), 'tongs' (clamped in the tongs one hand holds),
  // 'forge', 'anvil' or 'floor' (resting where it was set down, p.drop).
  // Each hand (0 = left, 1 = right) holds '', 'piece', 'hammer',
  // 'coal', 'azurite' or 'tongs'. Every verb below is a state change, and every state change
  // ends in validateItems — FORGEBOUND's rule: one shared check that
  // re-verifies the item registration and repairs it, never patched at
  // one site in isolation, and never run per frame.
  get pieceName(){
    const stage=this.p.stage
    if(!stage)return 'Workpiece'
    return stage===1?'Iron ore':stage<=4?'Ingot':'Blade'
  }
  get pieceHot(){return this.p.temp>=HOT_ENOUGH}
  okHand(hand){return hand===0||hand===1} // a hand is exactly 0 or 1: anything else (-1, .5, 'left', null) is not a hand at all, and every verb that takes one refuses it before touching state — an unguarded index writes p.hands[-1], an expando no verb or repair could see as a hand
  carrier(){const p=this.p;return p.loc==='hand'||p.loc==='tongs'?p.by:-1}
  handOf(kind){return this.p.hands.indexOf(kind)}
  clearPiece(){
    // The workpiece is gone (scrapped, broken, or forged into the blade
    // you now wear): whichever hand carried it is empty again.
    const p=this.p,c=this.carrier()
    if(c>=0&&p.hands[c]==='piece')p.hands[c]=''
    p.loc='none';p.by=-1;p.clamp=false
  }
  validateItems(){
    const p=this.p
    let fixed=false
    const fix=()=>{fixed=true}
    if(!Array.isArray(p.hands)||p.hands.length!==2){p.hands=['',''];fix()}
    // Stage 4: the bins are item state too, and the same shared check
    // keeps them honest — stock is whole pieces, never negative, and a
    // bin holds at most 999 (FORGEBOUND clamps its bins the same way).
    // Gold is money, not bin stock: repaired here, but never capped.
    // Stage 8: azurite joins the bins — p.crystal IS the azurite bin's
    // count (the smithy now shows it as a bin like the other two), so
    // it takes the same 999 cap; existing saves carry their count over
    // unchanged, because it was always this field.
    for(let k of ['iron','crystal','gold','coal']){
      const v=p[k],cap=k==='gold'?Infinity:999
      if(typeof v!=='number'||!Number.isFinite(v)||v<0||v>cap||v!==Math.floor(v)){p[k]=typeof v==='number'&&Number.isFinite(v)?Math.max(0,Math.min(cap,Math.floor(v))):0;fix()}
    }
    // Stage 5: the ladders are item state too — each family sits on a
    // whole rung from 1 to 10, whatever a save or a bug wrote there.
    if(!p.tiers||typeof p.tiers!=='object'){p.tiers={hammer:1,pick:1,tongs:1,bellows:1,stone:1};fix()}
    for(let f of ['hammer','pick','tongs','bellows','stone']){
      const v=p.tiers[f]
      if(typeof v!=='number'||!Number.isFinite(v)||v<1||v>10||v!==Math.floor(v)){p.tiers[f]=typeof v==='number'&&Number.isFinite(v)?Math.max(1,Math.min(10,Math.floor(v))):1;fix()}
    }
    // Stage 7: the legacy ranks are item state too. up[] is six ranks
    // (the four retired ladder indices plus Salts at 2 and Mail at 5,
    // which buy() still prices from), each a whole number from 0 to
    // 2. Before this sweep a hand-corrupted rank ('x', 99, 1.5)
    // survived validation, and shopPrice multiplied it straight into
    // the price — a later legitimate buy(2) could zero the purse
    // through the resource repair above. One pass now puts every
    // rank back on a real rung, in the same style as the tiers.
    if(!Array.isArray(p.up)){p.up=[0,0,0,0,0,0];fix()}
    if(p.up.length!==6){const u=p.up;p.up=[0,0,0,0,0,0];for(let i=0;i<6;i++)if(i<u.length)p.up[i]=u[i];fix()}
    for(let i=0;i<6;i++){
      const v=p.up[i]
      if(typeof v!=='number'||!Number.isFinite(v)||v<0||v>2||v!==Math.floor(v)){p.up[i]=typeof v==='number'&&Number.isFinite(v)?Math.max(0,Math.min(2,Math.floor(v))):0;fix()}
    }
    // Stage 7 (checker Pass 3): health is an effect of the Mail rank,
    // so it follows the repaired ranks in this same pass. The
    // constructor set hp from maxHP BEFORE this sweep ran, so a
    // corrupt up[5] (99, 1.5, 'x') left hp sized for health the
    // player does not have — 2080 hit points on the home HUD, or
    // NaN. Legitimate hp can never exceed maxHP (damage only lowers
    // it, floored at 0; every heal caps at maxHP or sets it) and is
    // always whole, so this reconciliation is a no-op in normal
    // play: it fires only on corruption, and a damaged player's hp
    // is never raised or lowered by it. A non-finite hp is no health
    // at all — it becomes maxHP, what descend/buy/returnHome set.
    if(typeof this.hp!=='number'||!Number.isFinite(this.hp)){this.hp=this.maxHP;fix()}
    else if(this.hp>this.maxHP||this.hp<0||this.hp!==Math.floor(this.hp)){this.hp=Math.max(0,Math.min(this.maxHP,Math.floor(this.hp)));fix()}
    // Stage 7 (checker Pass 1, second count): the profile's core
    // scalars are item state too, and the sweep never touched them —
    // a hand-corrupted save carried them straight into the getters
    // and the verbs. rank names and prices every blade (swordNames
    // holds seven, 0–6 — the same range the pack and order sweeps
    // below already enforce on blade descriptors): at 'x' the
    // damage and cost getters went NaN and the blade name
    // undefined, and at −7 the recipe cost went NEGATIVE, so
    // takeIron succeeded while ADDING iron — a mint. stage drives
    // the whole smithing machine (the nine stages, 0–8): only its
    // pairing with loc was reconciled, so 42, 'x', −7 or 1.5 loaded
    // as-is, start() and takeIron() refused forever at a truthy
    // stage nothing could reset, and the profile was soft-locked
    // across save/load. The workpiece's numbers were trusted the
    // same way: temp 'x' seated in the forge made heat() a no-op
    // and one pump drove it to NaN — a stranded piece with no
    // discard path while its stage stood — and cook sat at −7 or
    // Infinity outside the band the quality rules judge. One pass
    // now puts every one of them back on a real value, in the same
    // style as the sweeps above; legitimate values pass through
    // untouched, because the writers only ever produce in-band ones.
    if(typeof p.rank!=='number'||!Number.isFinite(p.rank)||p.rank<0||p.rank>6||p.rank!==Math.floor(p.rank)){p.rank=typeof p.rank==='number'&&Number.isFinite(p.rank)?Math.max(0,Math.min(6,Math.floor(p.rank))):0;fix()}
    // An invalid stage is NOT clamped into a mid-blade state the
    // player never made: the work resets clean, exactly as a scrap
    // leaves it (stage 0, the workpiece numbers at their fresh
    // values), and the pairing logic below clears the piece itself
    // in this same pass — the profile can forge and descend again
    // at once, instead of sitting soft-locked behind a stage no
    // verb accepts.
    if(typeof p.stage!=='number'||!Number.isFinite(p.stage)||p.stage<0||p.stage>8||p.stage!==Math.floor(p.stage)){p.stage=0;this.resetWork();fix()}
    // The workpiece's percentages are floats in play (heat moves
    // them in fractions), so the band is the repair, not the floor:
    // a finite number clamps into 0–100 and anything else becomes
    // 0 — a real number the forge can work from, never a NaN the
    // piece strands on. (Infinity becomes 0, not 100: a cook swept
    // to 100 would scrap the piece on the next heat tick.)
    for(let k of ['temp','cook','grind']){
      const v=p[k]
      if(typeof v!=='number'||!Number.isFinite(v)||v<0||v>100){p[k]=typeof v==='number'&&Number.isFinite(v)?Math.max(0,Math.min(100,v)):0;fix()}
    }
    // The judged qualities live in 0–1 (cook .15/.25/1, quench
    // 0/.35/.6/1, grind .15/.25/1); a corrupt one clamps into the
    // band, and a non-number falls back to the value resetWork
    // itself starts a fresh piece with.
    for(let [k,d] of [['cookQ',.25],['quenchQ',0],['grindQ',.25]]){
      const v=p[k]
      if(typeof v!=='number'||!Number.isFinite(v)||v<0||v>1){p[k]=typeof v==='number'&&Number.isFinite(v)?Math.max(0,Math.min(1,v)):d;fix()}
    }
    // The hammer bookkeeping and the lifetime counters are whole
    // counts, never negative: hot/cold/tot count the blows struck
    // at the anvil, n the shaping blows among them, and
    // runs/wins/best/kills/blades the profile's history — blades is
    // what the save slots print as "N forged", so a 'x' there
    // rendered as-is until now.
    for(let k of ['hot','cold','tot','n','runs','wins','best','kills','blades']){
      const v=p[k]
      if(typeof v!=='number'||!Number.isFinite(v)||v<0||v!==Math.floor(v)){p[k]=typeof v==='number'&&Number.isFinite(v)?Math.max(0,Math.floor(v)):0;fix()}
    }
    // The flags take the types the code tests: alloy is a boolean
    // (nothing reads it any more, but fresh() still writes it, so it
    // stays one), cookDone is the cook's one-shot latch, clamp is
    // the tongs' grip on the piece (the pairing logic below only
    // ever assigns it under truthiness conditions, so without this
    // line a falsy non-boolean — null, NaN — rode through every
    // pass unrepaired, and a truthy one survived wherever it agreed
    // with the seat), and grade is one of the four strings
    // finishBlade can set ('' = no blade worn yet). heat is the
    // pre-Stage-1 temperature, kept in the save's shape and swept
    // to its old 0–100 band so no corrupt value rides along in the
    // profile.
    if(typeof p.alloy!=='boolean'){p.alloy=!!p.alloy;fix()}
    if(typeof p.cookDone!=='boolean'){p.cookDone=!!p.cookDone;fix()}
    if(typeof p.clamp!=='boolean'){p.clamp=!!p.clamp;fix()}
    if(!['','Rough','Fine','Masterwork'].includes(p.grade)){p.grade='';fix()}
    if(typeof p.heat!=='number'||!Number.isFinite(p.heat)||p.heat<0||p.heat>100){p.heat=typeof p.heat==='number'&&Number.isFinite(p.heat)?Math.max(0,Math.min(100,p.heat)):0;fix()}
    const validRank=n=>Number.isInteger(n)&&n>=0&&n<=p.rank
    if(!p.grade)p.swordRank=null
    else if(!validRank(p.swordRank))p.swordRank=p.rank // legacy saves
    if(!Array.isArray(p.shelf))p.shelf=[]
    p.shelf.length=SHELF_SIZE
    for(let i=0;i<SHELF_SIZE;i++){
      const b=p.shelf[i]
      if(b===null)continue
      if(!validRank(b?.rank)||!['Rough','Fine','Masterwork'].includes(b.grade)){p.shelf[i]=null;fix()}
    }
    // gradeDmg is not a free number: it is the worn blade's grade
    // expressed as damage, and finishBlade is its only writer —
    // Masterwork +4, Rough −2, anything else 0, exactly the
    // correspondence the pack and ready-stock sweeps below already
    // enforce on blade descriptors. It follows the swept grade, so
    // a mismatched pair repairs to the grade's own damage.
    {const gd=p.grade==='Masterwork'?4:p.grade==='Rough'?-2:0
     if(p.gradeDmg!==gd){p.gradeDmg=gd;fix()}}
    if(typeof p.fuelReady!=='boolean'){p.fuelReady=false;fix()}
    for(const key of ['looseCoal','looseAzurite']){
      if(!Number.isInteger(p[key])||p[key]<0||p[key]>999){p[key]=0;fix()}
    }
    for(let h=0;h<2;h++)if(!['','piece','hammer','tongs','coal','azurite'].includes(p.hands[h])){p.hands[h]='';fix()}
    // Stray properties on the hands array are not hands: a bad index
    // (takeIron(-1) before the verb guards) wrote its claim to
    // p.hands[-1], an expando the index checks below then BELIEVED —
    // p.hands[p.by] read back 'piece', so the corrupt carrier looked
    // valid and survived the pass that exists to repair it. Delete
    // every key that is not a real hand, in this same pass.
    for(let k of Object.keys(p.hands))if(k!=='0'&&k!=='1'){delete p.hands[k];fix()}
    // A carried piece whose carrier is not a real hand is corrupt
    // however it got there: set it down on the floor and clear the
    // piece claim now, in one pass — never trust p.hands[p.by] to
    // vouch for a by that is not 0 or 1.
    if((p.loc==='hand'||p.loc==='tongs')&&p.by!==0&&p.by!==1){p.loc='floor';p.clamp=false;p.by=-1;if(p.hands[0]==='piece')p.hands[0]='';if(p.hands[1]==='piece')p.hands[1]='';fix()}
    if(p.hands[0]&&p.hands[0]===p.hands[1]&&['hammer','tongs'].includes(p.hands[0])){p.hands[1]='';fix()} // one hammer, one tongs: never in both hands at once
    if(!p.stage){ // no workpiece exists: nothing can be carrying it
      if(p.loc!=='none'||p.clamp||p.hands.includes('piece')){p.loc='none';p.clamp=false;p.by=-1;if(p.hands[0]==='piece')p.hands[0]='';if(p.hands[1]==='piece')p.hands[1]='';fix()}
    }else if(p.loc==='hand'){
      if(p.hands[p.by]!=='piece'){p.loc=p.stage===2?'forge':p.stage===5||p.stage===6?'anvil':'floor';p.by=-1;fix()} // the hand let go in the bookkeeping: re-seat the piece by its stage
    }else if(p.loc==='tongs'){
      if(!p.clamp||!p.hands.includes('tongs')){p.loc='floor';p.clamp=false;p.by=-1;fix()} // tongs gone but the piece still thought it was clamped: set it down
      else if(p.hands[p.by]!=='tongs'){p.by=this.handOf('tongs');fix()}
    }else if(p.loc==='forge'){
      if(p.stage!==2&&p.stage!==3){p.stage=2;fix()} // in the furnace means heating (a judged cook is never un-judged: evalCook is one-shot)
    }else if(!['anvil','floor','pack'].includes(p.loc)){p.loc='floor';fix()} // 'pack' is Stage 6's stored location — the pack sweep below reconciles it with its descriptor
    if(p.stage===2&&p.loc!=='forge'&&p.loc!=='pack'){p.loc='forge';fix()} // stage 2 is the heating stage, and the verbs only ever pair it with the furnace seat: seat and stage must agree, because heat() keys off the seat (a packed piece is the one exception — it is stored, not seated)
    // Exactly one hand may claim the piece: the carrier, and only while
    // it sits in that bare hand. In the tongs the hand claims 'tongs',
    // not 'piece'; a resting piece is claimed by nobody. Clear EVERY
    // stray 'piece' entry — clearing only the first left a ghost claim
    // in the other hand that no verb would ever touch again, and that
    // hand stayed bricked (every grab and release refused it as busy).
    for(let h=0;h<2;h++)if(p.hands[h]==='piece'&&(p.loc!=='hand'||h!==p.by)){p.hands[h]='';fix()}
    if(p.clamp&&p.loc!=='tongs'){p.clamp=false;fix()}
    if(p.loc!=='hand'&&p.loc!=='tongs'&&p.by!==-1){p.by=-1;fix()}
    if(p.loc==='hand'&&p.by!==this.handOf('piece')){p.by=this.handOf('piece');fix()}
    if(!Array.isArray(p.drop)||p.drop.length!==3||!p.drop.every(Number.isFinite)){p.drop=[-.28,.07,-.55];fix()}
    // Stage 6: the taught positions — only the four real pairings,
    // each a finite offset and a usable quaternion; anything else is
    // dropped back to the default in the same pass.
    if(!p.pos||typeof p.pos!=='object'||Array.isArray(p.pos)){p.pos={};fix()}
    for(let k of Object.keys(p.pos))if(!POS_KEYS.includes(k)||!posEntryOk(p.pos[k])){delete p.pos[k];fix()}
    if(typeof p.posV!=='number'||!Number.isFinite(p.posV)||p.posV<0){p.posV=0;fix()}
    // Stage 6: the ready blades forged for the order board — real
    // blades with a real grade and rank, nothing else. The grade
    // test is a list membership, never `in`: `in` walks the
    // prototype chain, so 'toString' or 'constructor' would pass
    // as grades and orderPay would price them off Object.prototype
    // — a string where a price belongs, and the purse swept to 0
    // behind it (Stage 7). The same test guards pack blades below.
    if(!Array.isArray(p.stockBlades)){p.stockBlades=[];fix()}
    p.stockBlades=p.stockBlades.filter(b=>{const ok=b&&typeof b==='object'&&['Rough','Fine','Masterwork'].includes(b.grade)&&Number.isInteger(b.rank)&&b.rank>=0&&b.rank<=6&&b.gradeDmg===(b.grade==='Masterwork'?4:b.grade==='Rough'?-2:0);if(!ok)fix();return ok})
    if(p.stockBlades.length>50){p.stockBlades.length=50;fix()} // the cap is a repair like any other: report it, as the pack-length repair below does — an unreported change would leave the save stale behind a check that claims nothing moved
    if(typeof p.forOrder!=='boolean'){p.forOrder=!!p.forOrder;fix()}
    // Stage 6: the order itself — a rank, a minimum grade ('' = any),
    // a count, and how many have been delivered against it.
    if(p.order!==null){
      const o=p.order,ok=o&&typeof o==='object'&&Number.isInteger(o.rank)&&o.rank>=0&&o.rank<=6&&['','Fine','Masterwork'].includes(o.grade)&&Number.isInteger(o.need)&&o.need>=1&&o.need<=3&&Number.isInteger(o.have)&&o.have>=0&&o.have<=o.need&&Number.isInteger(p.ordersDone)&&p.ordersDone>=0
      if(!ok){p.order=null;fix()}
    }
    if(!Number.isInteger(p.ordersDone)||p.ordersDone<0){p.ordersDone=0;fix()}
    // Stage 6: the backpack. 27 slots of descriptors; the live world
    // (hands, the workpiece's loc) always wins over a stale
    // descriptor, exactly as FORGEBOUND's pack validation does —
    // a stored tool that a hand also claims is not stored, and a
    // 'piece' descriptor only means anything while loc says 'pack'.
    if(!Array.isArray(p.pack)){p.pack=Array(27).fill(null);fix()}
    if(p.pack.length!==27){p.pack=p.pack.slice(0,27);while(p.pack.length<27)p.pack.push(null);fix()}
    const seen={},lootAt={iron:-1,azurite:-1,coal:-1}
    for(let i=0;i<27;i++){
      const d=p.pack[i]
      if(d===null||d===undefined){p.pack[i]=null;continue}
      let ok=d&&typeof d==='object'&&['hammer','tongs','piece','blade','ore','coal'].includes(d.k)
      if(ok&&d.k==='blade')ok=['Rough','Fine','Masterwork'].includes(d.grade)&&Number.isInteger(d.rank)&&d.rank>=0&&d.rank<=6&&d.gradeDmg===(d.grade==='Masterwork'?4:d.grade==='Rough'?-2:0)
      if(ok&&(d.k==='ore'||d.k==='coal')){
        // Stage 8: cave loot stored in the worn pack by hand. A loot
        // descriptor is the physical form of run counters already
        // mined (mine() credits the counters; storing is how the
        // pieces get into the pack), so it only means anything while
        // a run lives — and there is at most one stack per kind.
        // Duplicates merge into the first stack below — clamped
        // to the 999 cap AS they merge, so the state this pass
        // leaves is one the next pass accepts unchanged: two 600s
        // merge to a valid 999, never to a 1200 the next sweep
        // would void (validation is a fixed point). The merged
        // stack is then clamped to what the run actually holds, so
        // the pack can never show more than was mined. With no run
        // (at home, or a save loaded mid-run — a run never survives
        // a reload) the haul is gone, exactly as a fall loses it.
        ok=Number.isInteger(d.n)&&d.n>=1&&d.n<=999&&(d.k==='coal'||typeof d.rare==='boolean')&&!!this.run
        if(ok){
          const key=d.k==='coal'?'coal':d.rare?'azurite':'iron'
          if(lootAt[key]>=0){const t=p.pack[lootAt[key]];t.n=Math.min(999,t.n+d.n);p.pack[i]=null;fix()}
          else lootAt[key]=i
        }
      }
      if(ok&&d.k!=='blade'&&d.k!=='ore'&&d.k!=='coal'){
        if(seen[d.k])ok=false // one hammer, one tongs, one workpiece — a second descriptor is a ghost
        else if(d.k==='hammer'&&p.hands.includes('hammer'))ok=false
        else if(d.k==='tongs'&&p.hands.includes('tongs'))ok=false
        else if(d.k==='piece'&&p.loc!=='pack')ok=false
        else seen[d.k]=true
      }
      if(!ok){p.pack[i]=null;fix()}
    }
    // Stage 8: the loot stacks answer to the run counters, the
    // economy of record — a stack bigger than the run's tally is
    // cut back to it, and a stack for a tally of zero is void.
    if(this.run)for(let key of ['iron','azurite','coal']){
      const i=lootAt[key];if(i<0)continue
      const tally=key==='iron'?this.run.iron:key==='azurite'?this.run.crystal:this.run.coal||0,d=p.pack[i]
      if(!d)continue
      if(tally<=0){p.pack[i]=null;fix()}
      else if(d.n>tally){d.n=tally;fix()}
    }
    if(p.loc==='pack'&&!seen.piece){p.loc='floor';p.clamp=false;p.by=-1;if(p.hands[0]==='piece')p.hands[0]='';if(p.hands[1]==='piece')p.hands[1]='';fix()} // packed with no descriptor: the piece is set back down, in this same pass
    if(p.loc==='pack'&&(p.clamp||p.by!==-1)){p.clamp=false;p.by=-1;fix()}
    // The pack sweep just set that piece down — after the stage
    // pairing above had already run (it exempts 'pack'). Re-check the
    // pairing here, last, so ONE pass leaves stage and seat agreeing:
    // a stage-2 piece now resting on the floor is re-seated in the
    // forge, exactly as the earlier rule seats any other stage-2 piece.
    if(p.stage===2&&p.loc!=='forge'&&p.loc!=='pack'){p.loc='forge';fix()}
    // Stage 8: the carried loadout — sword, shield, pick and the
    // pack's carriage — is item state like everything else, swept
    // here in the same pass. The rules: the sword exists exactly
    // when a blade is worn (grade '' ⇔ 'none'); the shield always
    // exists somewhere (a hand, a hip, or its stand); no hand and
    // no hip ever holds two things across ALL the systems (smithy
    // hands, loadout hands, the pick); the pick and sword can rest
    // on the floor; the pack is on its hook, on the back, or in a
    // real hand. Repairs send a displaced weapon to its home hip
    // (the shield's last resort is its stand) and the pick to its
    // right shoulder — deterministic, and a no-op on any state the
    // verbs below can produce.
    {
      if(!p.gear||typeof p.gear!=='object'||Array.isArray(p.gear)){p.gear={sword:p.grade?'hip1':'none',shield:'stand'};fix()}
      if(!p.gearHome||typeof p.gearHome!=='object'||Array.isArray(p.gearHome)){p.gearHome={sword:'hip1',shield:'hip0'};fix()}
      for(let k of ['sword','shield'])if(!['hip0','hip1'].includes(p.gearHome[k])){p.gearHome[k]=k==='sword'?'hip1':'hip0';fix()}
      if(!['none','hip0','hip1','hand0','hand1','floor'].includes(p.gear.sword)){p.gear.sword=p.grade?'hip1':'none';fix()}
      if(!['stand','hip0','hip1','hand0','hand1'].includes(p.gear.shield)){p.gear.shield='stand';fix()}
      if(p.grade===''&&p.gear.sword!=='none'){p.gear.sword='none';fix()} // no blade forged yet: no sword anywhere
      if(p.grade!==''&&p.gear.sword==='none'){p.gear.sword='hip1';fix()} // a worn blade is always carried somewhere
      if(!['shoulder0','shoulder1','hand0','hand1','floor'].includes(p.pickLoc)){p.pickLoc='shoulder1';fix()}
      const claims={}
      const claim=(slot,item)=>{if(!claims[slot]){claims[slot]=item;return true}return false}
      const freeHip=()=>claims['hip0']?'hip1':claims['hip1']?'hip0':p.gearHome.sword
      // Smithy hands claim first: a loadout item sharing a hand with
      // a smithy item is the corruption — the smithy work is live.
      for(let h=0;h<2;h++)if(p.hands[h])claims['hand'+h]='smithy'
      // The sword keeps its claim if it can; then the shield; then
      // the pick — each loser goes home in that order.
      if(p.gear.sword!=='none'&&!claim(p.gear.sword,'sword')){
        const home=claims[p.gearHome.sword]?freeHip():p.gearHome.sword
        p.gear.sword=home;claims[home]='sword';fix()
      }
      if(!claim(p.gear.shield,'shield')){
        const hip=claims[p.gearHome.shield]?(claims['hip0']?'hip1':'hip0'):p.gearHome.shield
        if(!claims[hip]&&p.gear.shield!==hip){p.gear.shield=hip;claims[hip]='shield';fix()}
        else if(claims[p.gear.shield]&&p.gear.shield.startsWith('hip')){p.gear.shield='stand';fix()}
        else if(p.gear.shield.startsWith('hand')){p.gear.shield='stand';fix()}
      }
      if(p.pickLoc.startsWith('hand')&&claims[p.pickLoc]){p.pickLoc='shoulder1';fix()}
      if(!['hook','back','held'].includes(p.packLoc)){p.packLoc='hook';fix()}
      if(this.reconcileDrops())fix()
      if(p.packLoc==='held'&&(p.packBy!==0&&p.packBy!==1)){p.packLoc='back';p.packBy=-1;fix()}
      if(p.packLoc!=='held'&&p.packBy!==-1){p.packBy=-1;fix()}
    }
    if(fixed)this.changed()
    return fixed
  }
  // Keep the smithy's stock independent of mine loot. Out-of-bin pieces
  // reserve their space so shopping never prevents returning a held coal.
  get coalOut(){return this.p.looseCoal+this.p.hands.filter(k=>k==='coal').length}
  get azuriteOut(){return this.p.looseAzurite+this.p.hands.filter(k=>k==='azurite').length}
  tidyMaterials(){
    // Loose meshes belong to one room. Bank them exactly once when
    // entering the mine, quitting, or reconstructing a saved smithy.
    const p=this.p
    if(!this.coalOut&&!this.azuriteOut)return
    p.coal=Math.min(999,p.coal+this.coalOut)
    p.crystal=Math.min(999,p.crystal+this.azuriteOut)
    p.looseCoal=p.looseAzurite=0
    for(let h=0;h<2;h++)if(['coal','azurite'].includes(p.hands[h]))p.hands[h]=''
    this.changed()
  }
  takeCoal(hand,fromFloor=false){return this.takeMaterial(hand,'coal',fromFloor)}
  takeAzurite(hand,fromFloor=false){return this.takeMaterial(hand,'azurite',fromFloor)}
  takeMaterial(hand,kind,fromFloor=false){
    if(this.floor||!this.okHand(hand)||!['coal','azurite'].includes(kind))return false
    this.validateItems()
    const p=this.p,gem=kind==='azurite'
    const source=fromFloor?(gem?'looseAzurite':'looseCoal'):(gem?'crystal':'coal')
    if(!this.loadoutFree(hand)){this.msg='Set down what you are holding first';return false}
    if(!p[source]){
      this.msg=gem?'Mine a blue vein and bank the azurite at the gate':'No coal here — mine iron veins or buy coal at the shop'
      return false
    }
    p[source]--;p.hands[hand]=kind;this.changed();return true
  }
  releaseAzurite(hand,zone){
    if(this.floor||!this.okHand(hand)||this.p.hands[hand]!=='azurite')return false
    if(zone==='azurite'){this.p.crystal++;this.msg='Azurite returned to the bin'}
    else if(zone==='floor'){this.p.looseAzurite++;this.msg='Azurite set down'}
    else return false
    this.p.hands[hand]='';this.changed();return true
  }
  releaseCoal(hand,zone){
    if(this.floor||!this.okHand(hand)||this.p.hands[hand]!=='coal')return false
    const p=this.p
    if(zone==='forge'&&!p.fuelReady){p.fuelReady=true;this.msg='Coal ready for the next ingot'}
    else if(zone==='floor'){p.looseCoal++;this.msg='Coal set down'}
    else if(zone==='coal'||zone==='forge'){
      p.coal++;this.msg=zone==='forge'?'Already fuelled — extra coal returned':'Coal returned to the bin'
    }else return false
    p.hands[hand]='';this.changed();return true
  }
  takeIron(hand){
    // Stage 4: taking from the ore bin. The ore the player carries IS
    // the iron — Emberdelve blades are recipe work, so one take draws a
    // blade's worth (cost iron, plus the rank's azurite) out of the bin
    // stock, and the bin's count falls by that much. An empty or short
    // bin gives nothing and says so, in FORGEBOUND's plain manner.
    const p=this.p
    if(!this.okHand(hand))return false
    // Stage 7: the shared check runs at entry, as it does for the
    // pricing verbs — a container corrupted in memory behind
    // validation's back (hands as a string, a number, null) was
    // dereferenced by the guard below and THREW, where the pricing
    // verbs' entry sweep would have repaired it and let the verb
    // refuse cleanly. Every verb that reads a container the sweep
    // owns (hands, tiers, pos, pack, stockBlades) now validates
    // before it dereferences; on legitimate state the sweep
    // changes nothing, so no legitimate call is affected.
    this.validateItems('take')
    if(this.floor||p.stage||!this.loadoutFree(hand))return false
    if(!this.stock){
      if(p.iron<this.cost)this.msg=p.iron?'The ore bin holds only '+p.iron+' iron — a blade needs '+this.cost+'. Mine more and bank it at the gate':'The ore bin is EMPTY — mine iron in the caves and bank it at the gate to refill it'
      else if(this.azuriteOut)this.msg='Return loose azurite to the blue bin to use it in your blade'
      else this.msg='This rank needs '+this.needGem+' azurite from its bin — the blue veins in the deep hold it'
      return false
    }
    p.iron-=this.cost;p.crystal-=this.needGem;this.resetWork()
    p.stage=1;p.loc='hand';p.by=hand;p.hands[hand]='piece'
    this.changed();this.validateItems('take');return true
  }
  returnIron(hand){
    // The deposit: raw ore taken but not yet loaded can
    // be put back in the ore bin, and its recipe returns to stock —
    // iron to the ore bin, azurite to its bin. Once it has been in the
    // forge the load has burned its coal and the smelt has begun;
    // there is nothing to put back. Fuel is accounted for separately.
    const p=this.p
    if(!this.okHand(hand))return false
    this.validateItems('return-iron') // entry sweep, as in takeIron: clearPiece below dereferences the hands
    if(this.floor||p.stage!==1||this.carrier()!==hand)return false
    p.iron+=this.cost;p.crystal+=this.needGem
    this.resetWork();this.clearPiece();p.stage=0
    this.msg='Ore returned to the bin — '+p.iron+' iron in stock'
    this.changed();this.validateItems('return-iron');return true
  }
  grabPiece(hand){
    // Bare-hand take of the resting workpiece. FORGEBOUND's rule: glowing
    // metal is tong work — a bare hand is refused, with the hint.
    const p=this.p
    if(!this.okHand(hand))return false
    this.validateItems('grab-piece') // entry sweep, as in takeIron: the guard below and takePiece dereference the hands
    if(this.floor||!p.stage||!this.loadoutFree(hand))return false
    if(p.loc!=='forge'&&p.loc!=='anvil'&&p.loc!=='floor')return false
    if(this.pieceHot){this.msg='Too hot to touch — grip the tongs, then hold the trigger closed on the metal';return false}
    return this.takePiece(hand,false)
  }
  clampPiece(hand){
    // The tongs in this hand close on the resting workpiece: any heat.
    const p=this.p
    if(!this.okHand(hand))return false
    this.validateItems('clamp-piece') // entry sweep, as in takeIron: the guard below and takePiece dereference the hands
    if(this.floor||!p.stage||p.hands[hand]!=='tongs'||p.clamp)return false
    if(p.loc!=='forge'&&p.loc!=='anvil'&&p.loc!=='floor')return false
    return this.takePiece(hand,true)
  }
  takePiece(hand,inTongs){
    if(!this.okHand(hand))return false
    const p=this.p,from=p.loc
    if(from==='forge'&&(p.stage===2||p.stage===3)){this.evalCook();p.stage=4} // leaving the furnace judges the cook, once
    if(from==='anvil'&&p.stage===6)p.stage=7 // the lift: shaping done, on to the quench
    if(inTongs){p.loc='tongs';p.clamp=true}else{p.loc='hand';p.hands[hand]='piece'}
    p.by=hand
    this.changed();this.validateItems('take-piece');return true
  }
  placePiece(zone,pos){
    // The carrier sets the workpiece down: in the forge, on the anvil, or
    // on the floor where it stands. A refusal never drops the piece.
    const p=this.p
    if(this.floor)return false
    this.validateItems('place') // entry sweep, as in takeIron: the carrier is computed from repaired state, and the hands are dereferenced below
    const c=this.carrier()
    if(c<0)return false
    if(zone==='forge'){
      if(p.stage===1){
        // One fuel per new ingot. A hand-fed piece was already debited.
        if(p.fuelReady)p.fuelReady=false
        else if(p.coal>0)p.coal--
        else{this.msg='Load coal or refill the coal bin before loading the ore';return false}
      }else if(p.stage!==4&&p.stage!==5&&p.stage!==6){this.msg='No need — that piece is past the forge';return false}
      p.stage=2;this._ready=false;p.loc='forge'
    }else if(zone==='anvil'){
      // A first placing starts the shaping count; a re-place after a
      // reheat keeps it (Stage 1's rule: n resets only if never hit).
      if(p.stage===4){if(!p.tot)p.n=0;p.stage=5}
      p.loc='anvil'
    }else if(zone==='floor'){
      p.loc='floor';if(pos)p.drop=[pos[0],pos[1],pos[2]]
    }else return false
    if(p.hands[c]==='piece')p.hands[c]=''
    p.clamp=false;p.by=-1
    this.changed();this.validateItems('place');return true
  }
  pump(){
    // Stage 3: one full bellows stroke — a push of the handle down and
    // back, driven by the player's arm in VR or a click on flat. This is
    // the ONLY way temperature climbs now: the forge gives no heat away
    // for free (heat() below only lets a seated piece breathe down
    // toward the embers). Bellows tiers stoke harder — Stage 5 swaps
    // the old ranks' 9×(1+.3×rank) for FORGEBOUND's BELLOWS_PUMP
    // table outright (10 a stroke on the starter bellows, 48 on the
    // Heavenforged). Pumping an empty forge does nothing — the coal
    // was burned for the piece that is seated in it.
    const p=this.p
    if(this.floor||p.stage!==2||p.loc!=='forge')return false
    this.validateItems('pump') // entry sweep, as in takeIron: the stroke below prices its heat off the tiers
    p.temp=Math.min(100,p.temp+BELLOWS_PUMP[p.tiers.bellows-1])
    this.changed();this.validateItems('pump');return true
  }
  dip(){
    // The carried blade goes under the water: Stage 1's quench window,
    // judged on the temperature at the dip.
    const p=this.p
    if(this.floor||this.carrier()<0||p.stage!==7)return false
    this.validateItems('dip') // entry sweep, as in takeIron: the quench below is judged on the piece's temperature, so it judges on repaired state — on legitimate state the sweep changes nothing
    const h=p.temp
    p.quenchQ=h>=QUENCH_BAND[0]&&h<=QUENCH_BAND[1]?1:h>QUENCH_BAND[1]?.6:.35
    p.temp=0
    this.msg=p.quenchQ===1?'Perfect quench — hiss! The blade hardens beautifully':'Quenched '+(h>QUENCH_BAND[1]?'too hot':'too cold')+' at '+Math.round(h)+'° — quality suffers'
    p.stage=8
    this.changed();this.validateItems('dip');return true
  }
  hammerHit(){
    // One hammer blow on the piece resting on the anvil: Stage 1's rule —
    // only hot hits shape; cold hits count and shape nothing.
    const p=this.p
    this.validateItems('hammer') // entry sweep first, as in takeIron: the guard itself dereferences the hands (includes) and the hits getter the tiers
    if(this.floor||p.stage!==5||p.loc!=='anvil'||!p.hands.includes('hammer'))return false
    p.tot++
    if(p.temp<HOT_ENOUGH){p.cold++;this.msg='Too cold — dull thud, no shaping. Reheat it at the forge';this.changed();this.validateItems('hammer');return true}
    p.hot++
    if(++p.n>=this.hits)p.stage=6
    this.changed();this.validateItems('hammer');return true
  }
  grabTool(hand,kind){
    const p=this.p
    if(!this.okHand(hand))return false
    this.validateItems('grab-tool') // entry sweep, as in takeIron: the guard below dereferences the hands (includes)
    if(!['hammer','tongs'].includes(kind)||this.floor||!this.loadoutFree(hand)||p.hands.includes(kind)||this.packSlotOf(kind)>=0)return false
    p.hands[hand]=kind
    this.changed();this.validateItems('grab-tool');return true
  }
  releaseTool(hand){
    if(!this.okHand(hand))return false
    this.validateItems('release-tool') // entry sweep, as in takeIron: the held kind is read off the hands below
    const p=this.p,kind=p.hands[hand]
    if(kind!=='hammer'&&kind!=='tongs')return false
    if(kind==='tongs'&&p.clamp)return false // a clamped piece is placed first (dropHand does this)
    p.hands[hand]=''
    this.changed();this.validateItems('release-tool');return true
  }
  dropHand(hand,zone,pos){
    // Grip released: whatever this hand holds is let go. A piece in the
    // tongs is placed where the tongs are pointing first, then the tongs
    // themselves rest; a refused placement (the forge at the wrong stage)
    // sets the piece on the floor instead of stranding it in the clamp.
    if(!this.okHand(hand))return false
    this.validateItems('drop') // entry sweep, as in takeIron: what the hand holds is read off the hands below
    const p=this.p,held=p.hands[hand]
    if(!held)return false
    if(held==='coal')return this.releaseCoal(hand,zone)
    if(held==='azurite')return this.releaseAzurite(hand,zone)
    if(held==='piece'){
      // The same floor fallback as the tongs path below: a let-go always
      // sets the piece down somewhere legal. Without it, a refused
      // placement (the forge at the wrong stage) silently stranded the
      // piece in the hand — and in VR the grip-release falling edge that
      // asked for the drop is already spent, so the let-go did nothing.
      if(this.placePiece(zone,pos))return true
      return this.placePiece('floor',pos)
    }
    if(held==='tongs'&&p.clamp){
      if(!this.placePiece(zone,pos))this.placePiece('floor',pos)
      return this.releaseTool(hand)
    }
    return this.releaseTool(hand)
  }
  evalCook(){
    // FORGEBOUND's verdict, judged once when the ingot leaves the forge.
    const p=this.p
    if(p.cookDone)return
    p.cookDone=true
    if(p.cook>=GREEN[0]&&p.cook<=GREEN[1]){p.cookQ=1;this.msg='Perfect cook — right in the green! Work it while it is hot'}
    else if(p.cook<GREEN[0]){p.cookQ=.25;this.msg='Undercooked — pulled at '+Math.round(p.cook)+'%. The grade will suffer'}
    else{p.cookQ=.15;this.msg='Overcooked at '+Math.round(p.cook)+'% — scorched! The grade is ruined'}
  }
  evalGrind(){
    const p=this.p
    if(p.grind>=GREEN[0]&&p.grind<=GREEN[1])p.grindQ=1
    else if(p.grind<GREEN[0])p.grindQ=.25
    else p.grindQ=.15
  }
  finishBlade(){
    // FORGEBOUND's grade weights: hot-hit ratio .35, quench .28, grind .15,
    // cook .22, plus a whisper of hammer-upgrade luck. A bad cook or a bad
    // edge caps the grade, exactly as in FORGEBOUND's assembly.
    const p=this.p
    // An order blade joins the ready stock, and the stock caps at 50:
    // refuse BEFORE anything is spent or cleared, so no blade is
    // created just for the validator's slice to destroy and no false
    // "forged for the board" is claimed. The workpiece stays at the
    // stone, finishable the moment stock frees up (deliver blades,
    // or pack some away) — the only cost is the iron already in it,
    // exactly what the idiom spends on any blade in progress.
    if(p.forOrder&&p.stockBlades.length>=50){this.msg='The ready stock is full (50 blades) — deliver some at the order board, or pack some away, before finishing another for it';return false}
    const hotRatio=p.tot?p.hot/p.tot:0
    const score=hotRatio*.35+p.quenchQ*.28+p.grindQ*.15+p.cookQ*.22+(p.tiers.hammer-1)*.01 // Stage 5: the luck term is FORGEBOUND's +1% per hammer rung — at the migration rungs (tiers 1–3) it is the old upgrade's +.01/rank exactly
    let grade=score>.82?'Masterwork':score>.55?'Fine':'Rough'
    if(p.cookQ<.5)grade='Rough'
    else if(p.cookQ<1&&grade==='Masterwork')grade='Fine'
    if(p.grindQ<.5)grade='Rough'
    const gradeDmg=grade==='Masterwork'?4:grade==='Rough'?-2:0
    this.clearPiece()
    p.stage=0;p.blades++
    if(p.forOrder){
      // Stage 6: an order blade is surplus — it goes to the ready
      // stock for the order board instead of onto the player's back.
      // Rank does not advance and the worn blade's grade is
      // untouched: orders are side income, never progression.
      p.stockBlades.push({grade,gradeDmg,rank:p.rank})
      this.finished='order'
      this.msg=grade+' '+swordNames[p.rank]+' forged for the order board — deliver it at the board by the gate'
    }else{
      p.grade=grade;p.gradeDmg=gradeDmg
      // Stage 8: the new blade becomes the carried sword. Where an
      // old sword rode (a hand or a hip) the new one takes its
      // place; the FIRST blade a smith ever forges — when no sword
      // existed at all — comes to rest on a hip (right preferred,
      // the other if the shield is sitting there).
      if(p.gear.sword==='none')p.gear.sword=p.gear.shield==='hip1'?'hip0':'hip1'
      this.finished=true
      if(p.rank<6)p.rank++
      else p.gold+=90
      p.swordRank=p.rank
      this.msg=grade+' '+this.blade+' forged — '+this.damage+' damage'
    }
    this.resetWork();this.changed();this.validateItems('finish');return true
  }
  heat(dt){
    // Drives the workpiece temperature at home. Returns 'ready' once when the
    // cook first enters the green, 'scrap' when an overcook ruins the piece,
    // and false otherwise. (The name is kept: main.js polls it every frame.)
    const p=this.p
    if(this.floor||!p.stage)return false
    let event=false
    for(let left=dt;left>0;left-=Math.min(.05,left)){
      const h=Math.min(.05,left)
      if(p.stage===2&&p.loc==='forge'){
        // In the furnace (Stage 3): the heat itself comes from the
        // bellows — pump() is the only climb. Seated between pumps the
        // piece just breathes with the coals: it drifts slowly down
        // toward the ember floor (25) and never gains a degree on its
        // own, so working heat takes working arms. The cook follows the
        // heat up to the green, then keeps cooking while the metal is
        // hot enough to cook — the follow is keyed on the cook, not the
        // temperature, so stepwise pump-heating catches the cook up to
        // the green exactly as the old continuous climb did, and the
        // climb is guarded so a cooled piece's cook never runs backward.
        // Heating is location-driven, exactly like the cooling below: a
        // piece that is not physically seated in the forge gains no heat
        // and no cook, whatever its stage says (validation keeps stage 2
        // paired with the furnace seat, so the two can only disagree in
        // corrupt state — and even then the piece just cools where it lies).
        // Stage 5: the seated breathing is FORGEBOUND's forge-heat
        // fade — BELLOWS_DECAY relative to the starter bellows' .55,
        // so tier 1 breathes at Stage 3's 1.5/s exactly and the top
        // rung holds a seated piece's heat five times longer. The
        // cook climb takes BELLOWS_COOK the same way: FORGEBOUND's
        // better bellows cook STEADIER, not faster (its ×0.7 at the
        // Grand rung), widening the working window above the green —
        // the speed a tier buys is in the stroke (BELLOWS_PUMP), so
        // the green still arrives sooner, it just stops rushing past.
        if(p.temp>25)p.temp=Math.max(25,p.temp-h*1.5*(BELLOWS_DECAY[p.tiers.bellows-1]/.55))
        if(!p.cookDone){
          if(p.cook<GREEN[0])p.cook=Math.max(p.cook,Math.min(GREEN[0],p.temp))
          else if(p.temp>65)p.cook+=h*(p.temp-65)*.028*BELLOWS_COOK[p.tiers.bellows-1]*(p.cook>=GREEN[0]?1.2:1)
          if(p.cook>=GREEN[0]&&!this._ready){this._ready=true;event='ready'}
          if(p.cook>=100){
            this.resetWork();this.clearPiece();p.stage=0
            this.msg='Overcooked — the ingot cracked into scrap! The iron is lost'
            this.changed();this.validateItems('scrap');return 'scrap'
          }
        }
      }else if(p.stage>=2&&p.stage<=7&&p.loc!=='forge'&&p.loc!=='pack'){ // a piece stored in the backpack is frozen as it went in — no cooling, no cooking, until it is carried again
        // Out of the furnace the piece cools — fastest on the anvil,
        // slower in the hand or the tongs (Stage 2: where it physically
        // is, not just which stage it is at). Stage 5 scales the rate
        // by the ladders, stacked exactly as FORGEBOUND stacks them:
        // BELLOWS_COOL (relative to the starter's .97) on every loose
        // piece, and TONGS_KEEP on top while the piece rides in the
        // tongs. At tier 1 in both, both factors are 1 and Stage 2's
        // rates stand untouched.
        p.temp=Math.max(0,p.temp-h*(p.loc==='anvil'?2.6:1.9)*(BELLOWS_COOL[p.tiers.bellows-1]/.97)*(p.loc==='tongs'?TONGS_KEEP[p.tiers.tongs-1]:1))
      }
    }
    // Persist the thermal state as it moves, not only on events: otherwise
    // quitting mid-cook or mid-cool reloads the last event's snapshot and
    // rolls the piece back (a blade cooled below the quench band came back
    // quench-hot; an overcook reverted to the 'ready' moment). Bucketed
    // like world.js's piece-refresh key, so this marks the save dirty a
    // few times a second at most while heat moves — never once per frame.
    const tk=p.stage+'|'+Math.round(p.temp/6)+'|'+Math.round(p.cook/2)
    if(tk!==this._tk){this._tk=tk;this.changed()}
    if(event)this.changed()
    return event
  }
  grindPass(speed=0){
    const p=this.p
    // Stage 2: grinding is contact work — the blade must be in a hand or
    // in the tongs, held on the wheel. (Stage 1's station press gated
    // this from outside; the gate lives in the rules now.)
    if(p.stage!==8||(p.loc!=='hand'&&p.loc!=='tongs'))return false
    this.validateItems('grind') // entry sweep, as in takeIron: the stone's bite is read off the tiers below, and finishBlade off the ready stock
    if(p.grind>=GREEN[0]&&p.grind<=GREEN[1]){this.evalGrind();return this.finishBlade()}
    // Past the band the player chooses when to stop, as in FORGEBOUND: a
    // press at the stone takes the over-ground blade as it is — it still
    // finishes, but evalGrind scores the wasted edge .15 and the grade is
    // capped at Rough. Only swinging on can push it to 100 and break it.
    if(p.grind>GREEN[1]&&!speed){this.evalGrind();return this.finishBlade()}
    const f=speed?Math.max(.8,Math.min(1.5,speed/3)):1
    let step=GRIND_STEP[p.tiers.stone-1]*f // Stage 5: the whetstone ladder's bite — the old 19+3×rank at its first three rungs
    // A careful pass — a press, or a swing no harder than standard — can
    // never jump clean over the green: as the edge nears the band the stone
    // bites less, so the step shrinks toward the headroom left below 80.
    // (Raw steps trapped some ranks: at rank 1 a press stepped 22, 44, 66,
    // 88, 100 and broke every blade.) Hard swings (f>1) stay uncapped, so
    // wild grinding can still overshoot the band or break the blade.
    if(f<=1&&p.grind<GREEN[1])step=Math.min(step,Math.max(2,(GREEN[1]-p.grind)*.6))
    p.grind=Math.min(100,p.grind+step)
    if(p.grind>=100){
      this.resetWork();this.clearPiece();p.stage=0
      this.msg='Over-ground — the edge crumbled and the blade broke! The iron is lost'
      this.changed();this.validateItems('break');return true
    }
    if(p.grind>=GREEN[0]&&p.grind<=GREEN[1]){this.evalGrind();return this.finishBlade()}
    this.msg=p.grind>GREEN[1]?'Over-ground at '+Math.round(p.grind)+'% — the edge is wasting thin. Press the trigger at the stone to take the blade as it is, or keep it on the wheel and risk the break':'Sharpening… '+Math.round(p.grind)+'% — stop in the green (70–80%)'
    this.changed();return true
  }
  // ---- Stage 8: the carried loadout --------------------------------------
  // Sword and shield ride the two interchangeable hips or a hand;
  // the shield's third home is its smithy stand. The pick rides a
  // shoulder slot or a hand. Sword and pick can also rest on a surface.
  // The backpack hangs on its smithy hook,
  // rides the back, or is held swung round in front. Every verb is
  // a state change and ends in validateItems, like every other.
  // Drawing into a busy hand stows what the hand holds first — the
  // held weapon goes to its home hip (the other hip if the home
  // hip is where the drawn item sits), the held pick goes back to
  // the shoulder it was drawn from — so a hand never holds two
  // things and nothing is ever duplicated or stranded.
  gearHand(hand){const p=this.p;return p.gear.sword==='hand'+hand?'sword':p.gear.shield==='hand'+hand?'shield':p.pickLoc==='hand'+hand?'pick':''}
  loadoutFree(hand){return this.p.packBy!==hand&&!this.p.hands[hand]&&!this.gearHand(hand)}
  reconcileDrops(){
    const p=this.p
    let repaired=false
    if(!p.gearDrop||typeof p.gearDrop!=='object'||Array.isArray(p.gearDrop)){p.gearDrop={};repaired=true}
    for(const kind of ['sword','pick']){
      const d=p.gearDrop[kind],pick=kind==='pick'
      if((pick?p.pickLoc:p.gear.sword)!=='floor'){
        if(d!==null){p.gearDrop[kind]=null;repaired=true}
      }else if(!d||d.depth!==this.floor||![d.x,d.y,d.z,d.yaw].every(Number.isFinite)||
          d.y<0||d.y>1.4||(this.floor?Math.hypot(d.x,d.z)>4.851:Math.abs(d.x)>4.761||Math.abs(d.z)>4.501)){
        p.gearDrop[kind]={x:pick?.55:-.55,y:.055,z:3.5,yaw:Math.PI/2,depth:this.floor}
        repaired=true
      }
    }
    return repaired
  }
  dropGear(hand,point){
    if(!this.okHand(hand)||!point||![point.x,point.y,point.z,point.yaw].every(Number.isFinite))return false
    const kind=this.gearHand(hand)
    if(kind==='pick')this.p.pickLoc='floor'
    else if(kind==='sword')this.p.gear.sword='floor'
    else return false
    this.p.gearDrop[kind]={...point,depth:this.floor}
    this.validateItems();this.changed();return true
  }
  stowHeldHome(hand){
    const p=this.p,held=this.gearHand(hand)
    if(held==='pick'){p.pickLoc='shoulder'+(this.pickFrom??1);return true}
    if(held==='sword'||held==='shield'){
      let home=p.gearHome[held]
      const other=p.gear[held==='sword'?'shield':'sword']
      if(other===home)home=home==='hip0'?'hip1':'hip0' // the drawn item is sitting on the home hip: take the other one
      p.gear[held]=home;p.gearHome[held]=home;return true
    }
    return false
  }
  shelfSword(hand,slot){
    if(this.floor||!this.okHand(hand)||!Number.isInteger(slot)||slot<0||slot>=SHELF_SIZE)return false
    this.validateItems()
    const p=this.p
    if(p.gear.sword!=='hand'+hand||p.shelf[slot])return false
    p.shelf[slot]={rank:this.swordRank,grade:p.grade}
    p.grade='';p.gradeDmg=0;p.swordRank=null;p.gear.sword='none'
    this.changed();return true
  }
  takeSword(hand,slot){
    if(this.floor||!this.okHand(hand)||!Number.isInteger(slot)||slot<0||slot>=SHELF_SIZE)return false
    this.validateItems()
    const p=this.p,b=p.shelf[slot]
    if(!b||!this.loadoutFree(hand)||p.gear.sword==='floor'||p.gear.sword.startsWith('hand'))return false
    // Exchange with the hip in one save. Never move the other hand.
    p.shelf[slot]=p.grade?{rank:this.swordRank,grade:p.grade}:null
    p.grade=b.grade;p.swordRank=b.rank;p.gear.sword='hand'+hand
    p.gradeDmg=b.grade==='Masterwork'?4:b.grade==='Rough'?-2:0
    this.changed();return true
  }
  drawGear(hand,kind){
    const p=this.p
    if(!this.okHand(hand)||(kind!=='sword'&&kind!=='shield'))return false
    this.validateItems('draw') // entry sweep, as in takeIron
    if(kind==='sword'&&(p.grade===''||p.gear.sword==='none'))return false // no blade forged yet: there is no sword to draw
    const loc=p.gear[kind]
    if(loc==='hand'+hand||loc==='hand'+(1-hand))return false // already in a hand — this one, or the other
    if(p.hands[hand]||p.packBy===hand)return false
    if(this.gearHand(hand))this.stowHeldHome(hand)
    if(kind==='sword')p.gearDrop.sword=null
    p.gear[kind]='hand'+hand
    this.changed();this.validateItems('draw');return true
  }
  stowGear(hand,kind,slot){
    const p=this.p
    if(!this.okHand(hand)||(kind!=='sword'&&kind!=='shield'))return false
    this.validateItems('stow') // entry sweep, as in takeIron
    if(p.gear[kind]!=='hand'+hand)return false
    if(slot!=='hip0'&&slot!=='hip1'&&!(kind==='shield'&&slot==='stand'))return false
    if(slot.startsWith('hip')){
      const other=kind==='sword'?'shield':'sword'
      if(p.gear[other]===slot)return false // that hip is taken
    }
    p.gear[kind]=slot
    if(slot.startsWith('hip'))p.gearHome[kind]=slot
    this.changed();this.validateItems('stow');return true
  }
  drawPick(hand){
    const p=this.p
    if(!this.okHand(hand))return false
    this.validateItems('draw-pick') // entry sweep, as in takeIron
    if(p.pickLoc.startsWith('hand'))return false // already in a hand
    if(p.hands[hand]||p.packBy===hand)return false
    if(this.gearHand(hand))this.stowHeldHome(hand)
    if(p.pickLoc!=='floor')this.pickFrom=+p.pickLoc.slice(-1)
    p.gearDrop.pick=null
    p.pickLoc='hand'+hand
    this.changed();this.validateItems('draw-pick');return true
  }
  stowPick(hand,side){
    const p=this.p
    if(!this.okHand(hand)||(side!==0&&side!==1))return false
    this.validateItems('stow-pick') // entry sweep, as in takeIron
    if(p.pickLoc!=='hand'+hand)return false
    p.pickLoc='shoulder'+side
    this.changed();this.validateItems('stow-pick');return true
  }
  // FORGEBOUND's shoulder allocation: a tool stowed on a shoulder
  // takes that side — the pack can then only be worked from the
  // opposite shoulder. No tool stowed (it is in a hand, or there is
  // none) and either shoulder can work the pack.
  packSideOk(side){return this.p.pickLoc!=='shoulder'+side}
  takePack(hand){
    const p=this.p
    if(!this.okHand(hand)||this.floor)return false
    this.validateItems('pack-take') // entry sweep, as in takeIron
    if(p.packLoc!=='hook'||!this.loadoutFree(hand))return false
    p.packLoc='held';p.packBy=hand
    this.changed();this.validateItems('pack-take');return true
  }
  swingPack(hand,side=hand){
    const p=this.p
    if(!this.okHand(hand))return false
    this.validateItems('pack-swing') // entry sweep, as in takeIron
    if(p.packLoc!=='back'||!this.okHand(side)||!this.packSideOk(side)||!this.loadoutFree(hand))return false
    p.packLoc='held';p.packBy=hand
    this.changed();this.validateItems('pack-swing');return true
  }
  wearPack(){
    const p=this.p
    this.validateItems('pack-wear') // entry sweep, as in takeIron
    if(p.packLoc!=='held')return false
    p.packLoc='back';p.packBy=-1
    this.changed();this.validateItems('pack-wear');return true
  }
  hangPack(){
    const p=this.p
    if(this.floor)return false
    this.validateItems('pack-hang') // entry sweep, as in takeIron
    if(p.packLoc!=='held')return false
    p.packLoc='hook';p.packBy=-1
    this.changed();this.validateItems('pack-hang');return true
  }
  lootStored(kind){
    let n=0
    for(let d of this.p.pack){
      if(!d)continue
      if(kind==='coal'&&d.k==='coal')n+=d.n
      else if(kind!=='coal'&&d.k==='ore'&&(d.rare?'azurite':'iron')===kind)n+=d.n
    }
    return n
  }
  packStoreLoot(slot,kind,n){
    // A mined lump, carried in a hand, goes into the worn pack. The
    // run counters were credited when the seam broke (they are the
    // economy of record); this moves the pieces' physical form into
    // a slot, and the shared check keeps the stored stacks at or
    // below what the run actually holds.
    const p=this.p
    if(!this.run||!['iron','azurite','coal'].includes(kind)||!Number.isInteger(n)||n<1||n>999)return false
    this.validateItems('pack-loot') // entry sweep, as in takeIron
    if(p.packLoc==='hook')return false // the pack is not with you: on its hook at home it is left behind, and no store reaches back up the mine for it — the same answer takePack gives the hook
    const tally=kind==='iron'?this.run.iron:kind==='azurite'?this.run.crystal:this.run.coal||0
    if(this.lootStored(kind)+n>tally)return false // never store more than was mined
    const at=p.pack.findIndex(d=>d&&(kind==='coal'?d.k==='coal':d.k==='ore'&&(d.rare?'azurite':'iron')===kind))
    if(at>=0){
      if(p.pack[at].n+n>999)return false // one stack per kind, capped at 999 like the bins: a merge past the cap would not survive the sweep below, so the lump stays in hand instead
      p.pack[at].n+=n;this.changed();this.validateItems('pack-loot');return true
    }
    if(!Number.isInteger(slot)||slot<0||slot>26||p.pack[slot])return false
    p.pack[slot]=kind==='coal'?{k:'coal',n}:{k:'ore',rare:kind==='azurite',n}
    this.changed();this.validateItems('pack-loot');return true
  }
  packRetrieveLoot(slot){
    const p=this.p
    if(!this.run||!Number.isInteger(slot)||slot<0||slot>26)return null
    this.validateItems('pack-loot-out') // entry sweep, as in takeIron
    if(p.packLoc==='hook')return null // left behind on its hook: nothing comes out of a pack that is not with you
    const d=p.pack[slot]
    if(!d||(d.k!=='ore'&&d.k!=='coal'))return null
    const out={kind:d.k==='coal'?'coal':d.rare?'azurite':'iron',n:d.n}
    p.pack[slot]=null
    this.changed();this.validateItems('pack-loot-out');return out
  }
  // ---- Stage 6: teach-the-game item positions ---------------------------
  // FORGEBOUND's Set Item Positions, for the four pairings Emberdelve's
  // physical layer has. The player arms a pairing in the pause menu,
  // then grabs the item the way they want to hold it: main.js reads the
  // item's transform relative to the grabbing anchor (hand / tongs) at
  // that grab and calls teachPos. From then on every join of that pair
  // snaps to the taught transform (main.js's poseItems reads relFor).
  // Each pairing resets independently; the setter itself stays until
  // the player says otherwise.
  relFor(key){
    const e=this.p.pos[key]
    const d=posEntryOk(e)?e:POS_DEF[key],n=Math.hypot(...d.q)||1
    return {p:[...d.p],q:d.q.map(v=>v/n)}
  }
  teachPos(key,p,q){
    if(!POS_KEYS.includes(key)||!posVecOk(p,3)||!posVecOk(q,4))return false
    const n=Math.hypot(...q)
    if(n<=.01)return false
    this.validateItems('teach') // entry sweep, as in takeIron: the taught entry is written into pos below
    this.p.pos[key]={p:[...p],q:q.map(v=>v/n)}
    this.p.posV++;this.changed();this.validateItems('teach');return true
  }
  resetPos(key){
    if(!POS_KEYS.includes(key))return false
    this.validateItems('teach-reset') // entry sweep, as in takeIron: the pairing is read out of pos below
    if(this.p.pos[key]){delete this.p.pos[key];this.p.posV++}
    this.changed();this.validateItems('teach-reset');return true
  }
  // ---- Stage 6: the physical backpack -----------------------------------
  // 27 slots on three pages of nine, in the save as descriptors. What
  // can be stored is what the smithy hands can hold: the hammer, the
  // tongs, the workpiece itself (stored whole — its stage, heat and
  // cook ride in the profile's own fields and freeze while stored),
  // and ready blades forged for the order board. Stage 8: this same
  // pack is also the cave's run pack — worn down the mine on the
  // player's back (hook / back / held, above), with mined loot
  // stored into it by hand as descriptors over the run counters.
  // A fall loses the run's loot stacks, never the smithy contents
  // stored here. Every store and retrieve ends in validateItems,
  // like every state change.
  packFree(){return this.p.pack.indexOf(null)}
  packSlotOf(kind){return this.p.pack.findIndex(d=>d&&d.k===kind)}
  packStore(hand,slot){
    const p=this.p
    if(!this.okHand(hand)||this.floor)return false
    if(!Number.isInteger(slot)||slot<0||slot>26)return false
    this.validateItems('pack-store') // entry sweep, as in takeIron: the slot is read out of the pack below, and written into it further down
    if(p.pack[slot])return false
    if(this.carrier()===hand){
      // The workpiece goes in whole. If it rides in the tongs, the
      // tongs stay in their hand — only the piece is stored. (This
      // branch comes first: the tongs hand of a clamped piece IS
      // its carrier, not a plain tongs store.)
      if(p.hands[hand]==='piece')p.hands[hand]=''
      p.pack[slot]={k:'piece'};p.loc='pack';p.clamp=false;p.by=-1
      this.changed();this.validateItems('pack-store');return true
    }
    const held=p.hands[hand]
    if(held==='hammer'||held==='tongs'){
      if(held==='tongs'&&p.clamp)return false // unreachable while clamped (the carrier branch took it) — kept as the rule's statement
      p.pack[slot]={k:held};p.hands[hand]=''
      this.changed();this.validateItems('pack-store');return true
    }
    return false
  }
  packRetrieve(hand,slot){
    const p=this.p
    if(!this.okHand(hand)||this.floor)return false
    if(!Number.isInteger(slot)||slot<0||slot>26)return false
    this.validateItems('pack-retrieve') // entry sweep, as in takeIron: the descriptor is read out of the pack below, and the slot cleared further down
    const d=p.pack[slot]
    if(!d||d.k==='blade')return false // blades come out through packRetrieveBlade — they are stock, not hand items
    if(d.k==='ore'||d.k==='coal')return false // Stage 8: cave loot comes out through packRetrieveLoot — it is not the workpiece
    if(d.k==='hammer'||d.k==='tongs'){
      if(!this.loadoutFree(hand))return false
      p.pack[slot]=null;p.hands[hand]=d.k
      this.changed();this.validateItems('pack-retrieve');return true
    }
    // The workpiece: FORGEBOUND's rule survives the port — glowing
    // metal is tong work, even out of a backpack. A hot piece can
    // only be retrieved into a hand already holding the tongs (it
    // comes out clamped); a cold piece needs a bare empty hand.
    if(this.pieceHot){
      if(p.hands[hand]!=='tongs'||p.clamp){this.msg='Too hot to take out bare-handed — hold the tongs and take it out into them';return false}
      p.pack[slot]=null;p.loc='tongs';p.clamp=true;p.by=hand
    }else{
      if(!this.loadoutFree(hand))return false
      p.pack[slot]=null;p.loc='hand';p.by=hand;p.hands[hand]='piece'
    }
    this.changed();this.validateItems('pack-retrieve');return true
  }
  packStoreBlade(slot){
    // A ready blade (forged for the board) moves from the ready stock
    // into a pack slot — the most recent one first.
    const p=this.p
    if(this.floor||!Number.isInteger(slot)||slot<0||slot>26)return false
    this.validateItems('pack-store-blade') // entry sweep, as in takeIron: the blade is popped off the ready stock below, whose entries the sweep has verified
    if(p.pack[slot]||!p.stockBlades.length)return false
    const b=p.stockBlades.pop()
    p.pack[slot]={k:'blade',grade:b.grade,gradeDmg:b.gradeDmg,rank:b.rank}
    this.changed();this.validateItems('pack-store-blade');return true
  }
  packRetrieveBlade(slot){
    const p=this.p
    if(this.floor||!Number.isInteger(slot)||slot<0||slot>26)return false
    this.validateItems('pack-retrieve-blade') // entry sweep, as in takeIron: the descriptor is read out of the pack below, and the blade pushed onto the ready stock
    const d=p.pack[slot]
    if(!d||d.k!=='blade')return false
    // The stock cap is the verb's to refuse, not the validator's to
    // enforce after the fact: at a full stock the blade stays in its
    // slot, untouched — retrieving first and letting the shared
    // check's corruption slice drop it would destroy a real blade.
    if(p.stockBlades.length>=50){this.msg='The ready stock is full (50 blades) — deliver some at the order board before taking more out';return false}
    p.pack[slot]=null;p.stockBlades.push({grade:d.grade,gradeDmg:d.gradeDmg,rank:d.rank})
    this.changed();this.validateItems('pack-retrieve-blade');return true
  }
  // ---- Stage 6: the order board ------------------------------------------
  // Side income, never progression: the board asks for extra blades
  // of a rank and a minimum grade; forging with the order target set
  // (setForgeForOrder) sends finished blades to the ready stock
  // instead of equipping them, and delivering pays FORGEBOUND's
  // grade table plus 15 per rank. Generation is seeded from the
  // profile's own counters, so it is deterministic for a given state.
  ensureOrder(){
    const p=this.p
    // Stage 7: judge and generate from repaired state, as the
    // pricing verbs do — a rank corrupted in memory behind
    // validation's back once flowed straight into a fresh order,
    // this verb's own trailing sweep then nulled that order as
    // invalid, and ensureOrder returned the null it had just made
    // for deliverOrder to dereference. The entry sweep repairs
    // the rank (and the standing order, if any) before either is
    // read, so a generated order is built from real values and
    // survives its own check; the generation still re-checks
    // after its sweep and generates once more from the repaired
    // state if the sweep ever did null it, so this never returns
    // null to a caller.
    this.validateItems('order')
    if(p.order)return p.order
    for(let tries=0;tries<2&&!p.order;tries++){
      const r=random(1000+p.ordersDone*331+p.blades*17+p.rank*7)
      const need=r()<.75?1:2,gr=r()
      p.order={rank:p.rank,grade:gr<.5?'':gr<.78?'Fine':'Masterwork',need,have:0}
      this.changed();this.validateItems('order-new')
    }
    return p.order
  }
  setForgeForOrder(b){
    const p=this.p
    if(this.floor||p.stage)return false
    p.forOrder=!!b;this.changed();this.validateItems('forge-target');return true
  }
  orderPay(b){return GRADE_PAY[b.grade]+15*b.rank}
  deliverOrder(){
    const p=this.p,o=this.ensureOrder()
    if(!o){this.msg='No order is pinned on the board';return 0} // ensureOrder never returns null after its re-check — the refusal stands guard regardless, rather than dereferencing one
    let paid=0,taken=0
    while(o.have<o.need){
      // The cheapest qualifying blade goes first — a Masterwork is
      // never spent where a Rough would do.
      let best=-1
      for(let i=0;i<p.stockBlades.length;i++){
        const b=p.stockBlades[i]
        if(b.rank<o.rank||GRADE_RANK[b.grade]<GRADE_RANK[o.grade||'Rough'])continue
        if(best<0||GRADE_RANK[b.grade]<GRADE_RANK[p.stockBlades[best].grade]||(GRADE_RANK[b.grade]===GRADE_RANK[p.stockBlades[best].grade]&&b.rank<p.stockBlades[best].rank))best=i
      }
      if(best<0)break
      paid+=this.orderPay(p.stockBlades[best]);p.stockBlades.splice(best,1);o.have++;taken++
    }
    // Completion is checked BEFORE the nothing-delivered refusal, and
    // on the order's own count rather than on what this call carried:
    // an order a corrupt save left already satisfied (have == need)
    // finalises right here — bonus paid exactly once, fresh order
    // pinned — instead of sitting forever un-completable behind a
    // delivery loop that has nothing left to run.
    if(o.have>=o.need){
      p.ordersDone++;p.gold+=paid+20
      this.msg=(taken?'Delivered '+taken+' blade'+(taken>1?'s':'')+' — '+paid+' gold · ':'')+'Order complete! +20 gold bonus — a new order is pinned up'
      p.order=null;this.ensureOrder()
      this.changed();this.validateItems('deliver');return paid
    }
    if(!taken){this.msg='No ready blade fits this order yet — forge one for the board';this.validateItems('deliver');return 0}
    p.gold+=paid
    this.msg='Delivered '+taken+' blade'+(taken>1?'s':'')+' — '+paid+' gold'
    this.changed();this.validateItems('deliver');return paid
  }
  // Stage 1's press-loop use(station) is gone: every transition it made
  // is a physical verb above now (takeIron / grabPiece / clampPiece /
  // placePiece / dip / hammerHit / grindPass), with the same numbers.
}
