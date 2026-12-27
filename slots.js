// Stage 6: the three save slots, FORGEBOUND's model in Emberdelve's
// modular style. All storage goes through a tiny adapter (get/set/del)
// so the rules live here, pure and testable, while main.js supplies
// the localStorage-backed store. A slot holds the same blob the game
// always saved — {p, prefs} — plus a savedAt stamp; the meta key
// holds the active slot and the slots' custom names. Names are
// labels only: they live in the meta, never inside a save, and one
// shared routine (setSlotName) serves the flat text prompt and the
// VR letter board alike, exactly as in FORGEBOUND.
import {swordNames} from './game.js'
export const SLOT_KEYS=['emberdelve.slot1','emberdelve.slot2','emberdelve.slot3']
export const META_KEY='emberdelve.meta'
export const LEGACY_KEY='emberdelve.1'
const parse=(raw)=>{try{const d=JSON.parse(raw);return d&&typeof d==='object'?d:null}catch{return null}}
export function readSlot(store,n){
  if(!Number.isInteger(n)||n<1||n>3)return null
  const d=parse(store.get(SLOT_KEYS[n-1]))
  return d&&d.p&&typeof d.p==='object'?d:null
}
export function writeSlot(store,n,data,now=Date.now()){
  if(!Number.isInteger(n)||n<1||n>3||!data||typeof data!=='object')return 0
  const blob={p:data.p,prefs:data.prefs,savedAt:now}
  store.set(SLOT_KEYS[n-1],JSON.stringify(blob))
  return now
}
export function readMeta(store){
  const m=parse(store.get(META_KEY))||{}
  const names={}
  if(m.names&&typeof m.names==='object')for(let n=1;n<=3;n++){
    const v=m.names[n]
    if(typeof v==='string'&&v.trim())names[n]=v.trim().slice(0,18)
  }
  return {active:[1,2,3].includes(m.active)?m.active:1,names}
}
export function writeMeta(store,meta){
  store.set(META_KEY,JSON.stringify({active:meta.active,names:meta.names||{}}))
}
export function slotName(meta,n){
  const nm=meta&&meta.names?meta.names[n]:null
  return typeof nm==='string'&&nm.trim()?nm.trim():'Slot '+n
}
// The one shared rename routine: whitespace collapsed, trimmed,
// capped at 18 characters; an empty name clears back to "Slot N".
export function cleanName(name){return (name===null||name===undefined?'':String(name)).replace(/\s+/g,' ').trim().slice(0,18)}
export function setSlotName(store,n,name){
  if(!Number.isInteger(n)||n<1||n>3)return ''
  const meta=readMeta(store),clean=cleanName(name)
  if(clean)meta.names[n]=clean;else delete meta.names[n]
  writeMeta(store,meta)
  return clean
}
export function slotSummary(store,meta,n){
  const d=readSlot(store,n)
  if(!d)return null
  const p=d.p
  // The summary reads the stored blob directly — all three slots
  // are summarised at boot, but only the loaded one ever becomes a
  // Game — so the numbers are swept HERE, display-side, to the
  // same ranges validateItems enforces (rank a whole 0–6, blades
  // and gold whole counts never negative, a non-number counts as
  // 0). A hand-corrupted blob would otherwise print its corruption
  // raw ("x forged", "rank -6"). Display only: nothing is written
  // back — the blob itself is repaired by the load sweep if the
  // slot is ever played — and a legitimate blob, whose values the
  // game only ever writes in range, renders exactly as before.
  const whole=(v,max)=>typeof v==='number'&&Number.isFinite(v)?Math.max(0,Math.min(max,Math.floor(v))):0
  const rank=whole(p.rank,6),blades=whole(p.blades,Number.MAX_SAFE_INTEGER),gold=whole(p.gold,Number.MAX_SAFE_INTEGER)
  return {name:slotName(meta,n),savedAt:typeof d.savedAt==='number'?d.savedAt:0,
    text:(swordNames[rank]||'Blade')+' · rank '+(rank+1)+' · '+blades+' forged · '+gold+' gold'}
}
export function mostRecent(store){
  let best=0,bt=-1
  for(let n=1;n<=3;n++){
    const d=readSlot(store,n)
    if(d){const t=typeof d.savedAt==='number'?d.savedAt:0;if(t>=bt){bt=t;best=n}}
  }
  return best // 0 when no slot holds a save
}
// The existing single profile becomes Slot 1, intact — the same
// migration FORGEBOUND ran when it gained slots. Runs only when no
// slot exists yet; the legacy key itself is left in place.
export function migrateLegacy(store){
  for(let n=1;n<=3;n++)if(readSlot(store,n))return 0
  const old=parse(store.get(LEGACY_KEY))
  if(!old||!old.p||typeof old.p!=='object')return 0
  writeSlot(store,1,old,typeof old.savedAt==='number'?old.savedAt:Date.now())
  return 1
}
// Tap-again-to-overwrite, as a pure step so both the flat menu and
// the VR menu share it: tapping a slot once arms it, tapping the
// SAME slot again proceeds; tapping anything else re-arms there.
export function confirmTap(armed,n){
  return armed===n?{proceed:true,armed:0}:{proceed:false,armed:n}
}
