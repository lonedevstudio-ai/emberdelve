// GL-free projection of the same triangle batches. Inverse-Z scan conversion,
// near-plane clipping and depth-tested billboards keep non-GPU devices playable.
import * as T from './three.module.min.js'
const M=new T.Matrix4(),V=new T.Vector3(),S=new T.Vector3()
let w,h,zbuf,buf,focal,fog,fr,fg,fb,far,near=.039
function tri(a,b,c){
 if(a.y>b.y){let q=a;a=b;b=q}
 if(b.y>c.y){let q=b;b=c;c=q}
 if(a.y>b.y){let q=a;a=b;b=q}
 let y1=Math.max(0,Math.ceil(a.y)),y2=Math.min(h,Math.ceil(c.y))
 if(y1>=y2||Math.max(a.x,b.x,c.x)<0||Math.min(a.x,b.x,c.x)>w)return
 const x0=(c.x-a.x)/(c.y-a.y),q0=(c.q-a.q)/(c.y-a.y)
 const mid=(b.y-a.y)/(c.y-a.y),div=b.x-a.x-(c.x-a.x)*mid
 if(Math.abs(div)<.001)return
 const dq=(b.q-a.q-(c.q-a.q)*mid)/div
 const dr=(b.r-a.r-(c.r-a.r)*mid)/div,dg=(b.g-a.g-(c.g-a.g)*mid)/div,db=(b.b-a.b-(c.b-a.b)*mid)/div
 const r0=(c.r-a.r)/(c.y-a.y),g0=(c.g-a.g)/(c.y-a.y),b0=(c.b-a.b)/(c.y-a.y)
 for(let y=y1;y<y2;y++){
   let j=y-a.y,start=a.x+x0*j,end=y<b.y?a.x+(b.x-a.x)*j/(b.y-a.y):b.x+(c.x-b.x)*(y-b.y)/(c.y-b.y)
   let x1=Math.max(0,Math.ceil(Math.min(start,end))),x2=Math.min(w,Math.ceil(Math.max(start,end)))
   let q=a.q+q0*j+(x1-start)*dq,off=y*w+x1
   for(let x=x1;x<x2;x++,off++,q+=dq){
    if(q<zbuf[off])continue
    zbuf[off]=q;let dx=x-start
    let r=a.r+r0*j+dr*dx,g=a.g+g0*j+dg*dx,bv=a.b+b0*j+db*dx
    buf[off]=(255<<24)|(bv<<16)|(g<<8)|(r|0)
   }
 }
}
function project(v){
 let k=focal/v.z;v.x=v.x*k+w*.5;v.y=h*.5-v.y*k;v.q=1/v.z
 return v
}
const tmp=Array.from({length:5},()=>({x:0,y:0,z:0,q:0,r:0,g:0,b:0}))
function intersection(d,u,v){
 let k=(near-u.z)/(v.z-u.z)
 d.x=u.x+k*(v.x-u.x);d.y=u.y+k*(v.y-u.y);d.z=near
 d.r=u.r+k*(v.r-u.r);d.g=u.g+k*(v.g-u.g);d.b=u.b+k*(v.b-u.b)
 return d
}
function draw(m,view){
 let a=m.geometry.attributes.position.array,col=m.geometry.userData.rgb
 if(!col)return
 const e=M.multiplyMatrices(view,m.matrixWorld).elements,cc=m.material.color
 const tr=cc.r**.45,tg=cc.g**.45,tb=cc.b**.45
 for(let i=0;i<a.length;i+=9){
  let inside=0,right=0,left=0,top=0,bottom=0
  for(let k=0;k<3;k++){
   let o=i+k*3,p=tmp[k],x=a[o],y=a[o+1],z=a[o+2]
   p.z=-e[2]*x-e[6]*y-e[10]*z-e[14]
   p.x=e[0]*x+e[4]*y+e[8]*z+e[12]
   p.y=e[1]*x+e[5]*y+e[9]*z+e[13]
   if(p.z>=near)inside++
   let xx=w*.5*p.z,yy=h*.5*p.z
   if(p.x*focal>xx)right++
   if(p.x*focal< -xx)left++
   if(p.y*focal>yy)top++
   if(p.y*focal< -yy)bottom++
  }
  if(!inside||right===3||left===3||top===3||bottom===3)continue
  for(let k=0;k<3;k++){
   let p=tmp[k],o=i+k*3,f=Math.max(0,Math.min(1,(p.z-fog)/(far-fog)));f=f*f*(3-2*f)
   p.r=Math.min(255,col[o]*tr)*(1-f)+fr*f;p.g=Math.min(255,col[o+1]*tg)*(1-f)+fg*f;p.b=Math.min(255,col[o+2]*tb)*(1-f)+fb*f
  }
  if(inside===3){tri(project(tmp[0]),project(tmp[1]),project(tmp[2]));continue}
  let k=0
  while((tmp[k].z>=near)!==(inside===1))k++
  let a1=tmp[k],a2=tmp[(k+1)%3],a3=tmp[(k+2)%3],d=project(intersection(tmp[3],a1,a2)),j=project(intersection(tmp[4],a1,a3))
  if(inside===1)tri(project(a1),d,j)
  else{project(a2);project(a3);tri(a2,a3,d);tri(d,j,a3)}
 }
}
export class Software{
 constructor(el){
  this.ctx=el.getContext('2d',{alpha:false});this.el=el;this.xr={isPresenting:false}
  this.cache=new Map()
 }
 resize(width,height){
  let scale=Math.min(1.25,Math.sqrt(490000/(width*height)),980/width)
  w=this.el.width=Math.round(width*scale);h=this.el.height=Math.round(height*scale)
  this.im=this.ctx.createImageData(w,h);buf=new Uint32Array(this.im.data.buffer);zbuf=new Float32Array(w*h)
  this.staticPixels=new Uint32Array(w*h);this.staticDepth=new Float32Array(w*h)
  this.lastMatrix=new T.Matrix4();this.lastMesh=null
 }
 render(scene,cam){
  scene.updateMatrixWorld();cam.updateMatrixWorld()
  const sprites=[],ctx=this.ctx,v=cam.matrixWorldInverse
  let color=scene.background.getHex()
  fr=color>>16;fg=color>>8&255;fb=color&255;far=scene.fog.far;fog=scene.fog.near
  focal=h*.5*cam.projectionMatrix.elements[5]
  let backdrop,live=[]
  scene.traverseVisible(m=>{if(m.isMesh){if(m.userData.backdrop)backdrop=m;else live.push(m)}else if(m.isSprite)sprites.push(m)})
  if(backdrop!==this.lastMesh||!this.lastMatrix.equals(v)){
    buf.fill((255<<24)+(fb<<16)+(fg<<8)+fr);zbuf.fill(0)
    if(backdrop)draw(backdrop,v)
    this.staticPixels.set(buf);this.staticDepth.set(zbuf)
    this.lastMatrix.copy(v);this.lastMesh=backdrop
  }else{buf.set(this.staticPixels);zbuf.set(this.staticDepth)}
  for(let m of live)draw(m,v)
  ctx.putImageData(this.im,0,0)
  for(let m of sprites.sort((a,b)=>a.renderOrder-b.renderOrder)){
   V.setFromMatrixPosition(m.matrixWorld).applyMatrix4(v)
   if(V.z>-.05)continue
   let k=-focal/V.z,x=w*.5+k*V.x,y=h*.5-k*V.y
   S.setFromMatrixScale(m.matrixWorld)
   const mat=m.material
   if(!mat.map||mat.opacity<=0)continue
   if(x<0||x>=w||y<0||y>=h){if(x< -S.x*k||x>w+S.x*k||y< -S.y*k||y>h+S.y*k)continue}
   else if(mat.depthTest&&zbuf[(y|0)*w+(x|0)]>1/Math.max(.01,-V.z-.2))continue
   let img=mat.map.image
   if(mat.blending===T.AdditiveBlending){
    ctx.globalCompositeOperation='lighter'
    const col=mat.color.getStyle()
    if(!this.cache.has(col)){
     const c=document.createElement('canvas');c.width=c.height=128
     const g=c.getContext('2d');g.drawImage(img,0,0,128,128);g.globalCompositeOperation='source-in';g.fillStyle=col;g.fillRect(0,0,128,128);this.cache.set(col,c)
    }
    img=this.cache.get(col)
   }
   ctx.globalAlpha=mat.opacity;ctx.drawImage(img,x-S.x*k/2,y-S.y*k/2,S.x*k,S.y*k)
   ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over'
  }
 }
}
