import {aimHeight,type Campaign} from './campaigns'
import {campAfter} from './pass'
import type {Game,Enemy} from './game'
import type {Raider} from './breach'
import {lifetime,recall,interval,windup,createGuardian,vitality,validVitality,pursue,retaliation,intercept,empowered,limitThreats,
 chooseTarget,canAim as eligible,type Guardian,type Vitality,type Departure} from './guardianCombat'
export {lifetime,recall,interval,windup}

export const summons={
 dragon:{name:'Thanh Long',cost:32,power:36,info:'Lôi kích lan sang 2 địch'},
 tiger:{name:'Bạch Hổ',cost:26,power:76,info:'Vồ một địch, ưu tiên trùm'},
 phoenix:{name:'Chu Tước',cost:30,power:32,info:'Lửa thiêu tối đa 5 địch'},
 turtle:{name:'Huyền Vũ',cost:22,power:18,info:'Giảm 40% sát thương thành'},
 immortal:{name:'Kiếm Tiên',cost:20,power:30,info:'Phi kiếm tìm 3 mục tiêu'}
} as const
export const summonsList=Object.keys(summons) as SummonId[]
export type SummonId=keyof typeof summons
export const orders={defend:'Giữ thành',attack:'Tiến công',focus:'Tập trung'}
export type Order=keyof typeof orders
export const towers={
 arrow:{name:'Linh Tiễn',cost:0,skills:['Bắn đơn','Bắn đôi','Bắn xuyên nhiều mục tiêu']},
 thunder:{name:'Lôi Điện',cost:32,skills:['Sét đơn mục tiêu','Sét lan','Thiên lôi diện rộng']},
 flame:{name:'Hỏa Diệm',cost:32,skills:['Cầu lửa','Thiêu đốt','Biển lửa']},
 ice:{name:'Băng Phong',cost:28,skills:['Làm chậm một mục tiêu','Làm chậm diện rộng','Đóng băng kẻ địch']}
} as const
export const formations={
 ward:{name:'Hộ Thành',cost:0,info:'Khiên hồi sau 14 giây'},
 blades:{name:'Kiếm Trận',cost:36,info:'Mỗi 14 giây đánh 6 địch'},
 lotus:{name:'Liên Hoa',cost:36,info:'Tăng 50% khiên, hồi máu thành'}
} as const
export type Tower=keyof typeof towers
export type Formation=keyof typeof formations
export type Art=Tower|Formation
export const arts={...towers,...formations}
export const soulRates:Record<Campaign,number>={mountain:1,coast:4,grove:3,heaven:4,abyss:3}
// Only the call already in progress at an old camp keeps its original timers.
const legacyLifetime=10,legacyRecall=16
type LastCall={id:SummonId,at:number,legacy?:true}
type Active=Guardian
export type CommandRecord={
 spent:number,unlocked:Art[],towerType:Tower,formation:Formation,order:'defend'|'attack',last?:LastCall
 vital?:Vitality|null
}
type Hit=(g:Game,e:Enemy,damage:number)=>void
type Point={x:number,y:number,z:number}
export type TowerImpact=Point&{age:number,art?:Tower,level?:number,radius?:number,splashes?:Point[]}
const isTower=(key:Art):key is Tower=>Object.hasOwn(towers,key)
const battleRates:Record<Campaign,number>={mountain:35,coast:120,grove:135,heaven:180,abyss:145}
const incomePerHundred=(zone:Campaign,paced:boolean)=>paced?battleRates[zone]:100*soulRates[zone]
export const soulIncome=(zone:Campaign,kills:number,paced=false)=>
 Math.floor(incomePerHundred(zone,paced)*kills/100)

// All purchases belong to a single campaign. Income is derived from the
// existing objective counter so old camps, retries and area kills agree.
export class Command {
 private spent=0
 private unlocked=new Set<Art>()
 private last?:LastCall
 private focusUid?:number
 private fieldReady=true
 private mitigation=0
 towerType:Tower='arrow'
 formation:Formation='ward'
 order:Order='defend'
 fieldAge=0
 readonly swordTargets:Point[]=[]
 towerImpacts:TowerImpact[]=[]
 get towerImpact(){return this.towerImpacts.at(-1)}
 set towerImpact(point:TowerImpact|undefined){this.towerImpacts=point?[point]:[]}
 active?:Active
 departure?:Departure
 cooldown=0
 get recallTime(){return this.last?.legacy?legacyRecall:recall}
 souls(g:Game){return g.unified?soulIncome(g.campaign,g.kills,!!g.battle)-this.spent:0}
 killsNeeded(g:Game,id:SummonId){
  // Invert total earnings, including fractional progress from previous kills.
  const required=Math.ceil((this.spent+summons[id].cost)*100/incomePerHundred(g.campaign,!!g.battle))
  return Math.max(0,required-g.kills)
 }
 learned(key:Art){return !arts[key].cost||this.unlocked.has(key)}
 attune(g:Game,key:Art,index?:number){
  if(!g.unified||g.state!=='intermission'||g.cardBreak||!campAfter(g.wave)||typeof key!=='string'||!Object.hasOwn(arts,key))return false
  const kind=isTower(key)?'tower':'ward'
  if(index===undefined)index=g.garrison.sites.findIndex(site=>site?.kind===kind)
  const site=g.garrison.sites[index]
  if(!Number.isInteger(index)||!site||site.kind!==kind)return false
  if(!this.learned(key)){
   const price=arts[key].cost
   if(this.souls(g)<price)return false
   this.spent+=price
   this.unlocked.add(key)
  }
  site.art=key
  if(isTower(key))this.towerType=key
  else{
   this.formation=key
   g.garrison.shield=g.garrison.maxShield
  }
  return true
 }
 issue(g:Game,order:Order,enemy?:Enemy){
  if(!g.unified||g.state!=='combat'||!Object.hasOwn(orders,order))return false
  if(order==='focus'&&(!enemy||!eligible(enemy)||!g.enemies.includes(enemy)))return false
  this.order=order
  if(this.active){
   limitThreats(this.active,order)
   this.active.targetUid=undefined;this.active.searchAt=0;this.active.aim=undefined
  }
  this.focusUid=order==='focus'?enemy!.uid:undefined
  return true
 }
 focusedOn(enemy:Enemy){
  return this.order==='focus'&&this.focusUid===enemy.uid
 }
 peekFocus(g:Game){
  if(this.order==='focus')return g.enemies.find(e=>this.focusedOn(e)&&eligible(e))
 }
 focus(g:Game){
  if(this.order!=='focus')return
  const e=this.peekFocus(g)
  if(!e){
   this.order='defend';this.focusUid=undefined
   if(this.active)limitThreats(this.active,this.order)
  }
  return e
 }
 // Pick by aim distance without retaining a pooled enemy object across frames.
 candidate(g:Game,score:(e:Enemy)=>number){
  let best=Infinity,target:Enemy|undefined
  for(const e of g.enemies)if(eligible(e)){
   const value=score(e)
   if(value<best){best=value;target=e}
  }
  return target
 }
 visibleBoss(g:Game,visible:(e:Enemy)=>boolean){
  return g.enemies.find(e=>e.def.isBoss&&eligible(e)&&visible(e))
 }
 intercept(e:Enemy,dt:number){
  return !!this.active&&intercept(this.active,e,dt)
 }
 private finish(g:Game,reason:Departure['reason']){
  const ally=this.active!
  if(reason==='expired')ally.age=ally.duration
  ally.aim=undefined
  ally.threats.length=0
  this.departure={at:g.run.seconds,ally,reason}
  const ending=reason==='fallen'?' đã bị hạ':reason==='expired'?' đã hết thời gian trợ chiến':' đã được thu hồi'
  g.announce(summons[ally.id].name+ending)
  this.active=undefined
  this.mitigation=0
 }
 withdraw(g:Game){
  if(!this.active||g.state!=='combat'||!g.unified)return false
  this.finish(g,'recalled')
  return true
 }
 summon(g:Game,id:SummonId){
  if(!g.unified||g.state!=='combat'||g.musterLeft>0||!Object.hasOwn(summons,id)||this.cooldown>0)return false
  const cost=summons[id].cost
  if(this.souls(g)<cost)return false
  this.spent+=cost
  this.last={id,at:g.run.seconds}
  this.cooldown=recall
  this.mitigation=0
  this.departure=undefined
  this.active=createGuardian(id,0,g.campaign)
  return true
 }
 protect(amount:number){
  if(amount<=0||this.active?.id!=='turtle')return amount
  this.mitigation+=amount*.4
  const blocked=Math.min(amount,Math.floor(this.mitigation+1e-8))
  if(blocked>0)this.active.blockedAt=this.active.age
  this.mitigation-=blocked
  return amount-blocked
 }
 depart(){
  if(this.active){
   this.active.targetUid=undefined;this.active.searchAt=0;this.active.aim=undefined
   this.active.threats.length=0
  }
  this.fieldReady=true
  this.fieldAge=0
  this.swordTargets.length=0
  this.towerImpacts.length=0
  if(this.order==='focus'){this.order='defend';this.focusUid=undefined}
 }
 // Checkpoints only store durable choices. Target UIDs never survive a camp.
 record():CommandRecord|undefined{
  if(!this.spent&&this.order!=='attack')return
  return {spent:this.spent,order:this.order==='attack'?'attack':'defend',towerType:this.towerType,
   formation:this.formation,unlocked:[...this.unlocked],...(this.last?{last:{...this.last},vital:this.active?vitality(this.active):null}:{})}
 }
 restore(record:CommandRecord,seconds:number,zone:Campaign='mountain'){
  this.spent=record.spent
  this.order=record.order
  this.unlocked=new Set(record.unlocked)
  this.towerType=record.towerType
  this.formation=record.formation
  this.active=this.departure=undefined
  this.last=undefined;this.cooldown=0;this.mitigation=0
  if(record.last){
   const age=seconds-record.last.at
   // P36 and earlier have no vitality field. P37 uses null for a departed
   // guardian. Persist the old clock even if the player saves again at camp.
   const legacy=record.vital===undefined||record.last.legacy
   const duration=legacy?legacyLifetime:lifetime
   const left=(legacy?legacyRecall:recall)-age
   if(left<1e-8)return
   this.last=legacy?{...record.last,legacy:true}:{...record.last}
   this.cooldown=left
   if(age<duration-1e-8&&record.vital!==null){
    const ally=createGuardian(record.last.id,age,zone)
    ally.duration=duration
    if(record.vital)Object.assign(ally,vitality(record.vital))
    this.active=ally
   }
  }
 }
 // Select the group before the first lethal hit swaps the enemy pool.
 private area(g:Game,hit:Hit,p:Point,origin:Enemy|undefined,power:number,count:number,radius:number,direct=power,splashes?:Point[]){
  const targets:Enemy[]=[]
  const distances:number[]=[]
  for(const e of g.enemies){
   if(e===origin||!eligible(e))continue
   const r=(e.x-p.x)**2+(e.y+aimHeight(e)-p.y)**2+(e.z-p.z)**2
   if(r>radius*radius)continue
   let n=0
   while(n<distances.length&&distances[n]<=r)n++
   if(n<count){
    targets.splice(n,0,e);distances.splice(n,0,r)
    if(targets.length>count){targets.pop();distances.pop()}
   }
  }
  if(origin&&direct)hit(g,origin,direct)
  for(const e of targets){
   if(g.state!=='combat')break
   // Freeze the impact point before a lethal hit returns this enemy to
   // the pool. These short-lived coordinates never enter a checkpoint.
   splashes?.push({x:e.x,y:e.y+aimHeight(e),z:e.z})
   hit(g,e,power)
  }
 }
 impact(g:Game,hit:Hit,e:Enemy|undefined,threat:Raider|undefined,damage:number,p:Point,kind=this.towerType,level?:number,site?:number){
  if(level)return g.garrison.effects.impact(g,hit,e,threat,damage,p,kind,level,site)
  // Old replay events carry only an element, without a site or rank.
  if(kind==='ice'){
   if(e)e.frozen=Math.max(e.frozen,e.def.isBoss?.42:1.2)
   if(threat)threat.frozen=Math.max(threat.frozen,1.2)
  }
  if(kind!=='arrow')this.towerImpacts.push({x:p.x,y:p.y,z:p.z,age:0,art:kind})
  if(threat)g.breach.damage(damage)
  if(kind==='thunder')this.area(g,hit,p,e,Math.round(damage*.65),2,24,damage)
  else if(kind==='flame')this.area(g,hit,p,e,Math.round(damage*.5),4,9,damage)
  else if(e)hit(g,e,damage)
 }
 private acquire(g:Game,s:Active){
  const target=this.focus(g)
  const breach=!target&&this.order==='defend'?g.breach.target:undefined
  const enemy=breach?undefined:target??chooseTarget(g,s,this.order)
  s.targetUid=enemy?.uid
  s.target=breach?'Địch áp thành':enemy?.def.name
  const p=breach??enemy
  if(!p){s.aim=undefined;return}
  const aim=s.aim??={x:0,y:0,z:0}
  aim.x=p.x;aim.y=p.y+(enemy?aimHeight(enemy):0);aim.z=p.z
  return enemy
 }
 private strike(g:Game,s:Active,hit:Hit){
  const power=summons[s.id].power
  // Track through the wind-up, but always recheck eligibility at contact.
  // Store only coordinates, since lethal hits recycle the enemy immediately.
  const enemy=this.acquire(g,s)
  if(!s.aim)return
  const breach=!enemy
  s.x=s.aim.x;s.y=s.aim.y;s.z=s.aim.z
  s.aim=undefined
  s.pulse=0
  if(breach)g.breach.damage(power)
  if(s.splashes)s.splashes.length=0
  else s.splashes=[]
  if(s.id==='dragon')this.area(g,hit,s,enemy,power,2,24,power,s.splashes)
  else if(s.id==='phoenix')this.area(g,hit,s,enemy,power,4,12,power,s.splashes)
  else if(s.id==='immortal')this.area(g,hit,s,enemy,power,2,Infinity,power,s.splashes)
  else if(enemy){
   const drain=s.id==='tiger'&&empowered(s)?Math.round(Math.min(enemy.hp,power)*.65):0
   hit(g,enemy,power)
   if(drain)s.hp=Math.min(s.maxHp,s.hp+drain)
  }
 }
 update(g:Game,dt:number,hit:Hit){
  if(this.departure&&g.run.seconds-this.departure.at>2.2)this.departure=undefined
  if(this.order==='focus')this.focus(g)
  for(let i=this.towerImpacts.length-1;i>=0;i--){
   if((this.towerImpacts[i].age+=dt)>.85)this.towerImpacts.splice(i,1)
  }
  if(this.last){
   const age=g.run.seconds-this.last.at
   this.cooldown=Math.max(0,this.recallTime-age)
   if(this.cooldown<1e-8){this.cooldown=0;this.last=undefined}
   const s=this.active
   if(s&&age>=s.duration-1e-8)this.finish(g,'expired')
   else if(s){
    s.age=age;s.pulse=Math.min(99,s.pulse+dt)
    const target=this.focus(g)??(this.order==='attack'?chooseTarget(g,s,this.order):undefined)
    pursue(g,s,this.order,target,dt)
    retaliation(g,s,dt,this.order,hit)
    if(g.state!=='combat')return
    if(!s.hp)this.finish(g,'fallen')
    else if(age+1e-8>=s.nextStrike){
     s.strikes++
     s.nextStrike+=s.id==='tiger'&&empowered(s)?.86:interval
     this.strike(g,s,hit)
     s.searchAt=0
     if(g.state!=='combat')return
    }else if(s.nextStrike-age<.55)this.acquire(g,s)
   }
  }
  if(g.garrison.ward){
   this.fieldAge+=dt
   if(this.fieldReady||this.fieldAge>=14-1e-8){
    this.fieldAge=0;this.fieldReady=false
    const lotus=g.garrison.rank('lotus'),blades=g.garrison.rank('blades')
    if(lotus)g.hp=Math.min(g.maxHp,g.hp+12*lotus)
    this.swordTargets.length=0
    if(blades)this.area(g,hit,{x:0,y:4,z:0},undefined,22*blades,6,80,22*blades,this.swordTargets)
   }
  }
 }
}

export function validCommand(r:CommandRecord,earned:number,seconds:number,fort?:{tower:number,ward:number}){
 if(!r||!Number.isSafeInteger(r.spent)||r.spent<0||r.spent>earned||
  !['attack','defend'].includes(r.order)||!Array.isArray(r.unlocked)||r.unlocked.length>5||
  new Set(r.unlocked).size!==r.unlocked.length||typeof r.towerType!=='string'||typeof r.formation!=='string'||
  !Object.hasOwn(towers,r.towerType)||!Object.hasOwn(formations,r.formation))return false
 let cost=0
 for(const key of r.unlocked){
  if(typeof key!=='string'||!Object.hasOwn(arts,key)||!arts[key].cost||!(isTower(key)?fort?.tower:fort?.ward))return false
  cost+=arts[key].cost
 }
 if(r.towerType!=='arrow'&&!r.unlocked.includes(r.towerType)||r.formation!=='ward'&&!r.unlocked.includes(r.formation))return false
 if(r.last!==undefined){
  if(!r.last||typeof r.last.id!=='string'||!Object.hasOwn(summons,r.last.id)||!Number.isFinite(r.last.at)||r.last.at<0||r.last.at>seconds)return false
  if(r.last.legacy!==undefined&&r.last.legacy!==true)return false
  cost+=summons[r.last.id].cost
  const age=seconds-r.last.at
  if(r.vital!==undefined&&r.vital!==null&&(!validVitality(r.vital,r.last.id,age)||age>=(r.last.legacy?legacyLifetime:lifetime)))return false
 }else if(r.vital!==undefined)return false
 return cost<=r.spent
}
