import type {Enemy,Game} from './game'
import {eliteArts} from './challenge'
import {campaigns} from './pass'
import {effects,encounter,kinds,regions,type Omen,type Encounter,type Side} from './omens'
import {aimHeight,type Campaign} from './campaigns'

export type Fate={seed:number,history:Omen[],shots:number[],ice:number}
export function validFate(x:Fate,wave:number){
 const count=(n:number)=>Number.isSafeInteger(n)&&n>=0&&n<=1000000
 return !!x&&Number.isSafeInteger(x.seed)&&x.seed>0&&x.seed<=0xffffffff&&
  Array.isArray(x.history)&&x.history.length<=wave&&x.history.every((v,i)=>effects.includes(v)&&v!==x.history[i-1])&&
  Array.isArray(x.shots)&&x.shots.length===3&&Array.from(x.shots).every(count)&&count(x.ice)
}
export function copyFate(x:Fate):Fate{
 return {seed:x.seed,history:[...x.history],shots:[...x.shots],ice:x.ice}
}
export function freshSeed(){return 1+Math.floor(Math.random()*0xffffffff)}
// Separate rolls per wave. Timing, quality, the number of frames and FX never
// advance the following wave's random stream.
function roll(seed:number,wave:number,salt:number){
 let t=(seed+Math.imul(0x9e3779b9,wave*7+salt))|0
 t=Math.imul(t^(t>>>16),0x21f0aaad)
 t=Math.imul(t^(t>>>15),0x735a2d97)
 return ((t^(t>>>15))>>>0)/4294967296
}
function choose(seed:number,wave:number,history:Omen[],rare:number):Omen{
 const last=history.at(-1)
 const r=roll(seed,wave,1)
 const extra=wave>=4?rare-.05:0
 const kind=wave===10?'aid':r<rare&&wave>=4?'rare':r<.20+extra?'aid':r<.40+extra&&wave>=2?'tactic':'assault'
 const options:Omen[]=kinds[kind].filter(k=>k!==last&&
   (k!=='twins'||wave>=7)&&(k!=='mini'||wave>=2&&wave!==5)&&
   (k!=='heavy'||wave>=3)&&(k!=='evolve'||wave>=3)&&
   (k!=='treasure'||wave!==10))
 const pool=options.length?options:['heavy','sky'].filter(v=>v!==last) as Omen[]
 return pool[Math.floor(roll(seed,wave,2)*pool.length)]
}
export function omenPlan(seed:number,zone:Campaign,wave:number,history:Omen[],rare=.05){
 const effect=choose(seed,wave,history,rare)
 const side:Side=roll(seed,wave,3)<.5?-1:1
 const total=campaigns[zone].targets[wave-1]
 const trigger=Math.max(1,Math.ceil(total*((wave===1?.38:.10)+.25*roll(seed,wave,4))))
 return {effect,side,trigger}
}

const levels=[5,15,30]
const titles=['Dị thú','Huyết thú','Thú Vương']
export class BattleDirector {
 history:Omen[]=[]
 active?:Encounter
 hostUid=0
 souls=0
 tier=0
 treasureUid=0
 treasureLeft=0
 rescueHit?:{x:number,y:number,z:number,at:number}
 shots=[0,0,0]
 ice=0
 failures=0
 adaptation='normal'
 private lastWave=0
 private nextAt=0
 private rescueAt=0
 private plan?:ReturnType<typeof omenPlan>
 private plannedWave=0
 private nextCheck=0
 private slow=false
 private strong=false
 private tempo=1
 constructor(public seed=0){}
 record(){return copyFate(this)}
 restore(x:Fate){
  Object.assign(this,copyFate(x))
 }
 get effect(){
  const a=this.active
  return a&&a.age>=a.warning?a.effect:undefined
 }
 get pace(){return this.tempo*(this.slow?.78:1)}
 get immune(){return this.effect==='shield'}
 get free(){return this.effect==='mana'}
 // No transient target crosses a real camp. A mid-battle card pause does
 // not go through this path. The next leg rolls from the saved history.
 camp(){
  this.active=undefined
  this.hostUid=this.treasureUid=this.treasureLeft=0
  this.nextAt=this.nextCheck=0
 }
 fallen(g:Game,e:Enemy){
  if(e.uid===this.treasureUid&&this.treasureLeft>0){
   this.treasureUid=this.treasureLeft=0
   g.gold+=100;g.gems++
   g.announce('Đoạt bảo · +100 Kim Nguyên · +1 Linh Thạch')
  }
  if(!this.hostUid)return
  if(e.uid===this.hostUid){
   const reward=25+40*this.tier
   this.hostUid=0
   g.gold+=reward
   if(this.tier===3)g.gems++
   g.announce('Diệt vật chủ · +'+reward+' Kim Nguyên')
   return
  }
  if(this.tier>=3)return
  this.souls++
  if(this.souls!==levels[this.tier])return
  const host=g.enemies.find(t=>t.uid===this.hostUid)
  if(!host?.hp){this.hostUid=0;return}
  const bonus=[80,140,240][this.tier]
  host.maxHp+=bonus;host.hp+=bonus
  host.def={...host.def,name:titles[this.tier],fortressDamage:Math.ceil(host.def.fortressDamage*1.18)}
  host.omenScale=1.2+.24*++this.tier
  if(this.tier===3)host.miniBoss=true
  g.announce(host.def.name+' · '+this.souls+' hồn')
 }
 private evaluate(g:Game){
  g.challenge.assess(g)
  this.tempo=g.challenge.pace
  const [bolt,cannon,bow]=this.shots,n=bolt+cannon+bow
  this.slow=g.healthPercent<=38||this.failures>=2
  this.strong=!this.slow&&g.wave>=3&&g.healthPercent>=85&&g.run.seconds<g.wave*16
  this.adaptation=this.slow?'relief':this.ice>=3?'ice':n>=8&&cannon/n>.7?'spread':
   n>=25&&bolt/n>.8?'armor':this.strong?'elite':'normal'
 }
 update(g:Game,dt:number){
  if(!this.seed||dt<=0||g.state!=='combat'||g.musterLeft>0)return
  const now=g.run.seconds
  if(now>=this.nextCheck){
   this.evaluate(g)
   this.nextCheck=now+1
  }
  if(this.treasureLeft>0){
   this.treasureLeft=Math.max(0,this.treasureLeft-dt)
   if(!this.treasureLeft)this.treasureUid=0
  }
  const current=this.active
  if(current){
   const warning=current.age<current.warning
   current.age+=dt
   if(warning&&current.age>=current.warning){
    this.history.push(current.effect)
    this.reveal(g,current)
    this.nextAt=now+current.duration+(this.slow?7:this.strong?2.5:4)
   }
   if(this.effect==='rescue'&&now>=this.rescueAt){
    this.rescueAt=now+1
    let closest:Enemy|undefined
    for(const e of g.enemies)if(e.hp&&!e.hidden&&!e.launch&&!e.reserve&&(!closest||e.z>closest.z))closest=e
    if(closest){
     this.rescueHit={x:closest.x,y:closest.y+aimHeight(closest),z:closest.z,at:now}
     g.assistEvent(closest,125)
    }
   }
   if(current.age>=current.warning+current.duration)this.active=undefined
   return
  }
  if(this.lastWave>=g.wave||now<this.nextAt||now<10)return
  if(!this.plan||this.plannedWave!==g.wave){
   this.plannedWave=g.wave
   this.plan=omenPlan(this.seed,g.campaign,g.wave,this.history,g.challenge.rare)
  }
  const {trigger,side}=this.plan
  let effect=this.plan.effect
  if(g.waveKills<trigger)return
  // A second soul call must not steal the previous target's reward.
  if(effect==='evolve'&&this.hostUid)effect=this.history.at(-1)==='rage'?'mist':'rage'
  this.lastWave=g.wave
  this.active=encounter(g.campaign,effect,this.history.length+1,side)
  if(this.slow)this.active.warning=Math.min(5,this.active.warning+1)
 }
 private reveal(g:Game,a:Encounter){
  const r=regions[g.campaign],key=a.effect
  const deploy=(id:string,i=0)=>{
   const side=i%2?-a.side as Side:a.side
   const e=g.eventUnit(id,side,i)
   if(!e)return
   if(this.slow)e.def={...e.def,fortressDamage:Math.max(1,Math.floor(e.def.fortressDamage*.65))}
   else if(this.adaptation==='armor'&&!e.def.isBoss)e.def={...e.def,armor:Math.min(.65,e.def.armor+.12)}
   if(this.adaptation==='ice'||key==='mist')e.coldWard=true
   if(key==='rage'){
    e.rallied=true
    if(e.def.lane==='sky')e.def={...e.def,speed:e.def.speed*1.25}
   }
   if(this.strong&&i===0){e.hp=e.maxHp=Math.ceil(e.hp*1.15);e.omenScale=1.12}
   if(i===0&&key!=='evolve'&&key!=='treasure'&&key!=='twins'&&key!=='mini'&&key!=='ancient'){
    const art=g.challenge.promote(g,e)
    if(art){
     a.title='Tinh anh · '+eliteArts[art][0]
     a.hint=eliteArts[art][1]
    }
   }
   return e
  }
  if(key==='shield'||key==='mana'||key==='rescue'){
   if(key==='mana')g.mana=g.maxMana
   this.rescueAt=g.run.seconds
   return
  }
  if(key==='evolve'||key==='treasure'){
   const target=deploy(r.host)
   if(!target)return
   if(key==='evolve'){
    this.hostUid=target.uid;this.souls=this.tier=0
    target.hp=target.maxHp=Math.max(170,target.hp)
    target.omenScale=1.2
    target.def={...target.def,name:'Vật chủ thôn hồn'}
   }else{
    this.treasureUid=target.uid;this.treasureLeft=12
    target.def={...target.def,name:'Yêu thú giữ báu'}
   }
   return
  }
  if(key==='ancient'||key==='twins'||key==='mini'){
   const first=key!=='mini'
   const number=key==='twins'?2:1
   for(let i=0;i<number;i++){
    const enemy=deploy(i||!first?r.partner:r.champion,i)
    if(!enemy)continue
    enemy.miniBoss=true
    enemy.omenScale=key==='ancient'?1.56:1.25
    enemy.hp=enemy.maxHp=Math.round((key==='ancient'?740:key==='twins'?340:230)*(this.slow?.75:1))
    enemy.def={...enemy.def,isBoss:false,name:i||!first?r.mini:r.ancient,rewardGold:75}
   }
   return
  }
  if(key==='swarm'&&g.beach){g.fleetRush();return}
  const type=key==='rage'||key==='mist'?'flank':key
  const id=r[type][2]
  const extra=!this.slow&&type!=='heavy'&&(g.challenge.intensity==='veteran'||g.challenge.mode!=='normal')?1:0
  const n=(type==='heavy'||this.slow?1:type==='swarm'?3:2)+extra
  for(let i=0;i<n;i++)deploy(id,i)
 }
}
