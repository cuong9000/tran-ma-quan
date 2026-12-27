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
 volleys:Volley[]=[]
 private refresh=0
 private bowWait=1
 private towerWait=.7
 private side=1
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
 depart(){
  this.shield=wardPower(this.ward)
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
 private shoot(g:Game,tower:boolean){
  const threat=g.breach.target
  let nearest:Enemy|undefined
  let best=(tower?65:35)**2
  if(!threat)for(const e of g.enemies){
   if(e.hidden||e.reserve||e.launch||e.hp<=0||e.id==='sky_blade')continue
   const d=e.x**2+e.z**2
   if(d<best){best=d;nearest=e}
  }
  const t=threat??nearest
  if(!t)return false
  if(!tower)this.side*=-1
  this.volleys.push({age:0,x:t.x,y:t.y+(nearest?aimHeight(nearest):0),z:t.z,uid:nearest?.uid,threat,
   side:tower?1:this.side,tower,damage:tower?towerPower(this.tower):9})
  return true
 }
 update(g:Game,dt:number,hit:(g:Game,e:Enemy,power:number)=>void){
  if(this.refresh>0&&(this.refresh-=dt)<=1e-8){
   this.refresh=0
   this.shield=wardPower(this.ward)
  }
  if((this.bowWait-=dt)<=0)this.bowWait=this.shoot(g,false)?2.8:.25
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
   if(t)g.breach.damage(v.damage)
   if(e)hit(g,e,v.damage)
   if(g.state!=='combat')return
  }
 }
}
