// Run with Node 22.18+ using node --test tests/regression.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import {Game} from '../game.js'
import {falling,advanceFall,supportHeight} from '../physics.js'
import {readSlot,writeSlot} from '../slots.js'

for(const h of [0,1]){
 test('Billet and coal in different hands, fuel hand '+h,()=>{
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
