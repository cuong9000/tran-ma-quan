import {centre,type Blast} from './cannon'
import type {Enemy} from './game'
import balance from './balance.json'

export const impactAt=.55,shockDelay=.3,burnInterval=.6,burnTicks=6
export const fireRadius=12,shockRadius=16
export const fireSeconds=burnInterval*burnTicks
export const fieldEnd=impactAt+fireSeconds+.48

// Only the initial blast and the outer shock are mutually exclusive.
// Later ticks sample the live army, including units that just arrived.
export class MeteorField{
 readonly at:Blast
 readonly uid:number
 readonly radius:number
 readonly outer:number
 age=0
 pulse=0
 kills=0
 total=0
 private readonly struck=new Set<number>()
 get hits(){return this.struck.size}
 constructor(target:Enemy,mountain=false){
  this.at=centre(target)
  this.uid=target.uid
  // A 12-unit disc in the tight mountain columns could clear an entire
  // 120-kill objective. Keep the wide area on sea and in open sky.
  this.radius=mountain&&this.at.lane==='land'?6:fireRadius
  this.outer=this.radius*shockRadius/fireRadius
 }
 get next(){
  if(this.pulse===0)return impactAt
  if(this.pulse===1)return impactAt+shockDelay
  if(this.pulse>burnTicks+1)return Infinity
  return impactAt+burnInterval*(this.pulse-1)
 }
 get power(){
  if(this.pulse===0)return balance.meteorDamage
  return this.pulse===1?balance.meteorShock:balance.meteorBurn
 }
 covers(e:Enemy){
  const {x,y,z,lane}=this.at
  if(e.hidden||!e.hp||e.def.lane!==lane)return false
  const d2=(x-e.x)**2+(z-e.z)**2+(lane==='sky'?(y-e.y)**2:0)
  if(this.pulse===1)return d2>this.radius**2&&d2<=this.outer**2&&!this.struck.has(e.uid)
  return d2<=this.radius**2
 }
 record(uid:number,amount:number,kills:number){
  this.struck.add(uid)
  this.total+=amount
  this.kills+=kills
 }
}
