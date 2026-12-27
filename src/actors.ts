import * as T from 'three'
import type {Enemy} from './game'
import {gait} from './rider'
import {animateBull} from './mountGiant'
import {celestialPose} from './skyModels'
import {abyssPose} from './abyssModels'
import {shipYaw} from './campaigns'
import {lowerRamp,drawBow} from './marines'
import {gangway,rampStart,sandHeight,shoreDepth} from './shore'
import {animateLongVuong} from './longvuong'
import {flight,siege} from './balance.json'

const smooth=T.MathUtils.smoothstep
const descent=Math.atan2(gangway.deck+gangway.wade,gangway.run)
const ship=(id:string)=>id==='light_warship'||id==='transport_ship'
function flap(m:T.Group,e:Enemy,reduced:boolean){
 const heavy=e.id==='storm_hawk'
 const beat=e.age*(heavy?5.4:7.6)+e.track
 const dive=e.phase===2?smooth(flight.dive-e.attack,0,.62):0
 const turn=e.phase===3?1-(e.attack-flight.approachDistance/e.def.speed-flight.hover-flight.dive)/flight.climb:0
 const fold=dive+(turn>0?1-smooth(turn,0,.19):0)
 const strength=reduced?0:(e.phase===1?.62:.46)*(1-fold)
 const bank=Math.sin(2*Math.PI*turn)
 if(!reduced){
  m.rotation.y+=(e.track||1)*Math.PI*(smooth(turn,0,.32)+smooth(turn,.68,1))
  m.rotation.z=.43*bank+.06*Math.sin(beat*.5)
  m.rotation.x=.22*fold-.23*Math.sin(Math.PI*turn)
 }
 for(const s of [-1,1]){
  const wing=m.getObjectByName('wing'+s)!
  wing.rotation.z=s*(.05+strength*Math.sin(beat)-.2*fold)
  wing.rotation.y=s*(.08+.72*fold)
  // The wrist trails the shoulder on the upstroke.
  wing.getObjectByName('wrist')!.rotation.z=strength*.78*Math.sin(beat-1.15)+.16*fold
 }
 const core=m.getObjectByName('weak')!
 core.visible=e.weak
 core.scale.setScalar(reduced?1:1+.09*Math.sin(e.age*11))
}
export function pose(m:T.Group,e:Enemy,reduced:boolean,death=0){
 const land=e.def.lane==='land'
 const age=reduced?0:e.age
 const look=e.heading??(ship(e.id)?shipYaw(e):Math.atan2(-e.x,-e.z))
 const attack=land&&!reduced&&e.critical
  ? .16*smooth(e.attack,.015,.17)*(1-smooth(e.attack,.22,.67))-.14*(1-smooth(e.attack,0,.12)):0
 m.position.set(e.x,e.y,e.z)
 m.rotation.set(-attack,look,0,'YXZ')
 if(e.def.behavior.startsWith('abyss_')||e.id==='abyss_ward')return abyssPose(m,e,reduced)
 if(e.id==='cloud_fox'||e.id==='sky_blade'||e.def.behavior==='sword_fan')return celestialPose(m,e,reduced)
 if(e.def.behavior==='poison'||e.id==='thorn_imp'||e.id==='shade'){
  const caster=e.def.behavior==='poison'
  const beat=age*(e.id==='shade'?9:e.def.isBoss?2:5.2)
  const sway=reduced?0:Math.sin(beat)
  m.rotation.z=.044*sway
  m.position.y+=.105*Math.abs(sway)
  if(caster){
   m.rotation.x=.034*sway
   m.getObjectByName('weak')!.visible=e.weak
  }
  if(e.id==='venom_bloom')return
  for(const s of [-1,1]){
   const arm=m.getObjectByName('arm'+s)!
   arm.rotation.x=-.24+s*.32*sway-(e.critical&&!reduced?.87:0)
   arm.rotation.z=s*(.17+.14*sway+(e.critical?.48:0))
  }
  return
 }
 if(e.id==='naval_shell'){
  m.rotation.set(.38*age,-age*1.4,age*2.75)
  return
 }
 if(e.id==='firestone'){
  m.rotation.set(age*4,age*2,0)
  return
 }
 if(e.id==='catapult'){
  const lapse=e.age-(e.lastSurge??-10)
  const load=m.getObjectByName('load')!
  const release=1-smooth(e.attack,0,.31)
  const recover=1-smooth(lapse,.26,2.55)
  m.rotation.set(0,look+.79,0)
  m.getObjectByName('sling')!.rotation.x=reduced?-.62:-1.03+1.29*(release+recover)
  load.visible=lapse>2.55
  for(const s of [-1,1])m.getObjectByName('axle'+s)!.rotation.x=reduced?0:e.z/1.28
  return
 }
 if(e.id==='bull_demon')return animateBull(m,e,reduced)
 if(e.def.behavior==='siege_ram'){
  const d=-e.z
  const roll=reduced?0:(65-d)/(.93*m.scale.x)
  const lapse=e.age-(e.lastSurge??-10)
  const pull=e.critical?smooth(siege.warning-e.attack,0,.85):0
  const ram=m.getObjectByName('ram')!
  ram.position.z=reduced?0:1.33*(1-smooth(lapse,0,.6))-pull*.82*smooth(e.attack,0,.22)
  ram.getObjectByName('weak')!.visible=e.weak
  m.rotation.x=reduced?0:-.075*(1-smooth(lapse,0,.32))
  m.rotation.y=look
  for(const side of [-1,1])m.getObjectByName('axle'+side)!.rotation.x=roll
  return
 }
 if(e.def.lane==='sky')return flap(m,e,reduced)
 const jump=!reduced&&e.plunge?.landed===undefined?e.plunge:undefined
 if(e.id==='cavalry'){
  m.scale.setScalar(e.field?1.28:1)
  if(e.beach&&e.track>Math.round(e.track/4)*4)m.scale.x*=-1
  if(e.beach&&!e.plunge){
   // Ease the hooves over both ends of the ramp. Mid-span the
   // hooves follow the same incline as the planks under the infantry.
   const along=rampStart+e.z
   m.rotation.x=descent*smooth(along,0,.64)*smooth(gangway.run-along,0,.64)
  }
  gait(m,age,e.z < -(e.stop??12)&&!e.blocked&&!reduced&&e.age>0,jump?.velocity,
   !reduced&&e.plunge?.landed!==undefined?e.age-e.plunge.landed:undefined)
  if(e.beach)m.getObjectByName('balance')!.rotation.x-=.96*m.rotation.x
 }else if(land){
  const moving=!e.blocked&&e.z<-(e.stop??(e.id==='archer'?32:12))
  const step=e.beach?age*11.25+e.uid*2.41:age*(e.id==='archer'?5.8:8.45)
  const landing=!reduced&&e.plunge?.landed!==undefined?
   Math.sin(Math.PI*smooth(e.age-e.plunge.landed,0,.29)):0
  const stride=moving&&!reduced?Math.sin(step):0
  const reach=jump ? .48+.24*Math.tanh(jump.velocity*.3) : moving ? (e.beach?.61:.39)*stride : .09
  const push=attack*.73
  // The leading knee stays tucked, the trailing leg reaches for water.
  m.getObjectByName('legL')!.rotation.x=jump ? .52 : reach+.33*landing+push
  m.getObjectByName('legR')!.rotation.x=-reach-.45*landing-push
  // At contact the hips dip, then rise as the weight passes over the planted foot.
  m.position.y+=(e.beach?.083:.048)*(1-stride*stride)*Number(moving&&!reduced)-.115*landing
  if(e.beach&&moving)m.rotation.x+=.138
  if(jump)m.rotation.x+=.15-.019*jump.velocity
  m.rotation.x+=.21*landing
  m.rotation.z=.055*stride
  m.rotation.y+=.095*stride+push
  if(e.beach&&e.id==='archer'){
   drawBow(m,e,reduced)
   if(!moving){
    m.position.y=e.y
    m.rotation.x=m.rotation.z=0
   }
  }
 }else if(e.def.isBoss){
  if(!reduced){
   // Surge above sea level, then settle. Keep the chest steady while aiming.
   const lift=-16+17*smooth(age,0,1.32)-smooth(age,1.32,1.8)
   const fall=smooth(death,.19,.92)
   m.position.y+=lift+.16*Math.sin(age*1.3)+1.15*smooth(death,0,.16)-23*fall
   m.rotation.x=.11*(1-smooth(age,.4,1.4))-.18*smooth(death,0,.23)+.72*fall
   m.rotation.z=.014*Math.sin(age*1.38)+.69*fall
  }
  animateLongVuong(m,e,reduced,death)
  return
 }else if(e.landing){
  lowerRamp(m,e.landing,reduced)
  const atSea=1-e.landing.ramp
  m.rotation.z=atSea*.029*Math.sin(age*2+e.track)
  m.rotation.x=atSea*.019*Math.sin(age*1.6)
 }else{
  m.rotation.z=.034*Math.sin(age*2)
  m.rotation.x=.023*Math.sin(age*1.63)
 }
 const weak=m.getObjectByName('weak')
 if(weak){
  weak.visible=e.weak
  // The gem vertices are in model space. Pulse around the forehead, not the feet.
  const pulse=.12*Math.sin(age*9)
  weak.scale.setScalar(1+pulse)
  weak.position.set(0,-5.06*pulse,-1.02*pulse)
 }
}

// A defeated boss can leave live combat before its last minions. Preserve its
// pose independently because the Game pool can reuse the same Enemy record.
export class DragonFall {
 private mesh?:T.Group
 private elapsed=0
 snapshot?:Enemy
 get progress(){return this.elapsed/2.55}
 constructor(private recycle:(m:T.Group)=>void){}
 begin(e:Enemy){
  if(e.id!=='hai_long_vuong'||e.hp>0||this.snapshot)return
  this.snapshot={...e}
  this.elapsed=0
 }
 take(m:T.Group,uid:number){
  if(this.snapshot?.uid!==uid)return false
  this.mesh=m
  return true
 }
 update(dt:number,clear:boolean){
  if(!this.snapshot)return
  this.elapsed+=dt
  if(clear||this.progress>=1){
   if(this.mesh)this.recycle(this.mesh)
   this.mesh=this.snapshot=undefined
   this.elapsed=0
  }else if(this.mesh)pose(this.mesh,this.snapshot,false,this.progress)
 }
}

// Death animation is detached from the live hit list. The simulation may
// immediately reuse an enemy record, so retain only its mesh and start pose.
export class Departures{
 private list:{mesh:T.Group,start:number,y:number,x:number,z:number,tilt:number,bank:number,duration:number,lane:string,sign:number,heavy:boolean,rank?:Enemy,rest?:number}[]=[]
 constructor(private recycle:(m:T.Group)=>void,private leaveBodies=false){}
 get bodies(){return this.list.filter(p=>p.rest!==undefined).length}
 retire(mesh:T.Group,uid:number,time:number,enabled:boolean,batched=false){
  const e:Enemy=mesh.userData.enemy
  if(!enabled||!mesh.visible||e.uid!==uid||e.hp>0||e.id==='sky_blade'||e.id==='naval_shell'){
   this.recycle(mesh)
   return
  }
  const lane=e.def.lane
  const heavy=!!(e.miniBoss||e.def.isBoss||e.id==='bull_demon'||e.id==='catapult'||e.id==='siege_ram')
  if(batched&&this.list.reduce((n,p)=>n+Number(!!p.rank),0)>=12){
   // Give a new fall priority over the oldest settled corpse.
   const old=this.list.findIndex(p=>p.rest!==undefined&&time-p.start>=p.duration)
   if(old<0){this.recycle(mesh);return}
   this.recycle(this.list.splice(old,1)[0].mesh)
  }
  const {x,y,z}=mesh.position
  const keep=this.leaveBodies&&batched&&lane==='land'&&!e.def.isBoss&&e.id!=='catapult'
   &&z<=-6&&z>=-55&&(!e.beach||z> -shoreDepth)&&!e.climb
   &&!this.list.some(p=>p.rest!==undefined&&(p.x-x)**2+(p.z-z)**2<3.24)
  const mount=e.id==='cavalry'||e.id==='dread_rider'
  const rest=keep?(e.beach?sandHeight(z-.71):e.y-(e.toss?.lift??0))+
   (mount?.36:e.id==='bull_demon'?.71:e.id==='thorn_imp'||e.id==='shade'?.19:.12):undefined
  this.list.push({mesh,start:time,x,y,z,tilt:mesh.rotation.x,bank:mesh.rotation.z,lane,heavy,rest,
   rank:batched?{...e}:undefined,sign:uid%2?1:-1,duration:lane==='land'?heavy?1.38:.88:ship(e.id)?2.25:1.45})
 }
 update(time:number,clear:boolean,draw?:(mesh:T.Group,enemy:Enemy)=>void,low=false){
  let settled=0
  for(let i=this.list.length-1;i>=0;i--){
   const {mesh,start,x,y,z,tilt,bank,duration,lane,sign,heavy,rank,rest}=this.list[i]
   const age=time-start,life=rest===undefined?duration:low?4:9
   const u=Math.min(1,age/duration)
   if(clear||age>=life||age<0||(u===1&&++settled>(low?2:6))){
    this.recycle(mesh)
    this.list.splice(i,1)
    continue
   }else if(lane==='sky'){
    mesh.rotation.z=bank+sign*3.7*u
    mesh.rotation.x=tilt+1.2*smooth(u,0,.9)
    mesh.position.x=x+sign*2.2*Math.sin(Math.PI*u*.84)
    mesh.position.z=z+3.8*u
    mesh.position.y=y-(y+8)*u*u
   }else if(lane==='land'){
    // Recoil, buckle at the knees, tip over, then settle after one bounce.
    // Always evaluate from the impact transform so pauses never add drift.
    const collapse=smooth(u,.14,.64),kick=Math.sin(Math.PI*Math.min(1,u/.34))
    const bounce=Math.sin(Math.PI*smooth(u,.64,.83))
    const side=rest!==undefined&&(rank?.id==='cavalry'||rank?.id==='dread_rider')
    mesh.rotation.x=tilt*(1-collapse)+.23*kick-(side?.22:rest!==undefined?1.52:heavy?.92:1.42)*collapse+.11*bounce
    mesh.rotation.z=bank*(1-collapse)+sign*(side?1.54:heavy?.53:.34)*smooth(u,.11,.67)
    mesh.position.x=x+sign*.31*collapse
    mesh.position.z=z-(heavy?.37:.71)*smooth(u,0,.6)
    mesh.position.y=y+.13*kick+.13*bounce
    if(rest!==undefined){
     mesh.position.y+=(rest-y)*collapse-(heavy?4.8:2.6)*smooth(age,life-.85,life)
    }else mesh.position.y-=.34*smooth(u,.18,.54)+(heavy?4.8:1.84)*smooth(u,.72,1)
   }else{
    mesh.rotation.z=sign*.8*smooth(u,0,.84)
    mesh.rotation.x=.44*smooth(u,.19,1)
    mesh.position.y=y-13*u*u
   }
   if(rank){mesh.updateMatrixWorld();draw?.(mesh,rank)}
  }
 }
}
