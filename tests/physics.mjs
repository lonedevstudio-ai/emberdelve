import test from 'node:test'
import assert from 'node:assert/strict'
import {Game,level,CAVE_ENTRY_Z} from '../game.js'
import {canStand,releaseBody,advanceFall,supportHeight} from '../physics.js'

test('Moving drops hit ledges and stay within reach across frame rates',()=>{
 for(const fps of [15,60,72,90,120]){
  function settle(pos,velocity,cave=false){
   const b=releaseBody(pos,velocity,.08,cave)
   for(let t=0;t<2*fps&&!b.done;t++){
    advanceFall(b,1/fps)
    assert.ok(b.y>=b.rest)
    if(cave)assert.ok(Math.hypot(b.x,b.z)<=4.850001)
    else{
     assert.ok(Math.abs(b.x)<=4.76&&Math.abs(b.z)<=4.5)
     assert.equal(b.rest,supportHeight(b.x,b.z)+.08)
    }
   }
   assert.ok(b.done)
   return b
  }
  const across={x:-1.8,y:0,z:0}
  const above=settle({x:.45,y:1.6,z:-1.38},across)
  const below=settle({x:.45,y:.66,z:-1.38},across)
  assert.equal(above.y,1.027+.08)
  assert.ok(above.x<0)
  assert.equal(below.y,.08)
  assert.ok(below.x>.13)
  const steady=settle({x:0,y:1.4,z:1},{x:.09,y:0,z:0})
  assert.equal(steady.x,0)
  const toss=settle({x:0,y:1.6,z:1.2},{x:1.8,y:0,z:0})
  assert.ok(toss.x>1.1&&toss.x<1.16)
  settle({x:4.6,y:1,z:-4.7},{x:28,y:2,z:-9})
  settle({x:4,y:1.6,z:2.5},{x:3,y:0,z:1},true)
 }
})

test('A room-scale lean into a station allows a step out, without walking through it',()=>{
 const bin=[{type:'coal',x:-3.65,z:1.3}]
 const start={x:-3.2,z:1.3}
 assert.ok(!canStand(-3.18,1.3,bin,false))
 assert.ok(canStand(-3.18,1.3,bin,false,start))
 assert.ok(!canStand(-3.22,1.3,bin,false,start))
 assert.ok(!canStand(-3.0,1.3,bin,false,{x:-2.95,z:1.3}))
 assert.ok(canStand(4.99,0,[],true,{x:5,z:0}))
 assert.ok(!canStand(5.02,0,[],true,{x:5,z:0}))
})

test('Cave spawns stay separated and clear of the player at every depth',()=>{
 for(let floor=1;floor<=5;floor++)for(let seed=0;seed<256;seed++){
  const {foes,seams}=level(seed,floor)
  assert.equal(foes.length,[1,2,2,3,2][floor-1])
  assert.equal(seams.length,floor%2?3:4)
  const all=[...foes,...seams]
  assert.ok(canStand(0,CAVE_ENTRY_Z,all,true))
  for(let i=0;i<all.length;i++){
   const a=all[i]
   assert.ok(Math.hypot(a.x,a.z)<=4.4)
   assert.ok(Math.hypot(a.x,a.z-CAVE_ENTRY_Z)>=(a.type==='foe'?2.2:1.6))
   for(let j=0;j<i;j++){
    const b=all[j]
    const min=a.type!==b.type?1.35:a.type==='foe'?1.12:1.58
    assert.ok(Math.hypot(a.x-b.x,a.z-b.z)>=min)
   }
  }
  if(seed%32===0)assert.deepEqual(level(seed,floor),{foes,seams})
 }
})

test('Pack retrieval preserves the gear or pack in an occupied hand',()=>{
 for(const h of [0,1]){
  const g=new Game()
  assert.ok(g.takeIron(h)&&g.packStore(h,0))
  assert.ok(g.grabTool(h,'hammer')&&g.packStore(h,1))
  assert.ok(g.takePack(h)&&g.drawPick(1-h))
  for(const slot of [0,1]){
   assert.equal(g.packRetrieve(h,slot),false)
   assert.equal(g.packRetrieve(1-h,slot),false)
  }
  assert.equal(g.p.packBy,h)
  assert.equal(g.gearHand(1-h),'pick')
  assert.ok(g.stowPick(1-h,1)&&g.packRetrieve(1-h,0))
  assert.equal(g.carrier(),1-h)
  assert.equal(g.p.pack[1].k,'hammer')
 }
})
