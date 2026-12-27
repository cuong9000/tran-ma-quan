import {aimHeight,type Campaign} from './campaigns'
import type {Game,Enemy} from './game'
import type {Raider} from './breach'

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
 arrow:{name:'Linh Tiễn',cost:0,info:'Tên thường · 65 m'},
 thunder:{name:'Lôi Điện',cost:32,info:'Lan 65% sang 2 địch'},
 flame:{name:'Hỏa Diệm',cost:32,info:'Nổ 9 m · 50% lên 4 địch'},
 ice:{name:'Băng Phong',cost:28,info:'Đóng băng 1,2 giây'}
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
export const lifetime=10,recall=16
export const windup=.65,interval=1.45
type LastCall={id:SummonId,at:number}
type Active={id:SummonId,duration:number,age:number,x:number,y:number,z:number,pulse:number,strikes:number,splashes?:Point[]}
export type CommandRecord={
 spent:number,unlocked:Art[],towerType:Tower,formation:Formation,order:'defend'|'attack',last?:LastCall
}
type Hit=(g:Game,e:Enemy,damage:number)=>void
type Point={x:number,y:number,z:number}
const isTower=(key:Art):key is Tower=>Object.hasOwn(towers,key)
const eligible=(e:Enemy)=>e.hp>0&&!e.hidden&&!e.reserve&&!e.launch&&e.id!=='naval_shell'&&e.id!=='sky_blade'&&e.id!=='firestone'
const distance=(e:Enemy)=>e.x*e.x+e.z*e.z
export const soulIncome=(zone:Campaign,kills:number)=>soulRates[zone]*kills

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
 towerImpact?:Point&{age:number}
 active?:Active
 cooldown=0
 souls(g:Game){return g.unified?soulIncome(g.campaign,g.kills)-this.spent:0}
 learned(key:Art){return !arts[key].cost||this.unlocked.has(key)}
 attune(g:Game,key:Art){
  if(!g.unified||g.state!=='intermission'||g.cardBreak||![3,6,9].includes(g.wave)||!Object.hasOwn(arts,key))return false
  if(!(isTower(key)?g.garrison.tower:g.garrison.ward))return false
  if(!this.learned(key)){
   const price=arts[key].cost
   if(this.souls(g)<price)return false
   this.spent+=price
   this.unlocked.add(key)
  }
  if(isTower(key))this.towerType=key
  else this.formation=key
  return true
 }
 issue(g:Game,order:Order,enemy?:Enemy){
  if(!g.unified||g.state!=='combat'||!Object.hasOwn(orders,order))return false
  if(order==='focus'&&(!enemy||!eligible(enemy)||!g.enemies.includes(enemy)))return false
  this.order=order
  this.focusUid=order==='focus'?enemy!.uid:undefined
  return true
 }
 focus(g:Game){
  if(this.order!=='focus')return
  const e=g.enemies.find(e=>e.uid===this.focusUid&&eligible(e))
  if(!e){this.order='defend';this.focusUid=undefined}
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
 private begin(id:SummonId,age:number){
  this.active={id,duration:lifetime,age,x:0,y:3,z:-28,pulse:99,
   strikes:age<windup?0:1+Math.floor((age-windup+1e-8)/interval)}
 }
 summon(g:Game,id:SummonId){
  if(!g.unified||g.state!=='combat'||g.musterLeft>0||!Object.hasOwn(summons,id)||this.cooldown>0)return false
  const cost=summons[id].cost
  if(this.souls(g)<cost)return false
  this.spent+=cost
  this.last={id,at:g.run.seconds}
  this.cooldown=recall
  this.mitigation=0
  this.begin(id,0)
  return true
 }
 protect(amount:number){
  if(amount<=0||this.active?.id!=='turtle')return amount
  this.mitigation+=amount*.4
  const blocked=Math.min(amount,Math.floor(this.mitigation+1e-8))
  this.mitigation-=blocked
  return amount-blocked
 }
 depart(){
  this.fieldReady=true
  this.fieldAge=0
  this.towerImpact=undefined
  if(this.order==='focus'){this.order='defend';this.focusUid=undefined}
 }
 // Checkpoints only store durable choices. Target UIDs never survive a camp.
 record():CommandRecord|undefined{
  if(!this.spent&&this.order!=='attack')return
  return {spent:this.spent,order:this.order==='attack'?'attack':'defend',towerType:this.towerType,
   formation:this.formation,unlocked:[...this.unlocked],...(this.last?{last:{...this.last}}:{})}
 }
 restore(record:CommandRecord,seconds:number){
  this.spent=record.spent
  this.order=record.order
  this.unlocked=new Set(record.unlocked)
  this.towerType=record.towerType
  this.formation=record.formation
  if(record.last){
   const age=seconds-record.last.at
   this.last={...record.last}
   this.cooldown=Math.max(0,recall-age)
   if(age<lifetime)this.begin(record.last.id,age)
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
 impact(g:Game,hit:Hit,e:Enemy|undefined,threat:Raider|undefined,damage:number,p:Point){
  const kind=this.towerType
  if(kind==='ice'){
   if(e)e.frozen=Math.max(e.frozen,e.def.isBoss?.42:1.2)
   if(threat)threat.frozen=Math.max(threat.frozen,1.2)
  }
  if(kind!=='arrow')this.towerImpact={x:p.x,y:p.y,z:p.z,age:0}
  if(threat)g.breach.damage(damage)
  if(kind==='thunder')this.area(g,hit,p,e,Math.round(damage*.65),2,24,damage)
  else if(kind==='flame')this.area(g,hit,p,e,Math.round(damage*.5),4,9,damage)
  else if(e)hit(g,e,damage)
 }
 private strike(g:Game,s:Active,hit:Hit){
  const power=summons[s.id].power
  const target=this.focus(g)
  const breach=!target&&this.order==='defend'?g.breach.target:undefined
  const enemy=breach?undefined:target??this.candidate(g,e=>distance(e)-
   (s.id==='tiger'&&e.def.isBoss?1e6:e.critical?900:0))
  const p=breach??enemy
  if(!p)return
  s.x=p.x;s.y=p.y+(enemy?aimHeight(enemy):0);s.z=p.z
  s.pulse=0
  if(breach)g.breach.damage(power)
  if(s.splashes)s.splashes.length=0
  else s.splashes=[]
  if(s.id==='dragon')this.area(g,hit,s,enemy,power,2,24,power,s.splashes)
  else if(s.id==='phoenix')this.area(g,hit,s,enemy,power,4,12,power,s.splashes)
  else if(s.id==='immortal')this.area(g,hit,s,enemy,power,2,Infinity,power,s.splashes)
  else if(enemy)hit(g,enemy,power)
 }
 update(g:Game,dt:number,hit:Hit){
  if(this.order==='focus')this.focus(g)
  if(this.towerImpact&&(this.towerImpact.age+=dt)>.85)this.towerImpact=undefined
  if(this.last){
   const age=g.run.seconds-this.last.at
   this.cooldown=Math.max(0,recall-age)
   if(this.cooldown<1e-8){this.cooldown=0;this.last=undefined}
   const s=this.active
   if(age>=lifetime-1e-8)this.active=undefined
   else if(s){
    s.age=age;s.pulse=Math.min(99,s.pulse+dt)
    if(age+1e-8>=windup+s.strikes*interval){
     s.strikes++
     this.strike(g,s,hit)
     if(g.state!=='combat')return
    }
   }
  }
  if(g.garrison.ward){
   this.fieldAge+=dt
   if(this.fieldReady||this.fieldAge>=14-1e-8){
    this.fieldAge=0;this.fieldReady=false
    const rank=g.garrison.ward
    if(this.formation==='lotus')g.hp=Math.min(g.maxHp,g.hp+12*rank)
    if(this.formation==='blades')this.area(g,hit,{x:0,y:4,z:0},undefined,22*rank,6,80)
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
  cost+=summons[r.last.id].cost
 }
 return cost<=r.spent
}
