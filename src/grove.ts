import type {Enemy} from './game'
import balance from './balance.json'

const rules=balance.grove
const paths=[0,-2,2,-1,1,-3,3]
const roots=[-1,1,-1.65,1.65]
export const impPaths=paths.map(lane=>lane||1.5)
export const impX=(lane:number,depth:number,age:number)=>lane*(.116*depth+.6)+Math.sin(age*1.5+lane)*.6

export class Grove {
 private imp=0
 private shade=0
 private flower=0
 private clouds:{ticks:number,delay:number,damage:number}[]=[]

 place(e:Enemy,bossWave:boolean){
  if(e.def.behavior==='poison'){
   e.track=e.def.isBoss?0:roots[this.flower++%roots.length]
   e.z=e.def.isBoss?-58:-47
   e.stop=e.def.isBoss?25:31
   e.attack=rules.firstCast
  }else if(e.id==='shade'){
   e.track=this.shade++%2?1:-1
   e.z=-29
   e.stop=12
   e.hidden=true
  }else{
   e.track=(bossWave?impPaths:paths)[this.imp++%paths.length]
   e.z=-56
   e.stop=13
  }
  e.y=1
  this.move(e,0)
 }

 move(e:Enemy,dt:number){
  if(e.hidden&&e.age>=rules.ambushDelay-1e-9){
   e.hidden=false
   dt=Math.max(0,e.age-rules.ambushDelay)
  }
  const limit=-e.stop!
  if(!e.hidden)e.z=Math.min(limit,e.z+dt*e.def.speed)
  const depth=-e.z
  if(e.id==='shade')e.x=e.track*(.55*depth-1)
  else if(e.def.behavior==='poison')e.x=e.track*(.18*depth+3.5)
  else e.x=impX(e.track,depth,e.age)
  return e.z===limit
 }

 resetCast(e:Enemy){
  e.attack=e.phase===2?rules.ragePeriod:rules.period
  e.critical=e.weak=false
 }

 cast(e:Enemy,dt:number){
  e.attack-=dt
  if(e.attack<=1e-9){
   this.clouds.push({ticks:rules.ticks,delay:1,damage:e.def.fortressDamage})
   this.resetCast(e)
   e.lastSurge=e.age
   return true
  }
  e.critical=e.weak=e.attack<=rules.warning+(e.phase===2?.8:0)
  return false
 }

 // Each cast lasts four ticks. A later cast cannot postpone an earlier tick.
 tick(dt:number){
  let damage=0
  for(let i=this.clouds.length-1;i>=0;i--){
   const c=this.clouds[i]
   if((c.delay-=dt)>1e-9)continue
   damage+=c.damage
   c.delay+=1
   if(--c.ticks===0)this.clouds.splice(i,1)
  }
  return damage
 }

 get poisoned(){return this.clouds.length>0}
 warning(enemies:Enemy[],includeBoss=true){
  let hidden:Enemy|undefined,casting:Enemy|undefined,both=false
  for(const e of enemies){
   if(e.hidden&&!e.arrival){
    if(hidden&&hidden.track!==e.track)both=true
    if(!hidden||e.age>hidden.age)hidden=e
   }
   if(e.weak&&e.def.behavior==='poison'&&(includeBoss||!e.def.isBoss)&&(!casting||e.attack<casting.attack))casting=e
  }
  if(casting)return 'Bắn lõi vàng để ngắt sương độc · '+Math.ceil(casting.attack)+' s'
  if(hidden){
   const side=both?'hai bên':hidden.track<0?'bên trái':'bên phải'
   return 'Phục kích '+side+' · '+Math.ceil(rules.ambushDelay-hidden.age)+' s'
  }
  if(this.poisoned)return 'Sương độc · −'+this.clouds.reduce((sum,c)=>sum+c.damage,0)+' máu/giây'
  return ''
 }
}
