import {Shape,V,group,glow,tint} from './draw.js'
import {SHELF_SIZE} from './game.js'
import {goblin} from './models.js'
const pi=Math.PI,wood=0x995632,bark=0x573023,iron=0x394557,steel=0xa2afbc,brass=0xd59948,gold=0xffd16a
const rock=0x57616e,slate=0x384656,sand=0x97816d
const woods=[0x73432a,0x875038,0x904e2c,0x77412f]
export function floor(s,r,forge){
 let k=forge?.76:.94
 s.box(0,-.142,0,20,.2,20,0x2b2a34)
 for(let i=-8;i<=8;i++)for(let j=-8;j<=8;j++){
  let x=(i+.5*(j&1))*k,z=j*k
  if(!forge&&x*x+z*z>49)continue
  let col=tint(forge?0x9d8979:0x807c7f,.76+.34*r())
  if(forge)s.box(x,-.041+r()*.009,z,k-.012,.08,k-.016,col,0,.02)
  else{
   const a=k*.51,pt=(dx,dz)=>V(x+dx,(r()-.65)*.029,z+dz),o=pt(0,0)
   const ring=[pt(-a,-a),pt(-a,a),pt(a,a),pt(a,-a)]
   for(let q=0;q<4;q++)s.face(ring[q],ring[(q+1)%4],o,tint(col,.95+r()*.1))
  }
 }
 for(let i=0;i<(forge?38:210);i++){
  let x=r()*12-6,z=r()*12-6,k=.025+r()**3*.14
  if(forge&&Math.abs(x)<3.5)continue
  if(i%3===0)s.rock(x,0,z,k,.35*k,k*.71,tint(rock,.8+r()*.6),r()*6)
  else s.box(x,.01,z,k*1.61,.022,k*.63,r()>.35?slate:sand,r()*pi)
 }
}
function barrel(s,x,z){
 s.cyl(x,.43,z,.33,.86,bark,10,.36)
 for(let i=0;i<10;i++){
  let a=i*pi/5
  s.box(x+.32*Math.sin(a),.44,z+.32*Math.cos(a),.186,.85,.04,woods[i%4],a)
 }
 for(let h of [.09,.3,.68,.84])s.cyl(x,h,z,.373,.054,iron,10)
}
function crate(s,x,y,z,u=.8){
 s.box(x,y+.5*u,z,u,u,u,bark)
 for(let i=-2;i<=2;i++)s.box(x+i*u*.19,y+.5*u,z+.505*u,.18*u,u,.03,woods[(i+2)%4])
 for(let j of [-1,1]){
  s.box(x+j*.452*u,y+.5*u,z,u*.1,u,u*1.1,wood)
  s.box(x,y+(.5+j*.44)*u,z,u*1.04,u*.11,u*1.1,wood)
 }
 s.rod(V(x-u*.401,y+.08*u,z+.57*u),V(x+u*.401,y+.92*u,z+.57*u),u*.078,u*.078,wood,4)
}
function arch(w,s,x,z,rad=1.36,lava=false){
 for(let j of [-1,1]){
  for(let i=0;i<6;i++)s.box(x+j*(rad+.265),.215+i*.432,z,.55,.41,.72,i%2?rock:0x696470,0,.04)
  for(let y of [.19,2.47])s.box(x+j*(rad+.27),y,z,.72,.31,.92,sand,0,.07)
  s.box(x+j*(rad+.27),2.5,z+.47,.65,.06,.07,brass)
 }
 for(let i=0;i<13;i++){
  let a=i*pi/13+.006,b=(i+1)*pi/13-.006,c=i===6?brass:i%2?sand:rock
  let p=(t,u,v)=>V(x+u*Math.cos(t),2.6+u*Math.sin(t),z+v)
  let e=rad+(i===6?.74:.52)
  s.quad(p(a,rad,.4),p(a,e,.4),p(b,e,.4),p(b,rad,.4),c)
  s.quad(p(a,rad,-.4),p(a,rad,.4),p(b,rad,.4),p(b,rad,-.4),c)
  s.quad(p(a,e,.4),p(a,e,-.4),p(b,e,-.4),p(b,e,.4),c)
 }
 s.box(x,1.95,z-.56,2*rad+.11,4.05,.15,lava?0x20191d:0x112831)
 for(let i=-4;i<=4;i++){
  s.cyl(x+i*rad*.22,3.24,z,.04,1.86,iron,5)
  s.cyl(x+i*rad*.22,2.22,z,.005,.23,steel,5,.073)
 }
 s.box(x,2.74,z,.17+rad*2,.13,.15,iron)
 for(let j of [-1,1])for(let h of [-1,1])s.rod(V(x,1.49+h*.45,z+.01),V(x+.33*j,1.49,z+.01),.034,.034,lava?0xff942a:0x67fcff,5,true)
 glow(w.root,x,1.53,z+.31,4,lava?0xff6022:0x00d5ff,.58)
 glow(w.root,x,.35,z+.43,2.8,lava?0xff9622:0x00cfee,.32)
}
function chain(s,x,z,low,h){
 for(let i=0;i<h;i++)s.box(x,low+i*.154,z,.089,.183,.034,i%2?iron:0x252638,i%2?.5:1.95,.007)
}
function fire(w,s,x,y,z,r=.24){
 s.cyl(x,y-.13,z,r*.51,.32,iron,9,r*1.1)
 s.cyl(x,y,z,r*1.13,.056,brass)
 s.cyl(x,y+.031,z,r,.033,0xff7412,8,r,true)
 const f=group(w.root,x,y,z),mesh=new Shape()
 for(let i=0;i<7;i++){
  let u=Math.sin(i*1.1),v=Math.cos(i*1.1)
  mesh.gem(V(u*r*.57,0,v*r*.57),V(u*r*.87,r*(1+w.rng()*2.5),v*r*.57),r*.43,i%2?0xff951e:0xff5713,true)
 }
 mesh.gem(V(0,0,0),V(0,r*2.51,0),r*.57,0xffec7e,true);mesh.mesh(f)
 const spark=glow(w.root,x,y+.32,z,r*9,0xff6c16,.88)
 w.fires.push({f,spark,x,y,z})
}
export function cavern(w,s,game){
 const r=w.rng,level=game.floor,lava=level>=4
 for(let i=0;i<42;i++){
  const a=i*pi/21,dx=Math.sin(a),dz=-Math.cos(a)
  if(Math.abs(dx)<.31&&dz<0)continue
  let dist=7.4+r()*.85
  const x=dx*dist,z=dz*dist
  let col=level===3||level===2?0x405b74:level===5?0x5a4147:0x4b515f
  s.rock(x,3.4,z,1.84+r()*.72,6+r()*2,2.4,tint(col,.75+r()*.5),a)
  s.rock(x*.84,r()*.7,z*.84,r()*1.46+.54,r()*3.2+.47,1.28,tint(rock,.67+r()*.45),r()*pi)
  for(let j=0;j<3;j++){
   const a0=r()*.77+.6,x1=x*a0*.68,z1=z*a0*.68
   s.rod(V(x1,7,z1),V(x1+r()*.48,6-r()*2.6,z1),.23+r()*.57,.01,slate,5)
  }
  if(i%4===0){
   for(let k=0;k<6;k++)s.gem(V(x*.695+r()*.4,0,z*.71),V(x*.73+(r()-.5)*1.47,.4+r()*1.54,z*.7),.18,lava?0xf45520:0x309abe)
   glow(w.root,x*.67,.64,z*.66,3,lava?0xff4706:0x1cbfff,.48)
  }
 }
 for(let i=0;i<24;i++)s.rock(r()*14-7,7.8,r()*14-7,3+r()*4,1.4+r(),3.7,slate,r()*pi)
 for(let i=-3;i<=3;i++)for(let h=0;h<7;h++)if(h>3||Math.abs(i)>1)s.box(i*1.12,h*.86+.4,-6.78,1.09,.837,.86,h%2?rock:slate,0,.054)
 arch(w,s,0,-5.99,1.39,lava)
 for(let i=0;i<21;i++){
  let z=-5.8+i*.572
  s.box(0,.015,z,1.65,.067,.165,i%2?wood:bark,(r()-.5)*.112)
  for(let j of [-1,1])s.box(j*.538,.061,z,.077,.078,.573,steel)
 }
 for(let j of [-1,1]){
  for(let i=0;i<3;i++){
   let z=-3.98+4.1*i,x=4.6*j
   s.box(x,2.54,z,.381,5.08,.39,wood,0,.036)
   for(let y of [.3,1,3.53,4.27])s.box(x,y,z,.428,.173,.435,iron)
   s.rod(V(x,3.27,z),V(j*2.68,5.2,z),.205,.205,wood,4)
   s.box(5.06*j,4.11,z,.282,.29,4.33,bark)
   if(j===1)s.box(0,5.1,z,10,.43,.473,bark)
   if(i!==1){
    s.cyl(x-j*.32,1.12,z,.086,2.15,bark)
    fire(w,s,x-j*.32,2.06,z)
   }
  }
  for(let i=0;i<5;i++)chain(s,j*(1.5+r()*2.86),-3.96+r()*8.13,3.1+r(),16)
  fire(w,s,j*1.78,1.74,-5.39)
  s.cyl(j*1.78,1.15,-5.39,.072,.78,iron)
 }
 let side=r()>.5?1:-1
 // Keep the decorative props out of the seeded spawn positions.
 const clear=(x,z)=>[...game.foes,...game.seams].every(o=>Math.hypot(o.x-x,o.z-z)>1.34)
 if(clear(side*3.1,-4.23)){
  crate(s,side*3.1,0,-4.23,.96);crate(s,side*3.29,.96,-4.27,.68)
 }
 if(clear(side*2.35,-4.11))barrel(s,side*2.35,-4.11)
 if(clear(-side*3.68,1.24))barrel(s,-side*3.68,1.24)
 for(let i=0;i<17;i++){
  const x=r()*9-4.5,z=r()*7-4.5
  if(Math.abs(x)<1.8||Math.abs(x)<3&&z>0)continue
  for(let j=0;j<3;j++){
   const h=.125+r()*.18
   s.cyl(x+.09*j,h*.5,z+j*.063,.023,h,0x83a6ae,5)
   s.cyl(x+.09*j,h,z+j*.063,h*.34,h*.26,lava?0xf5702c:0x4cd6cd,6,h*.135,true)
  }
 }
 for(let o of game.seams){
  let c=o.rare?0x27dffb:0xff9632
  let g=group(w.root,o.x,0,o.z);o.model=g
  const b=new Shape()
  b.rock(0,.5,0,.78,.77,.65,slate,.11)
  for(let i=0;i<10;i++){
   let x=Math.sin(i*2.21),z=Math.cos(i*2.21)
   b.rock(x*.45,.32+r()*.16,z*.42,.28,.26+r()*.26,.28,i%2?rock:0x33394b,i)
   let p=V(x*.37,.27,z*.37)
   b.gem(p,V(x*(.59+r()*.18),.72+r()*1.67*.41,z*.64),.12+r()*.09,i%2?tint(c,.87):c)
   b.gem(V(x*.52,.45,z*.5),V(x*.64,.64+r()*.39,z*.64),.057,i%2?tint(c,1.41):c,true)
  }
  b.gem(V(0,.73,0),V(.29,1.53,.122),.273,c)
  b.mesh(g);glow(g,0,1.2,.31,1.58,c,.38)
 }
 // Landmarks change with the depth.
 if(level===2){
  for(let j of [-1,1])for(let i=0;i<6;i++){
   let x=j*(1.58+r()*1.84),y=2.16+r()*1.52,z=-4.6+i*1.43
   chain(s,x,z,y+.47,Math.ceil((5-y)/.154))
   s.cyl(x,y+.385,z,.216,.154,brass,6,.072)
   s.cyl(x,y+.146,z,.154,.341,0xffaf3b,6,.154,true)
   s.cyl(x,y-.025,z,.193,.095,iron,6)
   for(let a=0;a<4;a++)s.cyl(x+.145*Math.cos(a*pi/2),y+.16,z+.145*Math.sin(a*pi/2),.015,.38,iron,4)
   glow(w.root,x,y+.16,z,1.75,0xff832a,.74)
   
  }
 }
 if(level===3){
  for(let j of [-1,1])for(let i=0;i<19;i++){
   let x=j*(4+r()*1.3),z=-5+r()*9,h=1.8+r()*3.5
   s.gem(V(x,.06,z),V(x-j*r()*1.26,h,z+r()),.22+r()*.373,i%2?0x478fe3:0x6f5ab4)
   if(i%4===0)glow(w.root,x*.82,h*.7,z,2.5,0x328cff,.46)
  }
 }
 if(level>=4){
  for(let j of [-1,1]){
   let x=4.03*j
   for(let i=0;i<25;i++){
    let x1=(3.4+.83*r())*j,z=-4.51+i*.36
    s.rod(V(x,.022,z),V(x1,.022,z+.38),.066,.053,0xff6814,5,true)
    s.rod(V(x,.046,z),V(x1,.047,z+.38),.018,.02,0xffde72,4,true)
    if(i%4===0)glow(w.root,x,.178,z,2.48,0xff490a,.56)
    x=x1
   }
   if(level===5){
    let x=2.72*j,z=-4.96
    s.rod(V(x-.88,4.35,z),V(x+.88,4.35,z),.057,.057,gold)
    s.box(x,3.24,z,1.25,2.17,.045,0x9c2223,0,0,true)
    s.face(V(x-.625,2.17,z),V(x,1.51,z),V(x+.625,2.17,z),0x9c2223,true)
    for(let a of [-1,1]){
     s.rod(V(x+.486*a,4.31,z+.034),V(x+.486*a,2.22,z+.034),.021,.021,brass,5,true)
     s.rod(V(x,2.94,z+.043),V(x+.364*a,3.63,z+.043),.074,.011,gold,5,true)
    }
    s.rod(V(x,2.88,z+.043),V(x,3.875,z+.043),.095,.001,brass,5,true)
   }
  }
 }
 for(let f of game.foes)f.model=goblin(w.root,f)
}
// World-space hilt centres shared by the shelf, grip zones and screen picks.
export const swordSlots=Array.from({length:SHELF_SIZE},(_,slot)=>({
 type:'shelf',name:'Sword shelf',slot,x:2.39+slot*.56,y:1.29,z:-4.91,hp:1,labelHeight:1.29
}))
export const smith=[
 ['chest','Ore bin',-3.65,.85,-.25],['coal','Coal bin',-3.65,.85,1.3],
 // Stage 8: the azurite bin, third of the west-wall bins, and the
 // shield stand on the west wall — both before the gate, which
 // main.js's focus logic requires to stay the last target.
 ['azurite','Azurite bin',-3.65,.85,2.85],['stand','Shield stand',-4.55,1.05,-1.2],['forge','Forge',-2.28,1.14,-2.67],
 ['bellows','Bellows',-1.15,1.2,-2.5],
 ['anvil','Anvil',-.28,1,-1.38],['water','Water trough',1.67,.82,-1.33],
 ['stone','Whetstone',3.35,1,-.27],['shop','Smith’s shop',3.84,1.3,2.28],
 // Stage 6: the order board on the back wall and the backpack's
 // stand in the south-west — both before the gate, which main.js's
 // focus logic requires to stay the last target.
 ['orders','Order board',-1.6,1.7,-5.34],['pack','Backpack',-2.9,1,3.4],
 ['gate','Mines',.4,1.85,-5.34]
]
export function smithy(w,s,game){
 let r=w.rng
 for(let j of [-1,1]){
  for(let i=-5;i<=5;i++){
   s.box(5.87*j,1.81,i,.33,4.52,.943,woods[(10+i)%4])
   if(j===1||Math.abs(i-.4)>1.5)s.box(i,1.81,j*6,.95,4.52,.33,woods[(10+i)%4])
   for(let k=0;k<3;k++){
    s.box(5.64*j,.25+k*.48,i,.39,.456,.971,rock,0,.031)
    if(j===1||Math.abs(i-.4)>1.5)s.box(i,.25+k*.48,j*5.78,.957,.456,.395,slate,0,.031)
   }
  }
  for(let i=-2;i<=2;i++){
   let z=i*2.74
   s.box(5.41*j,2.11,z,.36,4.42,.376,bark)
   s.rod(V(5.61*j,4,z),V(0,6.17,z),.295,.285,wood,4)
   s.rod(V(5.4*j,2.8,z),V(3.78*j,4.18,z),.231,.231,wood,4)
   s.box(5.4*j,1.61,z,.42,.151,.422,iron)
   if(j===1)s.box(0,4.18,z,11,.32,.35,bark)
  }
  s.quad(V(0,6,-6),V(j*6,4,-6),V(j*6,4,6),V(0,6,6),bark)
  s.box(j*5.31,3.28,0,.24,.24,12,wood)
  for(let i of [-1,1]){
   s.box(j*5.44,2.44,i*1.35,.096,1.7,1.35,0x77bdd0,0,0,true)
   for(let z=-2;z<=2;z++)s.box(j*5.34,2.44,i*1.35+z*.335,.132,1.7,.052,bark)
   s.box(j*5.34,2.44,i*1.35,.132,.06,1.37,bark)
   glow(w.root,j*5.18,2.54,i*1.35,4,0x7bdfff,.45)
  }
 }
 arch(w,s,.4,-5.54,1.05)
 for(let i=0;i<11;i++)s.box(-4.92+i*.99,4.74,-5.85,.981,1.79,.33,bark)
 const x=-2.28,z=-2.86
 for(let i=0;i<5;i++)for(let j=-1;j<=1;j++){
   if(i>=3&&j===0)continue
   s.box(x+j*.66,.18+i*.377,z,.644,.356,1.43,i%2?rock:sand,0,.04)
 }
 s.box(x,1.02,z,2.15,.152,1.89,iron,0,.07)
 s.box(x,1.112,z+.8,1.94,.069,.073,brass)
 s.box(x,1.205,z,1.02,.3,.88,0xff7814,0,0,true)
 s.box(x,1.51,z-.56,1.18,.97,.21,0x482122)
 for(let i=0;i<6;i++)s.box(x,1.979+i*.191,z,2.11-i*.235,.197,1.65-i*.142,i%2?slate:rock,0,.026)
 s.box(x,3.75,z,.93,2.59,1,rock)
 for(let y of [1.97,2.13,3.24,3.81])s.box(x,y,z,y<3?2.255:1.04,.094,y<3?1.71:1.12,brass,0,.05)
 for(let i=0;i<3;i++)fire(w,s,x-.3+i*.3,1.28,z+.012,.196)
 for(let i=0;i<27;i++)s.rock(x+r()*1.03-.525,1.164,z+r()*.58+.08,.146,.166,.152,i%3?0x6f251c:0xff7014,i,i%3===0)
 for(let j of [-1,1])chain(s,x+j*.82,z+.69,1.71,17)
 s.cyl(-.28,.308,-1.38,.402,.616,wood,11,.365)
 for(let y of [.13,.49])s.cyl(-.28,y,-1.38,.416,.071,iron,11)
 s.box(-.28,.663,-1.38,.65,.09,.373,steel,0,.044)
 s.cyl(-.28,.782,-1.38,.17,.236,iron,7,.201)
 s.box(-.28,.94,-1.38,.746,.148,.329,steel,0,.039)
 s.box(-.28,1.016,-1.38,.736,.021,.317,0xd5d3c9)
 s.rod(V(-.614,.954,-1.38),V(-1.015,1,-1.38),.123,.006,steel)
 s.rock(-.29,.927,-1.207,.056,.066,.016,brass)
 for(let [a,b,u,col] of [[-3.65,-.25,.94,bark],[-3.65,1.3,.94,bark],[-3.65,2.85,.94,bark],[1.67,-1.33,.815,wood]]){
  s.box(a,.343,b,1.1,.57,.696,col,0,.048)
  for(let i of [-1,1]){
   s.box(a,u*.5,b+.36*i,1.21,u,.075,wood)
   s.box(a+.569*i,u*.5,b,.093,u,.785,wood)
   for(let j of [-1,1])s.box(a+.415*i,u*.5,b+.406*j,.052,u,.031,iron)
  }
  for(let y of [.19,u-.12])s.box(a,y,b,1.24,.057,.826,iron,0,.027)
 }
 w.bin=group(w.root,-3.65,.85,-.25)
 const ore=new Shape()
 for(let i=0;i<22;i++)ore.rock(r()*.85-.41,.06+r()*.12,r()*.54-.27,.121,.133,.119,i%4?0xb1632e:0xf79947,r()*pi)
 ore.mesh(w.bin)
 // Stage 4: the coal bin, the ore bin's dark twin south of it — a pile
 // of near-black lumps that world.js shows, hides and scales with the
 // coal stock, exactly as the ore pile answers to the iron stock.
 w.coalBin=group(w.root,-3.65,.85,1.3)
 const coalLumps=new Shape()
 for(let i=0;i<20;i++)coalLumps.rock(r()*.85-.41,.06+r()*.12,r()*.54-.27,.121,.133,.119,i%5?0x23242c:0x3a3f4a,r()*pi)
 coalLumps.mesh(w.coalBin)
 // Stage 8: the azurite bin — the ore bin's blue twin, third down
 // the west wall. Its pile is azurite crystal in the cave seams'
 // own colours, and world.js's refreshPiece shows, hides and
 // scales it with the crystal stock exactly as the other piles
 // answer to theirs. Banked azurite fills it at the gate; starting
 // a blade draws the recipe's azurite from it (takeIron always
 // did — the stock was this field all along).
 w.azBin=group(w.root,-3.65,.85,2.85)
 const azLumps=new Shape()
 for(let i=0;i<16;i++)azLumps.rock(r()*.85-.41,.06+r()*.12,r()*.54-.27,.1,.14,.1,i%3?0x27dffb:0x478fe3,r()*pi,i%3===0)
 azLumps.mesh(w.azBin)
 // Stage 8: the shield stand — a post and crossbar on the west
 // wall, the shield's home when it is not carried. main.js poses
 // the shield itself on it; this is the furniture, baked like
 // everything else.
 s.cyl(-4.55,.62,-1.2,.07,1.24,bark,8,.09)
 s.box(-4.55,1.24,-1.2,.3,.07,.07,wood)
 s.box(-4.55,.07,-1.2,.44,.14,.44,bark,0,.03)
 s.cyl(-4.5,1.05,-1.2,.028,.3,iron,7)
 s.rock(-4.44,1.05,-1.2,.03,.04,.03,brass)
 s.box(1.67,.736,-1.33,1.044,.027,.656,0x308da4,0,0,true)
 for(let i=0;i<17;i++)s.box(1.67+r()*.82-.41,.754,-1.33+r()*.56-.28,.038+r()*.132,.003,.009,0x8ddcd9,0,0,true)
 glow(w.root,1.67,.81,-1.33,1.35,0x1dcfff,.32)
 for(let i of [-1,1]){
  s.box(3.35+.245*i,.515,-.27,.12,1.03,.25,bark)
  s.box(3.35+.245*i,.098,-.27,.184,.194,.782,wood)
 }
 w.wheel=group(w.root,3.35,.947,-.27)
 const stone=new Shape()
 for(let [k,l,c] of [[.395,.149,0xb3ac99],[.318,.161,0x88878c],[.146,.185,iron],[.057,.8,brass]])stone.rod(V(-l/2,0,0),V(l/2,0,0),k,k,c,18)
 stone.rod(V(.38,0,0),V(.38,.23,0),.04,.04,iron)
 stone.rod(V(.36,.23,0),V(.58,.23,0),.038,.038,wood);stone.mesh(w.wheel)
 const sx=3.84,sz=2.28
 s.box(sx,.49,sz,1.01,.981,2.38,bark,0,.052);s.box(sx,1,sz,1.24,.126,2.52,wood)
 for(let i of [-1,1])s.box(sx+.35,1.48,sz+i*1.125,.13,2.96,.131,brass)
 for(let i=0;i<11;i++){
  const z=sz-1.18+i*.236,c=i%2?0x992725:0xe1b479
  s.box(sx,2.665,z,1.62,.165,.237,c);s.box(sx-.744,2.516,z,.131,.241,.237,c)
 }
 for(let i=0;i<16;i++)s.cyl(sx+r()*.451-.25,1.108,sz+r()*1.65-.808,.058,.037+r()*.159,gold,8)
 for(let i of [-1,1])fire(w,s,sx-.29,1.445,sz+i*1.01,.132)
 for(let i=0;i<7;i++){
  let a=-4.78+i*1.457
  if(i%2)crate(s,a,0,4.69);else barrel(s,a,4.89)
 }
 barrel(s,-4.33,-3.88);crate(s,-4.48,0,-2.79)
 // Stage 6: the order board — a pinned board on the back wall west
 // of the gate arch, in the room's baked mesh like everything else.
 // Its label (the target tag) carries the live order, the way the
 // bins carry their counts. The backpack itself is a world item
 // (world.js builds it, main.js poses it); its stand is a low crate
 // in the south-west, under the pack target.
 s.box(-1.6,1.7,-5.8,1.56,1.02,.09,bark,0,.03)
 s.box(-1.6,1.7,-5.74,1.38,.84,.03,0xe1b479,0,0)
 for(let i=0;i<3;i++)s.box(-1.6,1.94-i*.24,-5.71,1.14,.028,.012,0x8a2f1b,0,0)
 s.box(-2.9,.26,3.4,.72,.52,.6,bark,0,.04)
 s.box(-2.9,.55,3.4,.8,.07,.68,wood,0,.02)
 // Stage 8: the pack's hang point — an iron hook on a post rising
 // from the stand crate. The pack hangs here when it is not worn;
 // the player lifts it off and hangs it back by hand.
 s.cyl(-2.9,1.05,3.52,.05,1.0,bark,8,.06)
 s.rod(V(-2.9,1.52,3.52),V(-2.9,1.44,3.28),.026,.02,iron,7)
 s.rock(-2.9,1.42,3.26,.032,.04,.032,brass)
 // A slotted oak shelf. The brass-tipped forks carry each crossguard.
 for(const {x,y,z} of swordSlots){
  s.box(x,.96,-5.57,.55,1.66,.14,bark)
  s.box(x,.96,-5.48,.49,1.52,.05,wood)
  s.box(x,y-.19,-5.31,.558,.12,.46,bark)
  for(const side of [-1,1]){
   const u=x+side*.114
   s.box(u,y-.185,z-.03,.094,.084,.44,wood)
   s.box(u,y-.172,z+.18,.099,.117,.043,brass)
   s.rod(V(u,.81,-5.51),V(u,1.07,z-.04),.033,.033,iron,6)
   s.rock(u,1.6,-5.44,.022,.022,.017,brass)
  }
 }
 for(const height of [.14,1.8]){
  s.box(3.51,height,-5.54,2.98,.11,.42,bark)
  s.box(3.51,height,-5.32,2.98,.03,.03,brass)
 }
 for(const x of [2.06,4.96])s.box(x,.91,-5.54,.1,1.86,.3,iron)
 for(let i of [-1,1]){
  chain(s,i*2.72,1.01,2.52,13);fire(w,s,i*2.72,2.568,1.01,.172)
 }
}
