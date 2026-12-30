import {aimHeight,type Campaign} from './campaigns'
import {guardianSpawn,guardianStations} from './guardianFormation'
import type {Enemy,Game} from './game'
import type {Order,SummonId} from './command'

export const lifetime=30,recall=45,windup=.65,interval=1.45
export const survivalThreshold=30
export const traits={
 dragon:{hp:1800,armor:20,skill:'Lôi Đình Hộ Thể',detail:'Khiên 720 HP trong 6 giây'},
 tiger:{hp:2500,armor:30,skill:'Cuồng Nộ',detail:'Đánh nhanh, hút máu trong 7 giây'},
 phoenix:{hp:1400,armor:10,skill:'Niết Bàn',detail:'Hồi sinh một lần với 35% HP'},
 turtle:{hp:4500,armor:50,skill:'Kim Cang Bất Hoại',detail:'Chặn thêm 80% sát thương trong 5 giây'},
 immortal:{hp:1600,armor:15,skill:'Vạn Kiếm Quy Tông',detail:'Phản kích tối đa 8 mục tiêu'}
} as const
export type Point={x:number,y:number,z:number}
export type Hit=(g:Game,e:Enemy,damage:number)=>void
export type Vitality={
 hp:number,skillAt:number,shield:number,nextStrike:number,strikes:number,dodge:number,blinkAt:number
}
type Threat=Point&{uid:number,left:number,period:number,kind:'melee'|'shot'|'boss'|'air',damage:number}
export type Guardian=Vitality&Point&{
 id:SummonId,duration:number,age:number,pulse:number,splashes?:Point[],aim?:Point,blockedAt?:number
 maxHp:number,position:Point,threats:Threat[],scan:number,hurtAt:number,loss:number,source?:Point,
 target?:string,evadedAt:number,targetUid?:number,searchAt:number,counter?:Point[]
}
export type Departure={ally:Guardian,at:number,reason:'fallen'|'expired'|'recalled'}
export function createGuardian(id:SummonId,age=0,zone:Campaign='mountain'):Guardian{
 const maxHp=traits[id].hp
 const strikes=age<windup?0:1+Math.floor((age-windup+1e-8)/interval)
 return {id,age,duration:lifetime,hp:maxHp,maxHp,skillAt:-1,blinkAt:-10,evadedAt:-10,searchAt:0,
  shield:0,strikes,nextStrike:windup+strikes*interval,dodge:0,pulse:99,x:0,y:3,z:-28,
  position:guardianSpawn(zone,id,age),threats:[],scan:0,hurtAt:-10,loss:0}
}
export function vitality({hp,skillAt,shield,nextStrike,strikes,dodge,blinkAt}:Vitality):Vitality{
 return {hp,skillAt,shield,nextStrike,strikes,dodge,blinkAt}
}
export function validVitality(v:Vitality,id:SummonId,age:number){
 return !!v&&typeof v==='object'&&Number.isSafeInteger(v.hp)&&v.hp>0&&v.hp<=traits[id].hp&&
  Number.isFinite(v.skillAt)&&(v.skillAt===-1||v.skillAt>=0&&v.skillAt<=age+1e-6)&&
  Number.isSafeInteger(v.shield)&&v.shield>=0&&v.shield<=(id==='dragon'&&v.skillAt>=0?720:0)&&
  Number.isSafeInteger(v.strikes)&&v.strikes>=0&&v.strikes<=40&&
  Number.isFinite(v.nextStrike)&&v.nextStrike>=age-.05&&v.nextStrike<=age+interval+.05&&
  Number.isSafeInteger(v.dodge)&&v.dodge>=0&&v.dodge<=300&&
  Number.isFinite(v.blinkAt)&&v.blinkAt>=-10&&v.blinkAt<=age+1e-6
}
export const skillDuration={tiger:7,dragon:6,turtle:5,phoenix:1.5,immortal:1.5}
export const empowered=(s:Guardian)=>s.skillAt>=0&&s.age-s.skillAt<skillDuration[s.id]&&(s.id!=='dragon'||s.shield>0)
const flight=(s:Guardian)=>s.id==='dragon'||s.id==='phoenix'
const clamp=(x:number,min:number,max:number)=>Math.min(max,Math.max(min,x))
const sq=(x:number)=>x*x
const distance=(a:Point,b:Point)=>sq(a.x-b.x)+sq(a.z-b.z)

// A single UID drives movement, the wind-up and contact. A growing wave
// should not force a full pairwise search for an area attack every frame.
export const canAim=(e:Enemy)=>e.hp>0&&!e.hidden&&!e.reserve&&!e.launch&&
 e.id!=='naval_shell'&&e.id!=='sky_blade'&&e.id!=='firestone'
export function chooseTarget(g:Game,s:Guardian,order:Order){
 const current=s.targetUid===undefined?undefined:g.enemies.find(e=>e.uid===s.targetUid&&canAim(e))
 if(current&&(s.age<s.searchAt||s.aim))return current
 if(s.targetUid===undefined&&s.age<s.searchAt)return
 const attack=order==='attack',area=s.id==='phoenix'||s.id==='dragon'
 const shortlist:Enemy[]=[],scores:number[]=[]
 let best:Enemy|undefined,rank=Infinity
 for(const e of g.enemies){
  if(!canAim(e))continue
  const gate=sq(e.x)+sq(e.z)
  let score=gate-(e.critical?900:0)-(current===e?165:0)
  if(attack)score-=e.def.isBoss?1e6:e.miniBoss?1e5:e.def.lane==='sky'?1500:0
  if(s.id==='tiger'&&e.def.isBoss)score-=1e6
  if(s.id==='turtle')score+=distance(e,s.position)*.35-(s.threats.some(a=>a.uid===e.uid)?580:0)
  if(s.id==='immortal'&&e.hp<=30)score-=750
  if(s.id==='dragon'&&e.def.lane==='sky')score-=540
  if(score<rank){best=e;rank=score}
  if(!area||shortlist.length===6&&score>=scores[5])continue
  let i=shortlist.length
  while(i&&score<scores[i-1])i--
  shortlist.splice(i,0,e);scores.splice(i,0,score)
  if(shortlist.length>6){shortlist.pop();scores.pop()}
 }
 if(area){
  const fire=s.id==='phoenix',limit=fire?4:2,radius=fire?12:24
  for(let i=0;i<shortlist.length;i++){
   const e=shortlist[i],y=e.y+aimHeight(e)
   let links=0
   for(const v of g.enemies){
    if(e===v||!canAim(v)||distance(e,v)+sq(y-v.y-aimHeight(v))>radius*radius)continue
    if(++links===limit)break
   }
   const score=scores[i]-links*(fire?430:310)
   if(score<rank){best=e;rank=score}
  }
 }
 s.targetUid=best?.uid
 s.searchAt=s.age+(best ? .28 : .12)
 return best
}

// A world-space patrol shared by the renderer and target selection. Guard
// stays near the gate. Advance follows the front; focus tracks a specific UID.
export function pursue(g:Game,s:Guardian,order:Order,enemy:Enemy|undefined,dt:number){
 const side=s.id==='immortal'||s.id==='phoenix'?1:-1,guard=order==='defend'
 const p=s.position,t=s.age,fly=flight(s),blink=t-s.blinkAt
 const station=guardianStations[g.campaign][s.id]
 const depth=guard?station.depth:clamp(enemy?-enemy.z-3:33,16,49)
 let x=guard?station.x:side*10,z=-depth
 if(enemy&&!guard)x=clamp(enemy.x+side*(s.id==='tiger'?3.2:7),-depth*.51,depth*.51)
 if(fly){
  const orbit=guard?station.orbit:1
  x+=3.6*orbit*Math.sin(t*1.36);z+=2.6*orbit*Math.cos(t*1.36)
 }
 if(s.id==='immortal'&&blink<1.9){x=depth*.54;z=-depth-6}
 const y=station.y
 const velocity=blink<.16?85:fly?15:s.id==='turtle'?6:13
 const step=Math.min(1,velocity*dt/Math.max(.01,Math.hypot(x-p.x,y-p.y,z-p.z)))
 p.x+=(x-p.x)*step;p.z+=(z-p.z)*step;p.y+=(y-p.y)*step
}
function role(e:Enemy):Threat['kind']|undefined{
 if(e.hp<=0||e.hidden||e.reserve||e.launch||e.arrival||e.toss||e.landing||e.frozen>0||
    e.id==='naval_shell'||e.id==='sky_blade'||e.id==='firestone')return
 if(e.def.isBoss||e.miniBoss)return 'boss'
 if(e.id==='catapult'||e.id==='siege_ram'||e.id==='transport_ship')return
 if(e.id==='archer'||e.id==='abyss_ward'||e.id==='venom_bloom'||e.id==='sword_circle'||e.id==='light_warship')return 'shot'
 return e.def.lane==='sky'?'air':'melee'
}
function range(s:Guardian,kind:Threat['kind']){
 return kind==='boss'?67:kind==='shot'?51:kind==='air'?34:s.id==='turtle'?17:11
}
// Reserve a limited number of opponents. A reserved ordinary unit spends
// its attack on the ally instead of also damaging the gate in the same tick.
export function intercept(s:Guardian,e:Enemy,dt:number){
 if(s.age+dt>=s.duration||!s.threats.length)return false
 const a=s.threats.find(t=>t.uid===e.uid)
 if(!a||a.kind==='boss'||!role(e))return false
 if(a.kind==='melee'||a.kind==='air'){
  const p=s.position,dx=p.x-e.x,dz=p.z-e.z,r=Math.hypot(dx,dz)
  const step=Math.min(Math.max(0,r-3.1),dt*(a.kind==='air'?17:Math.max(6,e.def.speed)))/Math.max(.01,r)
  e.x+=dx*step;e.z+=dz*step
  if(a.kind==='air')e.y+=(p.y-e.y)*Math.min(1,dt*4)
 }
 return true
}
export function limitThreats(s:Guardian,order:Order){
 // A mobile swordsman can peel fewer enemies off the wall than a tank.
 const cap=s.id==='turtle'?6:order==='defend'||s.id==='immortal'?3:4
 if(s.threats.length>cap)s.threats.length=cap
 return cap
}
function recruit(g:Game,s:Guardian,order:Order){
 const cap=limitThreats(s,order)
 while(s.threats.length<cap){
  let best:Enemy|undefined,score=Infinity,kind:Threat['kind']='melee'
  for(const e of g.enemies){
   const k=role(e)
   if(!k||flight(s)&&k==='melee'||s.threats.some(a=>a.uid===e.uid))continue
   const dist=distance(e,s.position)
   if(dist>sq(range(s,k)))continue
   const rank=dist-(k==='boss'?5000:k==='melee'?70:0)
   if(rank>=score)continue
   score=rank;best=e;kind=k
  }
  if(!best)break
  const boss=kind==='boss'
  const period=boss?2.65:kind==='melee'?1.53:kind==='air'?1.84:2.08
  const damage=Math.round((boss?365:kind==='melee'?64:87)*
   (1+.045*(g.wave-1))+(best.rallied?35:0)+Math.min(90,best.def.fortressDamage*1.6))
  s.threats.push({uid:best.uid,x:best.x,y:best.y+aimHeight(best),z:best.z,
   kind,damage,period,left:.59+s.threats.length*.173})
 }
}
export function wound(s:Guardian,amount:number){
 const guard=s.id==='turtle'&&empowered(s)
 const reduced=Math.max(1,Math.round(amount*(1-traits[s.id].armor/100)*(guard?.2:1)))
 const shield=Math.min(s.shield,reduced)
 s.shield-=shield
 s.loss=Math.min(s.hp,reduced-shield)
 s.hurtAt=s.age
 s.hp-=s.loss
 if(s.skillAt>=0)return false
 if(s.id==='phoenix'){
  if(s.hp>0)return false
  s.hp=Math.round(s.maxHp*.35)
 }else if(!s.hp||s.hp>s.maxHp*survivalThreshold/100)return false
 s.skillAt=s.age
 if(s.id==='dragon')s.shield=720
 if(s.id==='tiger')s.nextStrike=Math.min(s.nextStrike,s.age+.86)
 return true
}
export function retaliation(g:Game,s:Guardian,dt:number,order:Order,hit:Hit){
 if(!empowered(s))s.shield=0
 if(s.age<.43)return
 s.scan-=dt
 if(s.scan<=0){s.scan=.25;recruit(g,s,order)}
 for(let i=s.threats.length-1;i>=0;i--){
  const a=s.threats[i],e=g.enemies.find(e=>e.uid===a.uid)
  if(!e||!role(e)||distance(e,s.position)>sq(range(s,a.kind)+2)){
   s.threats.splice(i,1);continue
  }
  a.x=e.x;a.y=e.y+aimHeight(e);a.z=e.z
  if((a.kind==='melee'||a.kind==='air')&&distance(e,s.position)>25){
   a.left=Math.max(.45,a.left)
   continue
  }
  if((a.left-=dt)>0)continue
  a.left+=a.period
  if(s.id==='phoenix'&&a.kind==='shot'&&++s.dodge%4===0||
    s.id==='immortal'&&a.kind!=='boss'&&s.age-s.blinkAt>=4){
   s.evadedAt=s.age
   if(s.id==='immortal')s.blinkAt=s.age
   continue
  }
  if(s.id==='phoenix'&&s.skillAt>=0&&s.age-s.skillAt<1)continue
  const source=s.source??={x:0,y:0,z:0}
  source.x=a.x;source.y=a.y;source.z=a.z
  const skill=wound(s,a.damage)
  if(!s.hp)return
  if(skill)g.announce(traits[s.id].skill)
  if(skill&&s.id==='immortal'){
   // Resolve against distinct live UIDs; pooled enemy objects can be reused
   // immediately by Game.damage, even within a single multi-hit attack.
   const victims=g.enemies.filter(v=>role(v)&&distance(v,s.position)<70*70)
    .sort((a,b)=>distance(a,s.position)-distance(b,s.position)).slice(0,8).map(v=>v.uid)
   const counter:Point[]=[]
   s.counter=counter
   for(const uid of victims){
    const v=g.enemies.find(e=>e.uid===uid)
    if(v&&v.hp>0){
     counter.push({x:v.x,y:v.y+aimHeight(v),z:v.z})
     hit(g,v,105)
    }
    if(g.state!=='combat')return
   }
  }
  if(s.id==='turtle'&&a.kind==='melee')hit(g,e,Math.round(a.damage*(empowered(s)?.25:.15)))
  if(g.state!=='combat')return
 }
}
