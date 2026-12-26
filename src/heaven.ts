import type {Enemy} from './game'
import balance from './balance.json'
import {fly} from './flight'

const rules=balance.heaven
const flanks=[-1,1,-.58,.58]
const foxPaths=[0,-1,1,-.5,.5]
export const escortPaths=[.84,-1.09,-.52,1.2,.53]
const hawkPaths=[1.53,-1.53,.81,-.81]
const smooth=(n:number)=>n*n*(3-2*n)

// The upper racks of swords and the low fox runs leave the centre open for the phoenix.
export class Heaven {
 private circles=0
 private foxes=0
 private hawks=0

 place(e:Enemy,bossWave:boolean){
  if(e.id==='cloud_fox'){
   const paths=bossWave?escortPaths:foxPaths
   e.track=paths[this.foxes++%paths.length]
   glide(e)
  }else if(e.def.behavior==='sword_fan'){
   e.track=e.def.isBoss?0:flanks[this.circles++%flanks.length]
   e.attack=e.def.isBoss?rules.bossVolley:rules.firstVolley
   orbit(e)
  }else if(e.id==='sky_blade'){
   e.attack=rules.flightTime
  }else{
   e.track=hawkPaths[this.hawks++%hawkPaths.length]
   fly(e)
  }
 }
}

export function glide(e:Enemy){
 const struck=fly(e)
 // A shallow approach followed by a banking lunge beneath the hawks.
 const side=Math.sign(e.track)||1
 const swing=Math.sin(e.age*1.17)*.092
 e.x=-e.z*(.46*e.track+side*swing)
 e.y=7.7+(-e.z-14)*.127+Math.sin(e.age*1.9+e.track)*.96-Math.abs(e.track)*1.3
 return struck
}

function orbit(e:Enemy){
 const boss=e.def.isBoss
 const approach=smooth(Math.min(1,e.age/4))
 const d=(boss?36:34)+(1-approach)*4*e.def.speed
 const a=e.age*.64+e.track
 e.z=-d
 e.x=d*(e.track*.449+Math.sin(a)*(boss?.068:.035))
 e.y=7+d*(boss?.12:Math.abs(e.track)===1?.237:.352)+.52*Math.sin(1.6*a)
}

export function resetVolley(e:Enemy){
 e.attack=e.phase===2?rules.ragePeriod:rules.period
 e.weak=e.critical=false
 e.blades=0
}

// A normal seal breaks in one shot to its centre. Each hit strips two blades
// from the phoenix, so partially blocked volleys remain dangerous.
export function disrupt(e:Enemy){
 e.blades=Math.max(0,(e.blades??0)-(e.def.isBoss?2:rules.blades))
 if(!e.blades)resetVolley(e)
}

export function volley(e:Enemy,dt:number,spawn:(id:string)=>Enemy){
 orbit(e)
 if(e.def.isBoss){
  if(!e.phase&&e.hp<=e.maxHp*balance.boss.summonAt){
   e.phase=1
   for(const s of [-1,1]){
    const escort=spawn('cloud_fox')
    escort.track=s
    glide(escort)
   }
  }
  if(e.hp<=e.maxHp*balance.boss.rageAt)e.phase=2
 }
 e.attack-=dt
 if(e.attack<=rules.warning+1e-9&&!e.critical){
  e.critical=e.weak=true
  e.blades=e.def.isBoss?rules.bossBlades:rules.blades
 }
 if(e.attack>1e-9)return false
 const count=e.blades!
 for(let i=0;i<count;i++){
  const b=spawn('sky_blade')
  b.track=i-(count-1)*.5
  b.launch={x:e.x+b.track*2.9,y:e.y+(e.def.isBoss?3:1.4)+Math.abs(b.track)*.87,z:e.z+3}
  bladeFlight(b)
 }
 resetVolley(e)
 e.lastSurge=e.age
 return true
}

export function bladeFlight(e:Enemy){
 const p=e.launch!,t=Math.min(1,e.age/rules.flightTime)
 const depth=-p.z*(1-t)+6*t
 e.attack=Math.max(0,rules.flightTime-e.age)
 e.x=depth*(p.x/-p.z*(1-t)+e.track*.19*t)
 e.y=7+depth*((p.y-7)/-p.z*(1-t)+.05*t+.045*Math.sin(Math.PI*t))
 e.z=-depth
 return t>=1-1e-9
}
