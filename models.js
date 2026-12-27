import {Shape,V,group,glow,tint} from './draw.js'
const pi=Math.PI,steel=0x87959e,iron=0x394454,shadow=0x212338,brass=0xd79849,gold=0xffcd68,wood=0x774127,hide=0x593226,coal=0x241c20
export const edgeColors=[0xb3c0c8,0xe0ddce,0xb0dfff,0xff8f48,0x77eeff,0xa8a1ff,0xffca3d]
// Stage 5: the ladder's metals in Emberdelve's palette, black iron to
// heaven-forged — FORGEBOUND's TIER_MATSX order. tierMat(tier) dresses
// the hammer and tongs; the pick takes tierMat(tier,1), FORGEBOUND's
// own shift, so its rung 1 wears iron and rung 2 steel, the metals
// its existing pickaxes already wear. (A first-pass tint ladder only:
// the researched per-tier pickaxe colour scheme is the merge's final
// flourish, as Stage 4's notes already had it.)
export const tierMetal=[0x232830,0x394454,0x87959e,0x5f7080,0xd79849,0xb9c8cf,0x77c9d8,0x46587a,0x8a7fd6,0xff8f48,0xffe9a8]
export const tierMat=(tier,shift=0)=>tierMetal[Math.max(0,Math.min(10,tier-1+shift))]
export function blade(s,x,y,z,rank,hot=false,len=.87){
 const k=hot?0xff8225:edgeColors[rank],p=(a,b,c)=>V(x+a,y+b*len,z+c)
 const w=.045+rank*.003,deep=hot?0xff3407:tint(k,.57),light=hot?0xffe88c:0xfaffff
 for(let h of [-1,1]){
  for(let j of [-1,1]){
   let a=p(0,0,h*.016),b=p(w*j,0,0),u=p(w*.72*j,.82,0),v=p(0,.82,h*.012),t=p(0,1,0)
   s.quad(a,b,u,v,j===1?k:deep,true);s.face(u,v,t,j===1?k:deep,true)
   s.quad(p(w*j*.82,0,h*.004),b,u,p(w*.54*j,.82,h*.005),light,true)
  }
  if(!hot){
   s.quad(p(-.007,.03,h*.017),p(.007,.03,h*.017),p(.004,.68,h*.014),p(-.004,.68,h*.014),iron,true)
   if(rank)for(let n=0;n<rank+1;n++){
    let b=.09+n*.065
    s.quad(p(0,b,h*.02),p(.011,b+.018,h*.02),p(0,b+.04,h*.02),p(-.011,b+.018,h*.02),rank>2?k:gold,true)
   }
  }
 }
}
function glove(s){
 s.rock(0,-.01,.014,.069,.09,.06,hide,.4)
 s.cyl(0,-.075,.027,.066,.068,iron,9,.058)
 s.cyl(0,-.052,.027,.067,.014,brass)
 for(let i=0;i<4;i++){
  s.box(.006,.034-i*.026,-.018,.087-i*.005,.025,.065,i%2?0x603c29:0x754931,0,.012)
  s.box(.036,.035-i*.026,-.018,.032,.022,.059,iron,0,.006)
 }
 s.rod(V(-.043,.04,.02),V(.012,-.017,-.045),.022,.018,0x8d5736)
}
export function tool(parent,kind,rank=0,bare=false,metal=null,headScale=1){
 let o=group(parent),s=new Shape()
 // bare: the tool as a world object (Stage 2's physical items) — no glove;
 // the player's own hands are separate glove models that carry it.
 // Stage 5: metal/headScale dress a tool in its ladder rung — the
 // hammer, pick and tongs heads take the rung's metal, and the
 // hammer's head grows by FORGEBOUND's HAMMER_SCALE. Overall length
 // never changes, so grip offsets and tip points stay where the
 // swing tracking expects them.
 if(!bare)glove(s)
 if(kind==='sword'){
  s.cyl(0,0,0,.022,.33,hide)
  for(let i=0;i<12;i++)s.cyl(0,-.14+i*.024,0,.024,.005,i%3?coal:brass)
  s.cyl(0,-.16,0,.037,.04,brass,8,.027);s.rock(0,-.19,0,.039,.05,.039,gold)
  let k=rank>0?brass:steel
  for(let i of [-1,1]){
   s.rod(V(0,.115,0),V(.135*i,.135,0),.036,.019,k,6)
   s.rod(V(.12*i,.13,0),V(.171*i,.105,0),.021,.009,tint(k,1.25),6)
   s.rod(V(.021*i,.11,0),V(.046*i,.215,0),.024,.003,k,5)
  }
  blade(s,0,.14,0,rank,false,.82+rank*.021)
  s.rock(0,.14,0,.057,.074,.045,k)
  s.rock(0,.14,.036,.026,.039,.017,rank?edgeColors[rank]:0x832820,.15,true)
 }else if(kind==='hammer'||kind==='pick'){
  const h=kind==='hammer'?.4:.58
  s.cyl(0,(h-.2)/2,0,.022,h+.25,wood,8,.028)
  for(let i of [-.17,.083,h-.11,h-.072,h+.06])s.cyl(0,i,0,.032,.018,brass,8)
  s.cyl(0,-.19,0,.028,.045,iron)
  if(kind==='hammer'){
   const hs=headScale,m=metal??iron
   s.box(0,h,0,.132*hs,.142*hs,.225*hs,m,0,.018)
   for(let i of [-1,1]){
    s.box(0,h,i*.088*hs,.136*hs,.146*hs,.025*hs,brass)
    s.box(0,h,i*.139*hs,.115*hs,.114*hs,.058*hs,metal??steel,0,.012)
   }
   s.rock(0,h,.17,.03,.03,.015,brass)
  }else{
   s.box(0,h,0,.095,.098,.119,metal??iron,0,.01)
   for(let i of [-1,1]){
    s.rod(V(0,h,i*.045),V(0,h-.018,i*.19),.054,.034,metal??steel,6)
    s.rod(V(0,h-.018,i*.19),V(0,h-.095,i*.346),.035,i>0?.014:.002,0xcddee2,6)
    s.box(0,h,i*.063,.092,.082,.028,brass,0,.01)
   }
  }
 }else if(kind==='shield'){
  for(let i=0;i<4;i++)s.rod(V(0,.04,-.055-i*.017),V(0,.04,-.073-i*.017),[.248,.223,.175,.064][i],[.25,.224,.176,.04][i],[brass,wood,iron,gold][i],14)
  for(let i=0;i<12;i++)s.rock(.209*Math.sin(i*pi/6),.04+.209*Math.cos(i*pi/6),-.066,.011,.011,.014,gold)
  s.rock(0,.035,-.055,.07,.07,.037,brass)
 }else if(kind==='tongs'){
  for(let j of [-1,1]){
   s.rod(V(.022*j,-.11,0),V(-.025*j,.33,0),.012,.014,metal??steel,6)
   s.rod(V(-.025*j,.33,0),V(-.065*j,.408,0),.016,.018,iron,6)
   s.rod(V(-.065*j,.408,0),V(-.042*j,.47,0),.018,.012,metal??steel,6)
  }
  s.rock(0,.249,.012,.022,.023,.012,brass)
  if(rank===1)for(let i=0;i<6;i++)s.rock(.05*Math.sin(i),.47+i*.023,.047*Math.cos(i),.093,.064,.084,i%2?0xda884a:0x824a32,i)
  if(rank===4)s.box(0,.611,0,.1,.33,.083,0xffae36,0,.012,true)
  if(rank>=7)blade(s,0,.45,0,1,rank===7,.82)
  if(rank===7||rank===4)glow(o,0,.63,0,.77,0xff6e15,.38)
 }
 s.mesh(o);return o
}
export function lump(parent,kind,n=1){
 // Stage 8: a mined piece as a physical thing — the lump a broken
 // seam drops, the hand carries, and the worn pack stores. Iron is
 // the seam's orange-brown rock, azurite its blue crystal, coal the
 // coal bin's near-black lumps; all baked vertex colours, like
 // everything else in Emberdelve. A bigger yield is a bigger lump.
 const o=group(parent),s=new Shape()
 const k=.8+Math.min(n,6)*.07
 if(kind==='azurite'){
  s.rock(0,.07,0,.16,.13,.15,0x33394b,.4)
  s.gem(V(0,.1,0),V(.03,.3,0),.075,0x27dffb,true)
  s.gem(V(-.07,.09,.03),V(-.11,.2,.05),.045,0x478fe3,true)
  s.gem(V(.07,.08,-.03),V(.12,.17,-.05),.04,0x27dffb,true)
 }else if(kind==='coal'){
  for(let i=0;i<4;i++)s.rock((i%2?.07:-.07),.06,(i<2?.06:-.06),.13,.11,.12,i%3?0x23242c:0x3a3f4a,i*1.3)
 }else{
  for(let i=0;i<4;i++)s.rock((i%2?.07:-.07),.06,(i<2?.06:-.06),.14,.12,.13,i%3?0xb1632e:0xf79947,i*1.7)
 }
 s.mesh(o);o.scale.setScalar(k);return o
}
export function goblin(parent,f){
 const root=group(parent,f.x,0,f.z),body=group(root,0,.61,0),head=group(body,0,.42,.08)
 const sh=new Shape()
 sh.cyl(0,.029,0,.383,.004,0x161c23,12)
 sh.mesh(root)
 const size=(f.boss?1.58:f.brute?1.18:1)*.9 // Stage 8: every cave enemy stands 10% smaller — size only (hp, damage, speed untouched). The scale rides on the root, and `size` is what the swing sweep, the target ray and the label heights all measure, so hits register on exactly what the player sees. Grimjaw shrinks with the rest — no reason found for the boss to differ.
 root.scale.setScalar(size)
 const skin=f.boss?0x958457:f.brute?0x7e9d48:0x92b550,dark=tint(skin,.64),high=tint(skin,1.2),trim=f.boss?gold:brass
 const cap=f.boss?0x732124:f.brute?iron:0x552f28
 let s=new Shape()
 s.cyl(0,.08,0,.171,.37,hide,8,.22)
 s.rock(0,.19,.015,.293,.23,.18,skin)
 s.cyl(0,.09,0,.204,.18,cap,9,.246)
 s.cyl(0,-.052,0,.218,.082,coal);s.box(0,-.049,.202,.104,.079,.03,trim)
 s.box(0,-.049,.224,.065,.045,.012,hide)
 s.rod(V(-.212,.27,.111),V(.143,-.032,.167),.045,.038,0x974e2a,6)
 for(let j of [-1,1]){
  s.rock(j*.248,.244,0,.15,.124,.178,iron)
  s.cyl(j*.248,.221,0,.155,.031,trim,8)
  for(let k=0;k<3;k++)s.rod(V(j*(.18+k*.067),.31,0),V(j*(.185+k*.105),.45-.027*k,-.044),.045,.001,steel,5)
  s.rod(V(j*.19,.31,.107),V(0,.14,.217),.022,.017,trim,6)
  s.rock(j*.13,-.115,.069,.1,.122,.083,hide)
 }
 s.mesh(body)
 s=new Shape()
 s.rock(0,.112,.032,.29,.25,.247,skin,.15)
 s.rock(0,.002,.158,.203,.146,.181,dark)
 s.rock(0,-.045,.203,.168,.087,.142,skin,.32)
 s.rock(0,.008,.275,.153,.037,.079,0x2c1719)
 s.rock(0,.082,.284,.079,.094,.102,high)
 s.rock(0,.068,.344,.072,.052,.066,0x9da54c)
 for(let j of [-1,1]){
  let a=V(.183*j,.17,0),b=V(.503*j,.33,-.044),c=V(.275*j,.036,.01)
  s.face(a,b,c,skin,true);s.face(V(.235*j,.157,.006),V(.444*j,.276,-.022),V(.286*j,.091,.018),0x985b3b,true)
  s.rod(a,b,.045,.004,skin,5);s.rod(c,b,.032,.002,dark,5)
  s.rock(j*.108,.14,.233,.092,.071,.05,0x292421)
  s.rock(j*.109,.14,.273,.062,.034,.024,0xffc134,0,true)
  s.rock(j*.1,.14,.291,.012,.029,.011,0x611b09)
  s.rod(V(j*.028,.156,.282),V(j*.221,.227,.147),.037,.053,dark,6)
  s.rod(V(j*.123,-.039,.312),V(j*.143,.067,.356),.03,.002,0xffebc4,6)
  s.rod(V(j*.052,.033,.344),V(j*.052,.002,.357),.013,.003,0xffe5b4,5)
  s.rock(j*.032,.058,.396,.013,.009,.01,coal)
  if(j>0||f.boss)for(let i=0;i<8;i++)s.rock(j*.32+.032*Math.cos(i*pi/4),.062+.044*Math.sin(i*pi/4),.033,.013,.02,.012,trim)
  glow(head,j*.112,.14,.299,.17,0xff5a03,.68)
 }
 if(f.boss||f.brute){
  s.cyl(0,.28,0,.293,.154,iron,10,.139)
  s.cyl(0,.22,0,.3,.037,trim,10)
  for(let j of [-1,1])s.rod(V(j*.199,.26,0),V(j*.34,.477,-.08),.066,.004,trim,6)
  s.rock(0,.28,.247,.049,.087,.042,0xff4b08,0,true)
 }else{
  for(let i=-2;i<=2;i++)s.rod(V(0,.31,.08*i),V(0,.54-.038*Math.abs(i),.086*i-.105),.077,.01,0x923825,5)
 }
 s.mesh(head)
 let legs=[],arms=[]
 for(let j of [-1,1]){
  let leg=group(root,.119*j,.52,0);legs.push(leg);s=new Shape()
  s.rod(V(0,0,0),V(.048*j,-.215,.038),.096,.079,hide)
  s.rod(V(.048*j,-.19,.035),V(.077*j,-.435,-.014),.076,.054,dark)
  s.cyl(.065*j,-.35,0,.08,.166,coal)
  s.cyl(.065*j,-.297,0,.087,.033,trim)
  s.rock(.068*j,-.45,.065,.112,.086,.174,hide)
  s.mesh(leg)
  let arm=group(body,.244*j,.22,.012);arms.push(arm);s=new Shape()
  s.rod(V(),V(.109*j,-.21,.04),.089,.074,skin)
  s.rod(V(.109*j,-.21,.04),V(.062*j,-.277,.265),.084,.068,dark)
  s.rod(V(.09*j,-.23,.099),V(.061*j,-.26,.198),.098,.084,iron)
  s.rod(V(.081*j,-.25,.181),V(.077*j,-.26,.212),.09,.09,trim)
  s.rock(.065*j,-.27,.26,.087,.093,.082,skin)
  if(j===-1){
   let x=-.071
   s.rod(V(x,-.425,.26),V(x,-.058,.26),.026,.025,hide)
   s.box(x,-.137,.26,.186,.035,.062,trim)
   if(f.boss){
    s.rod(V(x,-.08,.26),V(x,.505,.26),.1,.046,steel,5)
    s.gem(V(x,.42,.26),V(x,.7,.26),.062,0xff5613,true)
   }else{
    s.rod(V(x,-.117,.26),V(x,.226,.26),.052,.078,0xb2c4ce,4)
    s.rod(V(x,.226,.26),V(x-.036,.366,.26),.078,.001,0xe3ecea,4)
   }
  }
  s.mesh(arm)
 }
 return {root,body,head,arms,legs,size}
}
export function animateGoblin(f,t){
 let {root,body,head,arms,legs}=f.model,step=f.age*8
 root.position.set(f.x,.033,f.z)
 if(f.hp<=0){root.visible=false;return}
 body.position.y=.61+Math.sin(t*3+f.z)*.013+Math.abs(Math.sin(step))*.034
 body.rotation.x=.09+(f.flash>0?-.25:0)+(f.swing>0?.27:0)
 body.rotation.z=f.stun>0?.25:.02*Math.sin(t*2)
 head.rotation.y=Math.sin(t*1.8)*.06
 legs[0].rotation.x=.42*Math.sin(step);legs[1].rotation.x=-legs[0].rotation.x
 arms[1].rotation.x=-.15+.16*Math.sin(step)
 arms[0].rotation.x=f.wind>0?-1.98:f.swing>0?.36:-.12+.14*Math.cos(t*4)
 arms[0].rotation.z=f.wind>0?-.78:-.12
 root.traverse(m=>{if(m.isMesh)m.material.color.setRGB(f.flash>0?2.4:1,f.flash>0?.26:1,f.flash>0?.12:1)})
}
