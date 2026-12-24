import * as T from 'three'
import type {Enemy} from './game'
import {gait} from './rider'
import {shipYaw} from './bay'
import {animateLongVuong} from './longvuong'

const smooth=T.MathUtils.smoothstep
const ship=(id:string)=>id==='light_warship'||id==='transport_ship'
export function pose(m:T.Group,e:Enemy,reduced:boolean,death=0){
 const land=e.def.lane==='land'
 const age=reduced?0:e.age
 const look=ship(e.id)?shipYaw(e):Math.atan2(-e.x,-e.z)
 const attack=land&&!reduced&&e.critical
  ? .16*smooth(e.attack,.015,.17)*(1-smooth(e.attack,.22,.67))-.14*(1-smooth(e.attack,0,.12)):0
 m.position.set(e.x,e.y,e.z)
 m.rotation.set(-attack,look,0,'YXZ')
 if(e.id==='cavalry'){
  gait(m,age,e.z < -12&&!reduced)
 }else if(land){
  const moving=e.z<(e.id==='archer'?-32:-12)
  const step=age*(e.id==='archer'?5.8:8.45)
  const angle=moving?.34*Math.sin(step):.09
  m.getObjectByName('legL')!.rotation.x=angle
  m.getObjectByName('legR')!.rotation.x=-angle
  m.position.y+=.06*Math.abs(Math.sin(angle))
  m.rotation.z=.087*angle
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
  if(!e.def.isBoss||e.hp>0||this.snapshot)return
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
 private list:{mesh:T.Group,start:number,y:number,duration:number,land:boolean,sign:number}[]=[]
 constructor(private recycle:(m:T.Group)=>void){}
 retire(mesh:T.Group,uid:number,time:number,enabled:boolean){
  const e:Enemy=mesh.userData.enemy
  if(!enabled||!mesh.visible||e.uid!==uid||e.hp>0){
   this.recycle(mesh)
   return
  }
  const land=e.def.lane==='land'
  this.list.push({mesh,start:time,y:mesh.position.y,land,sign:uid%2?1:-1,duration:land?.8:ship(e.id)?2.25:1.45})
 }
 update(time:number,clear:boolean){
  for(let i=this.list.length-1;i>=0;i--){
   const {mesh,start,y,duration,land,sign}=this.list[i]
   const u=(time-start)/duration
   if(clear||u>=1||u<0){
    this.recycle(mesh)
    this.list.splice(i,1)
   }else if(land){
    mesh.rotation.x=-1.36*smooth(u,0,.61)
    mesh.rotation.z=sign*.34*smooth(u,0,.5)
    mesh.position.y=y-1.53*smooth(u,.39,1)
   }else{
    mesh.rotation.z=sign*.8*smooth(u,0,.84)
    mesh.rotation.x=.44*smooth(u,.19,1)
    mesh.position.y=y-13*u*u
   }
  }
 }
}
