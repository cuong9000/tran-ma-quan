import type {Game,Enemy} from './game'
import type {Raider} from './breach'
import {aimHeight} from './campaigns'

export type Structure='tower'|'ward'
type Volley={age:number,x:number,y:number,z:number,uid?:number,threat?:Raider,side:number,tower:boolean,damage:number}
export const flightTime=.4
export const towerPower=(level:number)=>level*18
export const wardPower=(level:number)=>level*24

export class Garrison {
 tower=0
 ward=0
 shield=0
 private lotus=false
 get maxShield(){return wardPower(this.ward)*(this.lotus?1.5:1)}
 volleys:Volley[]=[]
 private refresh=0
 private bowWait=1
 private towerWait=.7
 private side=1
 private towerSide=-1
 orders(g:Game){
  if(!g.unified||g.cardBreak||g.state!=='intermission'||![3,6,9].includes(g.wave))return 0
  return Math.max(0,g.wave/3-this.tower-this.ward)
 }
 build(g:Game,key:Structure){
  if(!this.orders(g))return false
  this[key]++
  this.shield=wardPower(this.ward)
  return true
 }
 depart(lotus=false){
  this.lotus=lotus
  this.shield=this.maxShield
  this.refresh=0
  this.volleys.length=0
  this.bowWait=1
  this.towerWait=.7
 }
 absorb(power:number){
  const blocked=Math.min(this.shield,power)
  this.shield-=blocked
  if(blocked&&!this.refresh)this.refresh=14
  return power-blocked
 }
 // The idle gunners can preview the same target without cancelling commands.
 target(g:Game,tower:boolean,commit=false){
  let nearest=commit?g.command.focus(g):g.command.peekFocus(g)
  const attack=g.command.order==='attack'
  const threat=!attack&&!nearest?g.breach.target:undefined
  let best=(attack?(tower?90:70):tower?65:35)**2
  if(!threat&&!nearest)for(const e of g.enemies){
   if(e.hidden||e.reserve||e.launch||e.hp<=0||e.id==='sky_blade')continue
   const d=e.x**2+e.z**2
   if(d<best){best=d;nearest=e}
  }
  return threat??nearest
 }
 private shoot(g:Game,tower:boolean){
  const t=this.target(g,tower,true)
  if(!t)return false
  if(tower)this.towerSide*=-1
  else this.side*=-1
  this.volleys.push({age:0,x:t.x,y:t.y+('uid' in t?aimHeight(t):0),z:t.z,
   uid:'uid' in t?t.uid:undefined,threat:'uid' in t?undefined:t,
   side:tower?this.towerSide:this.side,tower,damage:tower?towerPower(this.tower):9})
  return true
 }
 update(g:Game,dt:number,hit:(g:Game,e:Enemy,power:number)=>void){
  if(this.refresh>0&&(this.refresh-=dt)<=1e-8){
   this.refresh=0
   this.shield=this.maxShield
  }
  if((this.bowWait-=dt)<=0)this.bowWait=this.shoot(g,false)?(g.command.order==='attack'?2.1:2.8):.25
  if(this.tower&&(this.towerWait-=dt)<=0)this.towerWait=this.shoot(g,true)?2:.25
  for(let i=this.volleys.length-1;i>=0;i--){
   const v=this.volleys[i]
   v.age+=dt
   // UIDs protect airborne shots from a pooled enemy being reused.
   const e=v.uid===undefined?undefined:g.enemies.find(e=>e.uid===v.uid&&!e.hidden)
   const t=v.threat===g.breach.target?v.threat:undefined
   if(e||t){
    const dest=(t??e)!
    v.x=dest.x;v.y=dest.y+(e?aimHeight(e):0);v.z=dest.z
   }
   if(v.age<flightTime-1e-8)continue
   this.volleys.splice(i,1)
   if(v.tower&&(t||e))g.command.impact(g,hit,e,t,v.damage,v)
   else if(t)g.breach.damage(v.damage)
   else if(e)hit(g,e,v.damage)
   if(g.state!=='combat')return
  }
 }
}
