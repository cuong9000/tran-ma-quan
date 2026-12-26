import type {Enemy} from './game'
import balance from './balance.json'

const b=balance.abyss
const openPaths=[0,-2,2,-1,1,-3,3]
export const flanks=[-2,2,-1,1,-3,3]

export class Abyss {
 private guards=0
 private riders=0
 private bulls=0

 place(e:Enemy,bossWave:boolean,enemies:Enemy[]){
  e.y=1
  if(e.id==='abyss_ward'){
   e.track=enemies.some(other=>other.id===e.id&&other.track===-1)?1:-1
   e.z=-32
   e.attack=b.firstPulse
  }else if(e.def.isBoss){
   e.z=-58
   e.track=0
   e.stop=24
   e.attack=b.firstSlam
  }else if(e.id==='bull_demon'){
   e.track=this.bulls++%2?-2.88:2.88
   e.z=-52
   e.stop=balance.siege.bullStop
   e.weak=true
  }else if(e.id==='dread_rider'){
   e.track=this.riders++%2?3.4:-3.4
   e.z=-61
   e.stop=12
  }else{
   const paths=bossWave?flanks:openPaths
   e.track=paths[this.guards++%paths.length]
   e.z=-56
   e.stop=13
  }
  march(e,0)
 }
}

// Ward effects also apply to spell and burn damage. A wave can have at most
// two seals. Re-evaluate only when a new soldier joins or a seal breaks.
export function linkWards(units:Enemy[]){
 const count=units.reduce((sum,e)=>sum+Number(e.id==='abyss_ward'),0)
 for(const e of units){
  if(e.id==='abyss_ward'||e.def.lane==='sky')continue
  e.seals=count
  if(e.def.isBoss||e.miniBoss)e.weak=e.critical&&!count
 }
 return count
}

export const guardX=(lane:number,depth:number)=>lane*(.91+.117*depth)

export function march(e:Enemy,dt:number){
 if(e.id==='abyss_ward'){
  e.x=e.track*15.4
  e.y=8.5+.54*Math.sin(e.age*1.44+e.track)
  return true
 }
 e.z=Math.min(-e.stop!,e.z+e.def.speed*dt)
 e.x=guardX(e.track,-e.z)
 return e.z===-e.stop!
}

function recover(e:Enemy){
 e.attack=e.phase===2?b.ragePeriod:b.slamPeriod
 e.weak=e.critical=false
 e.breakHits=0
}

export function breakSlam(e:Enemy){
 if(!e.weak||!e.breakHits)return false
 if(--e.breakHits)return false
 recover(e)
 return true
}

export function advanceAbyss(e:Enemy,dt:number,ready:boolean,spawn:(id:string)=>Enemy){
 const ward=e.id==='abyss_ward'
 if(e.def.isBoss||e.miniBoss){
  if(!e.phase&&e.hp<=e.maxHp*balance.boss.summonAt){
   e.phase=1
   if(e.id==='demon_emperor'){
    const missing=2-(e.seals??0)
    for(let i=0;i<missing;i++)spawn('abyss_ward')
   }
   for(let i=0;i<2;i++)spawn('dread_guard')
  }
  if(e.hp<=e.maxHp*balance.boss.rageAt)e.phase=2
 }
 if(!ready)return false
 e.attack-=dt
 if(e.attack<=1e-9){
  e.lastSurge=e.age
  recover(e)
  if(ward)e.attack=b.pulsePeriod
  return true
 }
 if(!e.critical&&e.attack<=b.warning+1e-9){
  e.critical=true
  e.weak=ward||!e.seals
  if(!ward)e.breakHits=e.id==='demon_emperor'?2:1
 }
 return false
}
