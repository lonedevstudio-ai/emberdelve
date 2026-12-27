import * as T from './three.module.min.js'
export const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
export const clamp=(a,l,h)=>Math.max(l,Math.min(a,h))
const up=V(0,1,0),pi=Math.PI
export const group=(parent,x=0,y=0,z=0)=>{
  let o=new T.Group();parent?.add(o);o.position.set(x,y,z);return o
}
const cube=(r,g,b)=>(clamp(r,0,255)<<16)+(clamp(g,0,255)<<8)+clamp(b,0,255)
export const tint=(c,a)=>cube(Math.floor((c>>16)*a),Math.floor((c>>8&255)*a),Math.floor((c&255)*a))
const linear=Array.from({length:256},(_,x)=>new T.Color().setRGB(x/255,0,0).convertSRGBToLinear().r)
const ico=new T.IcosahedronGeometry(1,0).attributes.position
const normal=V(),temp=V()
// Mipmapped mineral grain uses a single sampler across the entire static room.
let grain
function mineral(){
 if(grain)return grain
 let seed=8712
 const next=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
 const data=new Uint8Array(256*256*4),fields=[4,8,16,32,64,128].map(n=>Array.from({length:n*n},next))
 for(let y=0;y<256;y++)for(let x=0;x<256;x++){
  let sum=0
  for(let [i,n] of [4,8,16,32,64,128].entries()){
   let u=x*n/256,v=y*n/256,a=u|0,b=v|0,p=u-a,q=v-b
   let row=k=>fields[i][k*n+a]*(1-p)+fields[i][k*n+(a+1)%n]*p
   sum+=((1-q)*row(b)+q*row((b+1)%n)-.5)*(1-i*.08)
  }
  const c=clamp(216+sum*41+next()*20,131,255),j=(256*y+x)*4
  data[j]=data[j+1]=data[j+2]=c;data[j+3]=255
 }
 grain=new T.DataTexture(data,256,256);grain.generateMipmaps=true;grain.minFilter=T.LinearMipmapLinearFilter;grain.magFilter=T.LinearFilter
 grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.userData.shared=true;grain.needsUpdate=true
 return grain
}
// Bake light into compact vertex-coloured batches. Static rooms need one draw call.
export class Shape{
 constructor(lights=null,shadows=[],rng=Math.random){
  this.verts=[];this.uv=[];this.colors=[];this.bytes=[];this.lights=lights;this.shadows=shadows;this.rng=rng
 }
 face(a,b,c,color,glow=false){
  let r=color>>16,g=color>>8&255,bl=color&255
  normal.subVectors(b,a).cross(temp.subVectors(c,a)).normalize()
  let {x,y,z}=normal
  let key=Math.max(0,-.51*x+.74*y+.44*z),rim=Math.max(0,.58*x+.52*y-.68*z)
  let shade= .62+.37*key+.18*rim+.18*y
  for(const v of [a,b,c]){
    let R=r,G=g,B=bl
    if(!glow){
      if(!this.lights){
        R*=shade;G*=shade+.04*rim;B*=shade+.2*rim
      }else{
        let occlusion=clamp(.61+v.y*.75,.42,1)
        if(v.y<.12)for(let s of this.shadows){
          let d=((s[0]-v.x)**2+(s[1]-v.z)**2)/s[2]**2
          if(d<1)occlusion*=.32+d*.68
        }
        let lr=.42*shade,lg=.55*shade,lb=.72*shade
        for(let j of this.lights){
          let dx=j[0]-v.x,dy=j[1]-v.y,dz=j[2]-v.z,dist=dx*dx+dy*dy+dz*dz
          if(dist>j[3]*j[3])continue
          let p=(1-Math.sqrt(dist)/j[3])**2*(.53+1.1*Math.max(0,(x*dx+y*dy+z*dz)/Math.sqrt(.01+dist)))
          lr+=p*j[4];lg+=p*j[5];lb+=p*j[6]
        }
        R*=occlusion*lr;G*=occlusion*lg;B*=occlusion*lb
      }
    }
    R=clamp(Math.round(R),0,255);G=clamp(Math.round(G),0,255);B=clamp(Math.round(B),0,255)
    if(this.lights){const ax=Math.abs(x),ay=Math.abs(y),az=Math.abs(z);this.uv.push(ax>az&&ax>ay?v.z:v.x,ay>az&&ay>ax?v.z:v.y)}
    this.verts.push(v.x,v.y,v.z);this.colors.push(linear[R],linear[G],linear[B]);this.bytes.push(R,G,B)
  }
  return this
 }
 quad(a,b,c,d,k,e){this.face(a,b,c,k,e).face(a,c,d,k,e);return this}
 // bevelled cross-sections swept from base to tip
 sweep(rings,c,em=false){
  const n=rings[0].length,last=rings.at(-1)
  for(let i=1;i<n-1;i++){
    this.face(rings[0][0],rings[0][i+1],rings[0][i],c,em)
    this.face(last[0],last[i],last[i+1],c,em)
  }
  for(let j=1;j<rings.length;j++){
    const a=rings[j-1],b=rings[j]
    for(let i=0;i<n;i++){let t=(i+1)%n;this.quad(a[i],a[t],b[t],b[i],c,em)}
  }
  return this
 }
 box(x,y,z,w,h,d,c,angle=0,bevel=0,em=false){
  let a=w/2,b=d/2,t=Math.min(bevel,a*.7,b*.7)
  let list=t?[[-a+t,b],[a-t,b],[a,b-t],[a,-b+t],[a-t,-b],[-a+t,-b],[-a,-b+t],[-a,b-t]]:[[-a,b],[a,b],[a,-b],[-a,-b]]
  const cs=Math.cos(angle),sn=Math.sin(angle)
  return this.sweep([-1,1].map(s=>list.map(([u,v])=>V(x+cs*u+sn*v,y+s*h/2,z+cs*v-sn*u))),c,em)
 }
 rod(a,b,r,s,c,n=8,em=false){
  const dir=temp.subVectors(b,a).normalize()
  const u=V().crossVectors(Math.abs(dir.y)>.99?V(0,0,1):up,dir).normalize()
  const v=V().crossVectors(dir,u)
  const ring=(q,w)=>Array.from({length:n},(_,i)=>q.clone().addScaledVector(u,w*Math.cos(2*pi*(i+.5)/n)).addScaledVector(v,w*Math.sin(2*pi*(i+.5)/n)))
  return this.sweep([ring(a,r),ring(b,s)],c,em)
 }
 cyl(x,y,z,r,h,c,n=9,s=r,em=false){return this.rod(V(x,y-h*.5,z),V(x,y+h*.5,z),r,s,c,n,em)}
 rock(x,y,z,w,h,d,c,spin=0,em=false){
  const co=Math.cos(spin),si=Math.sin(spin)
  const point=i=>V(x+w*(ico.getX(i)*co-ico.getZ(i)*si),y+h*ico.getY(i),z+d*(ico.getX(i)*si+ico.getZ(i)*co))
  for(let i=0;i<ico.count;i+=3)this.face(point(i),point(i+1),point(i+2),c,em)
  return this
 }
 gem(a,b,r,c,em=false){
  let neck=a.clone().lerp(b,.72)
  this.rod(a,neck,r,r*.8,c,5,em).rod(neck,b,r*.8,.001,tint(c,1.2),5,em)
  return this
 }
 mesh(parent){
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(this.verts,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(this.colors,3))
  geo.userData.rgb=new Uint8Array(this.bytes)
  geo.computeBoundingSphere()
  if(this.uv.length)geo.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2))
  const m=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,map:this.uv.length?mineral():null}))
  parent?.add(m);return m
 }
}
export function canvasTex(canvas){
 let m=new T.CanvasTexture(canvas);m.colorSpace=T.SRGBColorSpace
 m.minFilter=T.LinearFilter;m.generateMipmaps=false;return m
}
export function canvas(w,h){
 let el=document.createElement('canvas');el.width=w;el.height=h;return el
}
export function sprite(parent,map,x,y,z,w,h,add=false,front=false){
 let material=new T.SpriteMaterial({map,transparent:true,depthTest:!front,depthWrite:false,fog:false,blending:add?T.AdditiveBlending:T.NormalBlending})
 let s=new T.Sprite(material);s.position.set(x,y,z);s.scale.set(w,h,1);s.renderOrder=front?6:add?2:3
 parent.add(s);return s
}
let bloom
export function glow(parent,x,y,z,size,color,alpha=.8){
 if(!bloom){
  const c=canvas(128,128),ctx=c.getContext('2d'),g=ctx.createRadialGradient(64,64,0,64,64,64)
  for(let [p,a] of [[0,1],[.1,.68],[.25,.37],[.5,.12],[.82,.025],[1,0]])g.addColorStop(p,'rgba(255,255,255,'+a+')')
  ctx.fillStyle=g;ctx.fillRect(0,0,128,128);bloom=canvasTex(c);bloom.userData.shared=true
 }
 const s=sprite(parent,bloom,x,y,z,size,size,true);s.material.color.set(color);s.material.opacity=alpha;return s
}
export function dispose(root){
 root.traverse(m=>{
  if(m.isSprite||m.isMesh){
   if(!m.isSprite)m.geometry.dispose()
   if(m.material.map&&!m.material.map.userData.shared)m.material.map.dispose()
   m.material.dispose()
  }
 })
 root.removeFromParent()
}
