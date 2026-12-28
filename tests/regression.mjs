// Run with Node 22.18+ using node --test tests/regression.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import {Game} from '../game.js'
import {refreshPiece} from '../world.js'
import {group} from '../draw.js'
import {lump} from '../models.js'
import {Box3,Vector3} from '../three.module.min.js'
import {falling,advanceFall,supportHeight} from '../physics.js'
import {readSlot,writeSlot} from '../slots.js'

for(const h of [0,1]){
 test('Ore and coal in different hands, fuel hand '+h,()=>{
  const game=new Game()
  assert.ok(game.takeIron(1-h))
  assert.ok(game.takeCoal(h))
  assert.equal(game.takeCoal(h),false)
  assert.equal(game.releaseCoal(h,'chest'),false)
  assert.ok(game.releaseCoal(h,'forge'))
  assert.ok(game.placePiece('forge'))
  assert.equal(game.p.coal,2)
  assert.equal(game.p.fuelReady,false)
  assert.equal(game.p.stage,2)
 })
 test('Pack, independent tools and automatic fuel, hand '+h,()=>{
  const game=new Game()
  assert.ok(game.takePack(h))
  assert.equal(game.takeIron(h),false)
  assert.ok(game.takeCoal(1-h))
  assert.ok(game.releaseCoal(1-h,'coal'))
  assert.ok(game.wearPack())
  assert.ok(game.grabTool(h,'hammer')&&game.grabTool(1-h,'tongs'))
  assert.ok(game.releaseTool(1-h)&&game.takeIron(1-h)&&game.placePiece('forge'))
  assert.equal(game.p.coal,2)
  assert.equal(game.p.hands[h],'hammer')
 })
}

test('Held and dropped coal return exactly once across saves or room changes',()=>{
 const saved=new Map(),store={get:k=>saved.get(k),set:(k,v)=>saved.set(k,v)}
 const game=new Game()
 assert.ok(game.takeCoal(0)&&game.takeCoal(1))
 assert.equal(game.p.coal,1)
 assert.ok(game.releaseCoal(0,'floor'))
 writeSlot(store,1,{p:game.p})
 const restored=new Game(readSlot(store,1).p)
 assert.equal(restored.p.coal,3)
 assert.equal(restored.coalOut,0)
 assert.ok(game.start())
 assert.equal(game.p.coal,3)
 assert.equal(game.takeCoal(0),false)
 assert.deepEqual(game.p.hands,['',''])
})

test('Empty bins refuse withdrawals, full bins reserve return space',()=>{
 const empty=new Game({coal:0})
 assert.equal(empty.takeCoal(0),false)
 assert.ok(empty.takeIron(1))
 assert.equal(empty.placePiece('forge'),false)
 assert.ok(empty.returnIron(1))
 assert.equal(empty.p.iron,3)
 const full=new Game({coal:999,gold:18})
 assert.ok(full.takeCoal(1))
 assert.equal(full.buyCoal(),false)
 assert.ok(full.releaseCoal(1,'coal'))
 assert.equal(full.p.coal,999)
})

test('Hoard charm preserves gold and adds only the stated kill bonus',()=>{
 const game=new Game()
 game.start(1)
 game.run.gold=21
 const before=game.run.gold
 for(const foe of game.foes)game.hit(foe,1000)
 assert.equal(game.run.gold,before+game.foes.length*12)
 const savedGold=game.run.gold
 game.choices=()=>[['Hoard charm','','hoard']]
 assert.ok(game.descend('hoard'))
 assert.equal(game.run.gold,savedGold)
 game.hit(game.foes[0],1000)
 assert.equal(game.run.gold,savedGold+19)
})

test('Mining and backpack transfers bank one yield, including after retrieval',()=>{
 const game=new Game()
 game.takePack(0);game.wearPack();game.start(11)
 const seam=game.seams.find(o=>!o.rare)
 while(seam.hp>0)game.mine(seam)
 assert.ok(game.packStoreLoot(0,'coal',2))
 assert.deepEqual(game.packRetrieveLoot(0),{kind:'coal',n:2})
 assert.ok(game.packStoreLoot(1,'coal',2))
 assert.equal(game.packStoreLoot(2,'coal',1),false)
 game.returnHome()
 assert.equal(game.p.coal,5)
 assert.equal(game.p.iron,3+seam.yield)
 assert.equal(game.lootStored('coal'),0)
})

test('Drops settle on surfaces without tunnelling at high and low frame rates',()=>{
 assert.equal(supportHeight(-.28,-1.38),1.027)
 assert.equal(supportHeight(-2.28,-2.21),1.1)
 for(const fps of [15,60,72,90,120]){
  const body=falling(1.65,.07)
  for(let i=0;i<2*fps;i++){
   advanceFall(body,1/fps)
   assert.ok(body.y>=body.rest)
   if(i===0)assert.ok(body.y<1.65&&body.y>1.5)
  }
  assert.ok(body.done)
  assert.equal(body.y,.07)
 }
})

test('First blade from stock through forging, quench, sharpening and dual wield',()=>{
 const game=new Game()
 assert.ok(game.takeIron(0)&&game.takeCoal(1))
 assert.ok(game.releaseCoal(1,'forge')&&game.placePiece('forge'))
 for(let i=0;i<24&&game.p.cook<70;i++){
  assert.ok(game.pump());game.heat(.25)
 }
 assert.ok(game.p.cook>=70&&game.p.cook<=80)
 assert.ok(game.grabTool(0,'tongs')&&game.grabTool(1,'hammer'))
 assert.ok(game.clampPiece(0)&&game.placePiece('anvil'))
 for(let n=0;n<game.hits;n++)assert.ok(game.hammerHit())
 assert.ok(game.clampPiece(0))
 while(game.p.temp>68)game.heat(.25)
 assert.ok(game.dip())
 for(let pass=0;pass<20&&game.p.stage;pass++)assert.ok(game.grindPass())
 assert.equal(game.p.blades,1)
 assert.equal(game.p.coal,2)
 assert.ok(game.releaseTool(0)&&game.releaseTool(1))
 assert.ok(game.drawGear(0,'sword')&&game.drawPick(1))
 assert.ok(game.start(37))
 assert.equal(game.gearHand(0),'sword')
 assert.equal(game.gearHand(1),'pick')
})

test('Stored swords retain damage, rank and grade across saves and upgrades',()=>{
 const game=new Game({rank:2,grade:'Masterwork'})
 assert.equal(game.swordRank,2)
 const damage=game.damage,name=game.blade
 assert.ok(game.drawGear(1,'sword'))
 assert.ok(game.shelfSword(1,2))
 assert.equal(game.p.gear.sword,'none')
 assert.equal(game.p.gradeDmg,0)
 assert.equal(game.shelfSword(1,2),false)
 assert.equal(game.drawGear(1,'sword'),false)
 const loaded=new Game(JSON.parse(JSON.stringify(game.p)))
 assert.ok(loaded.finishBlade())
 assert.equal(loaded.swordRank,3)
 const other=loaded.damage
 assert.ok(loaded.drawPick(1))
 assert.ok(loaded.takeSword(0,2))
 assert.equal(loaded.gearHand(1),'pick')
 assert.equal(loaded.swordRank,2)
 assert.equal(loaded.blade,name)
 assert.equal(loaded.damage,damage)
 assert.equal(loaded.p.rank,3)
 assert.equal(loaded.cost,6)
 assert.equal(loaded.p.shelf[2].rank,3)
 assert.equal(loaded.shelfSword(0,2),false)
 assert.ok(loaded.shelfSword(0,4))
 assert.ok(loaded.takeSword(0,2))
 assert.equal(loaded.damage,other)
 assert.equal(loaded.p.shelf[2],null)
 assert.equal(loaded.p.shelf[4].grade,'Masterwork')
})

test('Five shelf slots start empty and never duplicate or overwrite a blade',()=>{
 const g=new Game()
 assert.deepEqual(g.p.shelf,[null,null,null,null,null])
 for(let i=0;i<5;i++){
  assert.equal(g.takeSword(0,i),false)
  assert.ok(g.finishBlade())
  assert.ok(g.drawGear(i%2,'sword'))
  assert.ok(g.shelfSword(i%2,i))
 }
 const full=JSON.stringify(g.p.shelf)
 assert.ok(g.grabTool(1,'tongs'))
 assert.equal(g.takeSword(1,0),false)
 assert.equal(g.takeSword(0,5),false)
 assert.equal(g.takeSword(0,-1),false)
 assert.equal(JSON.stringify(g.p.shelf),full)
 assert.ok(g.takeSword(0,3))
 assert.ok(g.releaseTool(1))
 assert.equal(g.takeSword(1,1),false)
 assert.ok(g.start(5))
 assert.equal(g.shelfSword(0,3),false)
 assert.equal(g.gearHand(0),'sword')
 assert.equal(g.p.shelf.filter(Boolean).length,4)
})

test('Legacy and malformed blade saves cannot equip out-of-range swords',()=>{
 const g=new Game({rank:3,grade:'Fine',swordRank:99,shelf:[{},undefined,{rank:9,grade:'Fine'},{rank:2,grade:'fake'},null,{}]})
 assert.equal(g.swordRank,3)
 assert.deepEqual(g.p.shelf,[null,null,null,null,null])
 assert.equal(g.takeSword(0,2),false)
})

test('Bin ore matches mined iron until the forge accepts it and replaces it with one ingot',()=>{
 const room={targets:[],piece:group(),bin:group()}
 const game=new Game({coal:0,gold:6})
 assert.ok(game.takeIron(0))
 assert.match(game.objective,/coal bin is empty/)
 assert.equal(game.placePiece('forge'),false)
 refreshPiece(room,game)
 const mined=lump(null,'iron',game.cost)
 const ore=room.blade
 assert.equal(game.pieceName,'Iron ore')
 assert.deepEqual(ore.children[0].geometry.attributes.position.array,mined.children[0].geometry.attributes.position.array)
 assert.deepEqual(ore.children[0].geometry.attributes.color.array,mined.children[0].geometry.attributes.color.array)
 assert.ok(game.packStore(0,0))
 const restored=new Game(structuredClone(game.p))
 assert.ok(restored.packRetrieve(1,0))
 assert.ok(restored.placePiece('floor',[0,.07,0]))
 refreshPiece(room,restored)
 assert.equal(room.blade,ore)
 assert.ok(restored.grabPiece(0))
 assert.ok(restored.returnIron(0))
 refreshPiece(room,restored)
 assert.equal(room.piece.children.length,0)
 assert.ok(restored.takeIron(1))
 assert.ok(restored.buyCoal())
 assert.match(restored.objective,/ore to the forge/)
 refreshPiece(room,restored)
 assert.equal(restored.pieceName,'Iron ore')
 assert.ok(restored.dropHand(1,'forge'))
 refreshPiece(room,restored)
 assert.equal(restored.pieceName,'Ingot')
 assert.equal(restored.p.coal,2)
 assert.equal(room.piece.children.length,1)
 const size=new Box3().setFromObject(room.piece).getSize(new Vector3())
 assert.ok(size.x>3*size.z && size.x>3*size.y)
 assert.equal(restored.returnIron(1),false)
})

test('Azurite from a banked vein can be picked up, set down and returned in either hand',()=>{
 const g=new Game()
 assert.equal(g.takeAzurite(0),false)
 g.start(17)
 const vein=g.seams.find(s=>s.rare)
 while(vein.hp>0)g.mine(vein)
 assert.equal(g.takeAzurite(0),false)
 g.returnHome()
 assert.equal(g.p.crystal,1)
 assert.ok(g.takeAzurite(0)&&g.takeCoal(1))
 assert.equal(g.takeAzurite(1),false)
 assert.equal(g.dropHand(0,'coal'),false)
 assert.equal(g.dropHand(0,'forge'),false)
 assert.equal(g.p.fuelReady,false)
 assert.ok(g.dropHand(0,'floor')&&g.dropHand(1,'coal'))
 assert.equal(g.takeAzurite(1),false)
 assert.ok(g.takeAzurite(1,true))
 assert.equal(g.takeAzurite(0,true),false)
 assert.ok(g.dropHand(1,'azurite'))
 assert.deepEqual([g.p.crystal,g.p.coal,g.azuriteOut],[1,3,0])
})

test('Two loose crystals bank exactly once and only bin stock pays for a recipe',()=>{
 const g=new Game({rank:2,crystal:2,iron:5})
 assert.ok(g.takeAzurite(0)&&g.takeAzurite(1))
 assert.ok(g.releaseAzurite(0,'floor'))
 assert.equal(g.takeIron(0),false)
 assert.equal(g.p.iron,5)
 const restored=new Game(structuredClone(g.p))
 restored.tidyMaterials()
 assert.equal(restored.p.crystal,2)
 assert.equal(restored.azuriteOut,0)
 assert.ok(g.releaseAzurite(1,'azurite'))
 assert.ok(g.takeIron(0))
 assert.deepEqual([g.p.iron,g.p.crystal,g.azuriteOut],[0,0,1])
 assert.ok(g.returnIron(0)&&g.start(10))
 assert.deepEqual([g.p.iron,g.p.crystal,g.azuriteOut],[5,2,0])
})

test('Both weapons persist loose, can change hands and only stow in free slots',()=>{
 const g=new Game()
 g.finishBlade()
 assert.ok(g.drawGear(0,'sword')&&g.drawPick(1))
 const sword={x:-1,y:.055,z:2,yaw:.5},pick={x:1,y:.055,z:2,yaw:-.5}
 assert.equal(g.dropGear(0,{...sword,x:NaN}),false)
 assert.ok(g.dropGear(0,sword)&&g.dropGear(1,pick))
 assert.equal(g.dropGear(0,sword),false)
 const saved=new Game(structuredClone(g.p))
 assert.deepEqual(saved.p.gearDrop,{sword:{...sword,depth:0},pick:{...pick,depth:0}})
 assert.ok(saved.drawPick(0)&&saved.drawGear(1,'sword'))
 assert.deepEqual(saved.p.gearDrop,{sword:null,pick:null})
 assert.ok(saved.stowPick(0,0))
 assert.ok(saved.drawGear(0,'shield')&&saved.stowGear(0,'shield','hip1'))
 assert.equal(saved.stowGear(1,'sword','hip1'),false)
 assert.ok(saved.stowGear(1,'sword','hip0'))
 assert.equal(saved.p.pickLoc,'shoulder0')
})

test('Loose gear stays recoverable on room changes, defeat and damaged saves',()=>{
 const g=new Game()
 g.finishBlade()
 assert.ok(g.drawGear(1,'sword')&&g.drawPick(0))
 for(const h of [0,1])assert.ok(g.dropGear(h,{x:-3,y:.055,z:2,yaw:.5}))
 assert.ok(g.start(3))
 for(const depth of [1,2,0]){
  if(depth===2){for(const f of g.foes)f.hp=0;assert.ok(g.descend(g.choices()[0][2]))}
  if(depth===0){g.hp=0;g.returnHome()}
  assert.equal(g.p.gear.sword,'floor')
  assert.equal(g.p.pickLoc,'floor')
  assert.notEqual(g.p.gearDrop.pick.x,g.p.gearDrop.sword.x)
  for(const d of Object.values(g.p.gearDrop)){
   assert.equal(d.depth,depth)
   assert.ok(d.z>3&&d.y<.1)
  }
 }
 g.p.gearDrop={sword:null,pick:{x:1e12,z:0,y:0,yaw:0,depth:0}}
 const recovered=new Game(g.p)
 assert.ok(recovered.p.gearDrop.sword&&recovered.p.gearDrop.pick.x<1)
 assert.ok(recovered.drawGear(0,'sword')&&recovered.drawPick(1))
})
