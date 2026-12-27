// Short procedural material responses and a stereo cave tail.
let ac,bus,noise,tail
const music=document.getElementById('music')
export function listen(prefs){
 if(!ac)try{
  ac=new AudioContext()
  bus=ac.createGain();bus.connect(ac.destination)
  noise=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate)
  const a=noise.getChannelData(0)
  for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1
  tail=ac.createConvolver()
  let ir=ac.createBuffer(2,ac.sampleRate*1.25,ac.sampleRate)
  for(let ch=0;ch<2;ch++){
   const b=ir.getChannelData(ch)
   for(let i=0;i<b.length;i++)b[i]=(Math.random()*2-1)*Math.pow(1-i/b.length,4)
  }
  tail.buffer=ir;let mix=ac.createGain();mix.gain.value=.21;tail.connect(mix).connect(bus)
 }catch{}
 if(ac){ac.resume().catch(()=>{});bus.gain.value=prefs.sound?.74:0}
 music.volume=.36
 if(prefs.sound&&prefs.music)music.play().catch(()=>{})
 else music.pause()
}
export function fx(type,pan=0,vol=1){
 if(!ac||ac.state!=='running'||!bus.gain.value)return
 let t=ac.currentTime,lr=ac.createStereoPanner()
 lr.pan.value=Math.max(-1,Math.min(1,pan));lr.connect(bus);lr.connect(tail)
 function play(f,h,d,v,at=0,wave='sine'){
  let n=wave==='noise',src=n?ac.createBufferSource():ac.createOscillator()
  let env=ac.createGain(),p=t+at,filter
  if(n){
   src.buffer=noise;filter=ac.createBiquadFilter();filter.type='bandpass';filter.Q.value=.74;src.connect(filter).connect(env)
  }else{src.type=wave;filter=src;src.connect(env)}
  filter.frequency.setValueAtTime(f,p);filter.frequency.exponentialRampToValueAtTime(h,p+d)
  env.gain.setValueAtTime(.0001,p);env.gain.linearRampToValueAtTime(Math.max(.001,v*vol),p+(n?Math.min(.039,d*.13):.003))
  env.gain.exponentialRampToValueAtTime(.0001,p+d);env.connect(lr);src.start(p);src.stop(p+d+.01)
 }
 let n=(a,b,c,d,e)=>play(a,b,c,d,e,'noise')
 let j=.945+Math.random()*.11
 switch(type){
  case 'strike':case 'parry':case 'mine':
   const q=type==='mine'?390:type==='parry'?652:855
   for(let [f,l,v] of [[1,.77,.137],[2.67,.41,.065],[4.11,.34,.042],[6.24,.138,.024]])play(q*f*j,q*f*j*.993,l,v)
   n(4200,160,.24,.56);play(174,50,.2,.23)
   if(type==='mine')for(let i=0;i<7;i++)n(1423*j,709,.18,.124,.043*i)
   break
  case 'guard':play(180,71,.29,.23,0,'triangle');n(470,213,.23,.31);break
  case 'whoosh':n(400,2312,.23,.42);n(1732,325,.26,.39,.052);break
  case 'grind':n(4700,1113,.63,.32);play(1432,833,.31,.035,0,'triangle');break
  case 'hit':play(187,40,.23,.44);n(1423,119,.38,.72);break
  case 'hurt':play(112,34,.68,.39,0,'triangle');n(702,84,.4,.61);break
  case 'snarl':play(165*j,42,.71,.088,0,'sawtooth');play(133,72,.41,.111,.045,'triangle');n(951,220,.65,.33);break
  case 'steam':n(508,164,.34,.57);n(6731,2104,1.87,.45,.03);n(3953,5500,1.33,.29,.173);break
  case 'coal':n(463,77,.42,.23);n(4935,2371,.093,.053,.12);break
  case 'fire':n(286,87,1.6,.67);n(1621,420,.9,.42,.1);break
  case 'step':n(384*j,109,.219,.32);n(1329*j,488,.23,.093,.04);break
  case 'loot':play(1560,1560,.24,.066);play(2234,2234,.5,.047,.064);break
  case 'down':play(131,48,1.62,.39);n(855,68,1.9,.37);break
  default:play(442,424,.131,.08);n(3291,1477,.104,.12)
 }
}
