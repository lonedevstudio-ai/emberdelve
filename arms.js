import * as T from './three.module.min.js'
// Stage 8: the player's arms — Stillwatch Part 1 (body.js) ported
// arms-only, at the user's word. The two sleeve arms (upper + lower
// IK bones) and the articulated gloves (fingers, tips and thumb
// driven by the held state) are the part's own, near-verbatim. The
// torso mesh and the legs are NOT ported: there is no visible body.
// What the part's pose() maths needs is a body FRAME, so the frame
// survives as an invisible head-following anchor — same offsets the
// part uses (shoulders at (±0.19, −0.231, 0), frame 0.105 forward
// of the head, yaw from the part's deadzone follow) — and it is also
// what Emberdelve's hips, shoulders and backpack hang off, the way
// FORGEBOUND's hang off its body. Parts 2–4 (calibration, movement,
// tracking) are not ported: Emberdelve keeps its own controls.
// Two adaptations, both Emberdelve's idiom rather than Stillwatch's:
// the part lit its MeshStandardMaterial with scene lights, and
// Emberdelve has none — every colour here is baked into the vertex
// colours with draw.js's own directional shade, on a
// MeshBasicMaterial like every other Emberdelve mesh; and the
// part's right-hand default clench (a gun hand's rest pose) is
// dropped — each glove clenches exactly when Emberdelve says that
// hand is holding something, no more.
export function makeArms(scene){
 const V=T.Vector3,up=new V(0,1,0),cloth=0x465042,dark=0x212b2b,web=0x333e36,
  trim=0x66705b,black=0x151d1e,rubber=0x293131,amber=0xf99038,
  hide=0x593226,iron=0x394454,brass=0xd79849
 const fabric=new T.MeshBasicMaterial({vertexColors:true})
 function part(parent,build){
  const pos=[],rgb=[]
  function face(a,b,c,tint){
   for(const p of [a,b,c]){pos.push(p.x,p.y,p.z);rgb.push(tint.r,tint.g,tint.b)}
  }
  function shape(color,x,y,z,rows,n=8,rx=0,ry=0,rz=0,rect=false){
   const rot=new T.Euler(rx,ry,rz),o=new V(x,y,z),tint=new T.Color(color).convertSRGBToLinear()
   let last
   rows.forEach(([h,w,d,cx=0,cz=0],k)=>{
    const ring=[]
    for(let i=0;i<n;i++){
     const a=(i+.5)*Math.PI*2/n,s=rect?Math.SQRT2:1
     ring.push(new V(cx+w*.5*Math.cos(a)*s,h,cz+d*.5*Math.sin(a)*s).applyEuler(rot).add(o))
    }
    for(let i=0;i<n;i++){
     const j=(i+1)%n
     if(last){face(last[i],ring[i],ring[j],tint);face(last[i],ring[j],last[j],tint)}
     if(i>0&&i<n-1){
      if(!k)face(ring[0],ring[i],ring[j],tint)
      if(k===rows.length-1)face(ring[0],ring[j],ring[i],tint)
     }
    }
    last=ring
   })
  }
  function box(c,x,y,z,w,h,d,rx=0,ry=0,rz=0){shape(c,x,y,z,[[-h/2,w,d],[h/2,w,d]],4,rx,ry,rz,true)}
  build(shape,box)
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.computeVertexNormals()
  // Bake draw.js's directional shade into the vertex colours: the
  // same key/rim light the Shape class bakes, so the arms sit in
  // the same light as the rooms they move through.
  const nor=g.attributes.normal,rgbA=new Float32Array(rgb)
  for(let i=0;i<rgbA.length;i+=3){
   const x=nor.getX(i/3),y=nor.getY(i/3),z=nor.getZ(i/3)
   const key=Math.max(0,-.51*x+.74*y+.44*z),rim=Math.max(0,.58*x+.52*y-.68*z)
   const shade=.62+.37*key+.18*rim+.18*y
   rgbA[i]*=shade;rgbA[i+1]*=shade+.04*rim;rgbA[i+2]*=shade+.2*rim
  }
  g.setAttribute('color',new T.BufferAttribute(rgbA,3))
  g.computeBoundingSphere()
  const m=new T.Mesh(g,fabric);parent.add(m);return m
 }
 // The invisible anchor frame: no torso, no legs — just the frame
 // the arms hang off, plus its slot dressing (hip holsters,
 // shoulder pads, the pack's back mount), all vertex-coloured like
 // everything else in the game.
 const frame=new T.Group();frame.name='Carry frame';scene.add(frame)
 part(frame,(shape,box)=>{
  for(const s of [-1,1]){
   // A holster pouch on each hip, a strap pad on each shoulder.
   box(hide,s*.2,-.68,.01,.1,.17,.13,0,0,s*.1)
   box(iron,s*.2,-.6,.075,.11,.03,.02)
   box(web,s*.19,-.21,0,.13,.05,.15)
   box(brass,s*.19,-.19,.06,.03,.02,.03)
  }
  // The backpack's back mount: a leather panel the pack hangs on.
  box(hide,0,-.44,.185,.3,.4,.03)
  box(iron,0,-.3,.2,.2,.03,.02)
 })
 const ANCHORS={hip0:[-.2,-.66,.01],hip1:[.2,-.66,.01],shoulder0:[-.19,-.231,0],shoulder1:[.19,-.231,0],back:[0,-.44,.19]}
 function arm(s){
  const upper=part(scene,(shape,box)=>{
   shape(cloth,0,0,0,[[-.041,.099,.106],[.049,.12,.128],[.093,.117,.134],[.18,.146,.128],[.27,.139,.133],[.33,.091,.09]],9)
   shape(web,0,0,0,[[.068,.133,.141],[.086,.135,.139]],9)
   box(dark,s*.065,.221,0,.019,.09,.091)
   box(trim,s*.076,.221,0,.005,.077,.079)
   for(let i=-1;i<=1;i++)box(i===1?amber:web,s*.08,.22,.019*i,.006,.046,.011,0,0,.27*s)
  })
  upper.name=s<0?'Left upper arm':'Right upper arm'
  const lower=part(scene,(shape,box)=>{
   shape(cloth,0,0,0,[[0,.067,.064],[.053,.077,.078],[.063,.103,.095],[.08,.096,.086],[.14,.113,.105],[.17,.113,.113],[.183,.1,.103],[.223,.119,.122],[.274,.102,.11],[.298,.097,.092]],9)
   shape(dark,0,0,0,[[-.015,.077,.073],[.044,.084,.081]],9)
   shape(web,0,0,0,[[.019,.087,.086],[.036,.089,.087]],9)
   shape(black,0,0,0,[[.247,.125,.12],[.264,.124,.118]],9)
   if(s===-1){
    box(black,.004,.025,-.04,.047,.045,.017)
    box(amber,.004,.025,-.05,.032,.004,.004)
   }
  })
  lower.name=s<0?'Left forearm':'Right forearm'
  const glove=new T.Group();scene.add(glove)
  glove.name=s<0?'Left glove':'Right glove'
  part(glove,(shape,box)=>{
   shape(dark,s*.028,-.008,.024,[[-.044,.04,.05],[-.028,.054,.084],[.026,.051,.078],[.045,.045,.049]],8,.16)
   box(black,s*.05,0,.013,.015,.072,.046,0,-s*.18)
   for(let i=0;i<4;i++)box(rubber,s*.058,.025-i*.017,.004,.011,.014,.022,0,-s*.2)
   for(const z of [.02,.036])for(const d of [-1,1])
    box(amber,s*.061,d*.011,z,.006,.028,.006,d*.54)
   for(let i=0;i<3;i++)box(0x61635d,s*.003,-.004,.009+i*.012,.006,.047,.006)
  })
  const fingers=part(glove,(shape,box)=>{
   for(let i=0;i<4;i++){
    const y=.023-i*.018
    box(dark,0,y,-.014,.022,.017,.039)
    box(web,s*.01,y,-.015,.005,.012,.015)
   }
  })
  fingers.name=s<0?'Left fingers':'Right fingers'
  fingers.position.set(s*.031,0,-.009)
  const tips=part(fingers,(shape,box)=>{
   for(let i=0;i<4;i++){
    const y=.023-i*.018,len=[.023,.026,.022,.015][i]
    box(black,0,y,-len*.5,.019,.016,len+.006)
    box(rubber,-s*.006,y,-len-.007,.017,.016,.023,0,s*.68)
    box(web,s*.009,y,-len*.45,.005,.011,.011)
   }
  })
  tips.name=s<0?'Left fingertips':'Right fingertips'
  tips.position.z=-.032
  const thumb=part(glove,(shape,box)=>{
   box(dark,-s*.019,0,-.01,.052,.026,.029,0,-s*.43)
   box(black,-s*.039,0,-.032,.025,.024,.036,0,s*.22)
  })
  thumb.name=s<0?'Left thumb':'Right thumb'
  thumb.position.set(s*.014,.026,.034)
  const shoulder=new V(),wrist=new V(),axis=new V(),pole=new V(),elbow=new V(),line=new V()
  let close=1
  function bone(mesh,a,b,len){
   line.subVectors(b,a);mesh.position.copy(a)
   mesh.scale.y=line.length()/len
   mesh.quaternion.setFromUnitVectors(up,line.normalize())
  }
  return function pose(grip,held,dt){
   if(grip){
    glove.position.copy(grip.position)
    glove.quaternion.copy(grip.quaternion)
   }else{
    glove.position.set(s*.208,-.474,-.326).applyQuaternion(frame.quaternion).add(frame.position)
    glove.quaternion.copy(frame.quaternion)
   }
   const clenched=!!held
   close+=((clenched?1:0)-close)*(1-Math.exp(-26*dt))
   fingers.rotation.y=s*(.04+.26*close)
   tips.rotation.y=s*(.09+1.49*close)
   thumb.rotation.x=(1-close)*.67
   thumb.rotation.y=s*(1-close)*.36
   shoulder.set(s*.19,-.231,0).applyQuaternion(frame.quaternion).add(frame.position)
   wrist.set(s*.019,-.017,.064).applyQuaternion(glove.quaternion).add(glove.position)
   axis.subVectors(wrist,shoulder)
   const dist=Math.max(.01,axis.length());axis.normalize()
   pole.set(s*.68,-1,.42).applyQuaternion(frame.quaternion)
   pole.addScaledVector(axis,-pole.dot(axis)).normalize()
   const along=Math.min(dist*.72,.5*(dist+(.302**2-.27**2)/dist))
   elbow.copy(shoulder).addScaledVector(axis,along).addScaledVector(pole,Math.sqrt(Math.max(.001,.302**2-along**2)))
   bone(upper,elbow,shoulder,.302);bone(lower,wrist,elbow,.27)
  }
 }
 const left=arm(-1),right=arm(1),forward=new V(),local=new V()
 let yaw
 return {
  group:frame,
  turn(angle){if(yaw!==undefined)yaw+=angle},
  update(head,leftGrip,rightGrip,leftHeld,rightHeld,dt){
   dt=Math.min(.1,Math.max(0,dt??.016))
   forward.set(0,0,-1).applyQuaternion(head.quaternion)
   if(Math.hypot(forward.x,forward.z)>.24){
    const goal=Math.atan2(-forward.x,-forward.z)
    if(yaw===undefined)yaw=goal
    const delta=goal-yaw
    yaw+=Math.atan2(Math.sin(delta),Math.cos(delta))*(1-Math.exp(-4*dt))
   }
   frame.rotation.y=yaw??0
   frame.position.set(0,0,.105).applyQuaternion(frame.quaternion).add(head.position)
   left(leftGrip,leftHeld,dt);right(rightGrip,rightHeld,dt)
  },
  // A named anchor on the frame, in world space: the hips the
  // weapons ride, the shoulders the pick and pack work from, and
  // the back the pack hangs on. Writes into the caller's objects —
  // nothing allocated per frame.
  anchor(name,pos,quat){
   const a=ANCHORS[name];if(!a)return false
   pos.copy(local.set(a[0],a[1],a[2]).applyQuaternion(frame.quaternion).add(frame.position))
   if(quat)quat.copy(frame.quaternion)
   return true
  },
  get yaw(){return yaw??0}
 }
}
// Stage 8: the physical block test, shared by main.js's combat and
// the checks. A guard's blow is blocked when the DRAWN shield is
// actually in its path: within arm's reach of the eye and across
// the line from the eye to the foe. A stowed shield is nowhere
// near that line — main.js passes null for it, and null never
// blocks. Pure 2D geometry on purpose: the shield's height is the
// hand's, and the hand is what the player raises into the blow.
export function blockTest(shield,eye,foe){
 if(!shield)return false
 const dx=foe.x-eye.x,dz=foe.z-eye.z,dl=Math.hypot(dx,dz)||1
 const sx=shield.x-eye.x,sz=shield.z-eye.z,sl=Math.hypot(sx,sz)
 if(sl>.95||sl<.08)return false
 return (sx*dx+sz*dz)/(sl*dl)>.55
}
