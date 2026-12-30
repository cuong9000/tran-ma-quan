import type {Game,Enemy} from './game'
import type {Raider} from './breach'
import type {Art,Formation,Tower} from './command'
import {aimHeight} from './campaigns'
import {campAfter} from './pass'
import {TowerEffects} from './towerSkills'

export type Structure='tower'|'ward'
export type Site={kind:Structure,level:number,art:Art}
type Volley={age:number,x:number,y:number,z:number,uid?:number,threat?:Raider,side:number,tower:boolean,damage:number,site?:number,art?:Tower,level?:number,rail?:number}
export const flightTime=.4
export const towerPower=(level:number)=>level*18
export const wardPower=(level:number)=>level*24
export const siteCount=4
export const maxSiteLevel=3
export const buildBudget=(wave:number)=>campAfter(wave)?2*wave/3:0
const towerInterval=2

export class Garrison {
 // Outer left, inner left, inner right, outer right, looking out of the gate.
 sites:(Site|null)[]=Array(siteCount).fill(null)
 private levels(kind:Structure){
  let sum=0
  for(const s of this.sites)if(s?.kind===kind)sum+=s.level
  return sum
 }
 get tower(){return this.levels('tower')}
 get ward(){return this.levels('ward')}
 // Legacy preview hooks place a single fixture of each kind at the ends.
 set tower(level:number){this.sites[0]=level?{kind:'tower',level,art:'arrow'}:null}
 set ward(level:number){this.sites[3]=level?{kind:'ward',level,art:'ward'}:null}
 rank(art:Formation){
  let rank=0
  for(const s of this.sites)if(s?.kind==='ward'&&s.art===art)rank+=s.level
  return Math.min(maxSiteLevel,rank)
 }
 shield=0
 get maxShield(){
  return wardPower(this.rank('ward')+this.rank('blades'))+wardPower(this.rank('lotus'))*1.5
 }
 volleys:Volley[]=[]
 readonly effects=new TowerEffects()
 get fires(){return this.effects.fires}
 private refresh=0
 shieldAge=Infinity
 get shieldCharge(){return this.refresh?14-this.refresh:0}
 private bowWait=1
 private towerWait=Array<number>(siteCount).fill(.7)
 private claimed=Array<number|Raider|undefined>(siteCount).fill(undefined)
 private first=0
 private side=1
 orders(g:Game){
  if(!g.unified||g.cardBreak||g.state!=='intermission')return 0
  return Math.max(0,buildBudget(g.wave)-this.tower-this.ward)
 }
 build(g:Game,key:Structure,index?:number){
  if(!this.orders(g)||(key!=='tower'&&key!=='ward'))return false
  // Keep the original unindexed action for tests, replays and shortcuts.
  if(index===undefined){
   index=this.sites.findIndex(s=>s?.kind===key)
   if(index<0)index=key==='tower'?this.sites.indexOf(null):this.sites.lastIndexOf(null)
  }
  if(!Number.isInteger(index)||index<0||index>=siteCount)return false
  const site=this.sites[index]
  if(site){
   if(site.kind!==key||site.level>=maxSiteLevel)return false
   site.level++
  }else this.sites[index]={kind:key,level:1,art:key==='tower'?'arrow':'ward'}
  this.shield=this.maxShield
  return true
 }
 depart(enemies?:Enemy[]){
  this.shield=this.maxShield
  this.refresh=0
  this.shieldAge=Infinity
  this.volleys.length=0
  this.effects.reset()
  if(enemies)for(const e of enemies)e.towerBurn=e.slowed=undefined
  this.bowWait=1
  this.towerWait.fill(.7)
  this.claimed.fill(undefined)
  this.first=0
 }
 absorb(power:number){
  const blocked=Math.min(this.shield,power)
  this.shield-=blocked
  if(blocked&&!this.refresh)this.refresh=14
  return power-blocked
 }
 // The idle gunners can preview the same target without cancelling commands.
 target(g:Game,tower:boolean,commit=false,index?:number,local=false){
  let nearest=commit?g.command.focus(g):g.command.peekFocus(g)
  const avoid=tower&&commit
  if(avoid&&nearest&&this.claimed.includes(nearest.uid))nearest=undefined
  const attack=g.command.order==='attack'
  const threat=!attack&&!nearest?g.breach.target:undefined
  if(threat&&(!avoid||!this.claimed.includes(threat)))return threat
  let best=(attack?(tower?90:70):tower?65:35)**2
  if(!nearest)for(const e of g.enemies){
   if(e.hidden||e.reserve||e.launch||e.hp<=0||e.id==='sky_blade')continue
   if(local&&index!==undefined&&(index<2?e.x>0:e.x<0))continue
   if(avoid&&this.claimed.includes(e.uid))continue
   const d=e.x**2+e.z**2
   if(d<best){best=d;nearest=e}
  }
  return nearest
 }
 private shoot(g:Game,index?:number,local=false){
  const site=index===undefined?null:this.sites[index]
  const t=this.target(g,!!site,true,index,local)
  if(!t)return false
  if(index!==undefined)this.claimed[index]='uid' in t?t.uid:t
  else this.side*=-1
  const shot:Volley={age:0,x:t.x,y:t.y+('uid' in t?aimHeight(t):0),z:t.z,
   uid:'uid' in t?t.uid:undefined,threat:'uid' in t?undefined:t,
   side:index===undefined?this.side:index<2?-1:1,tower:!!site,damage:site?towerPower(site.level):9,
   site:index,art:site?.art as Tower|undefined,level:site?.level}
  if(shot.art==='arrow'&&shot.level===2){
   // One reservation and the normal rank-II damage budget, split between two rails.
   shot.damage/=2
   this.volleys.push({...shot,rail:-1},{...shot,rail:1})
  }else this.volleys.push(shot)
  return true
 }
 private fireTowers(g:Game,dt:number){
  let ready=false
  for(let i=0;i<siteCount;i++)if(this.sites[i]?.kind==='tower'&&(this.towerWait[i]-=dt)<=1e-8){
   this.claimed[i]=undefined
   ready=true
  }
  if(!ready)return
  // Assign local lanes first. Only then lend idle towers to the other wing.
  // A tower reserves its target UID for its entire 2 s cycle. Rotate the
  // opener so a lone boss can receive different equipped elemental effects.
  let next=-1
  for(let pass=0;pass<2;pass++)for(let k=0;k<siteCount;k++){
   const i=(this.first+k)%siteCount
   if(this.sites[i]?.kind!=='tower'||this.towerWait[i]>1e-8)continue
   if(this.shoot(g,i,pass===0)){
    this.towerWait[i]=towerInterval
    if(next<0)next=(i+1)%siteCount
   }
  }
  if(next>=0)this.first=next
  // Idle towers wake at least as soon as the next reservation expires.
  let retry=.25
  for(const t of this.towerWait)if(t>1e-8)retry=Math.min(retry,t)
  for(let i=0;i<siteCount;i++)if(this.towerWait[i]<=1e-8)this.towerWait[i]=retry
 }
 update(g:Game,dt:number,hit:(g:Game,e:Enemy,power:number)=>void){
  this.effects.update(g,dt,hit)
  if(g.state!=='combat')return
  this.shieldAge+=dt
  if(this.refresh>0&&(this.refresh-=dt)<=1e-8){
   this.refresh=0
   this.shieldAge=0
   this.shield=this.maxShield
  }
  if((this.bowWait-=dt)<=0)this.bowWait=this.shoot(g)?(g.command.order==='attack'?2.1:2.8):.25
  this.fireTowers(g,dt)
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
   if(v.tower&&(t||e))g.command.impact(g,hit,e,t,v.damage,v,v.art,v.level,v.site)
   else if(t)g.breach.damage(v.damage)
   else if(e)hit(g,e,v.damage)
   if(g.state!=='combat')return
  }
 }
}
