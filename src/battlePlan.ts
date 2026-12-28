import type {Campaign} from './campaigns'
import type {Game,Enemy} from './game'
import {regions} from './omens'
import {campaigns,finalWave} from './pass'

// Seconds include the opening muster and the short supply windows, never menus.
// Different packets are layered on the existing regional streams. Surviving
// enemies keep their position, HP and attack clocks across an incoming column.
const waves=[
 [30, ['line','flank','line']],
 [40, ['line','flank','swarm']],
 [45, ['flank','sky','swarm']],
 [50, ['line','heavy','chief','flank']],
 [70, ['mini','flank','chief','heavy']],
 [55, ['sky','swarm','chief','flank']],
 [65, ['flank','chief','sky','heavy']],
 [75, ['heavy','swarm','flank','sky','chief']],
 [90, ['sky','heavy','chief','flank','swarm']],
 [120,['swarm','flank','heavy','chief','boss']]
] as const
type Attack=typeof waves[number][1][number]
type Sector=Exclude<Attack,'chief'|'boss'|'mini'>
const orders:Record<Campaign,Record<Sector,string>>={
 mountain:{line:'Giữ cửa ải',flank:'Chặn Lang Kỵ',swarm:'Phá vòng vây',heavy:'Chặn Ngưu Ma',sky:'Hạ Huyết Ưng'},
 coast:{line:'Chặn thuyền vận binh',flank:'Chặn Hải Ưng',swarm:'Đánh chìm hộ tống',heavy:'Săn thủy quái',sky:'Hạ Lôi Ưng'},
 grove:{line:'Giữ lối vào rừng',flank:'Săn Ảnh Quỷ',swarm:'Đẩy lùi Mộc Quỷ',heavy:'Phá Độc Hoa',sky:'Chặn đàn ưng'},
 heaven:{line:'Giữ đài mây',flank:'Chặn Vân Hồ',swarm:'Phá vòng vây',heavy:'Phá kiếm trận',sky:'Hạ Lôi Ưng'},
 abyss:{line:'Chặn Hắc Vệ',flank:'Chặn Ma Thú Kỵ',swarm:'Đẩy lùi Hắc Vệ',heavy:'Hạ cự thú',sky:'Chặn quân bay'}
}
// Independent budgets for each front. A single mountain bolt can mow down
// several crawlers, while a flying unit or an armoured guard takes many bolts.
const tuning={
 mountain:{rate:3.6,loot:.32,damage:.39},
 coast:{rate:1.35,loot:.23,damage:.09},
 grove:{rate:1.15,loot:.30,damage:.39},
 heaven:{rate:.82,loot:.37,damage:.46},
 abyss:{rate:1.12,loot:.34,damage:.42}
}
const restSeconds=3
const captains=[
 ['Ma Tướng','Tăng sức công thành'],
 ['Hộ Pháp','Che chắn đồng đội'],
 ['Tế Sư','Hồi máu đồng đội'],
 ['Triệu Hồn Sư','Gọi quân tiếp viện'],
 ['Cuồng Chiến Tướng','Tăng tốc tiếp viện'],
 ['Phá Thành Tướng','Đánh mạnh gấp đôi']
] as const
export const campaignSeconds=waves.reduce((sum,[seconds])=>sum+seconds,0)

export class BattlePlan{
 wave=1
 round=1
 elapsed=0
 rest=0
 done=false
 private initial=0
 private age=0
 private bonus=0
 private targetUid=0
 private captainPower=-1
 private pulse=0
 private defeated=false
 private damageCarry=0
 private coinCarry=0
 private gemCarry=0
 private bossStage=0
 constructor(readonly zone:Campaign){}
 private get config(){return waves[this.wave-1]}
 get duration(){return this.config[0]}
 get rounds(){return this.config[1].length}
 private get attack():Attack{return this.config[1][this.round-1]}
 get bossReady(){return this.attack==='boss'&&!this.rest}
 // Early kills shorten the incoming waves. Keep the more accessible P33
 // objective for the alternative victory path during the final stand.
 get target(){
  return this.wave===finalWave?campaigns[this.zone].targets[finalWave-1]:
   Math.round(tuning[this.zone].rate*this.duration/2)*2
 }
 get expectedRate(){return tuning[this.zone].rate}
 kills(total:number){return Math.max(0,total-this.initial)}
 get objective(){
  if(this.defeated)return 'Đã phá đội hình'
  const attack=this.attack
  if(attack==='chief')return 'Hạ '+this.captain[0]
  if(attack==='mini')return 'Hạ tiểu tướng'
  if(attack==='boss')return this.done?'Hạ trùm hoặc đủ địch':'Hạ trùm hoặc trụ vững'
  return orders[this.zone][attack]
 }
 get progress(){
  if(this.done)return 1
  const portion=this.rest?1:Math.min(1,(this.age+this.bonus)/this.period)
  return (this.round-1+portion)/this.rounds
 }
 private get period(){
  // Leave time to see the boss change form and interrupt its rituals.
  if(this.wave===finalWave)return this.round===this.rounds?36:18
  const intro=this.wave===1?8:0
  return (this.duration-intro-restSeconds*(this.rounds-1))/this.rounds+(this.round===1?intro:0)
 }
 get pace(){
  if(this.captainPower===4)return 1.45
  if(this.attack==='swarm'||this.attack==='boss')return 1.1
  return this.round===1?.85:1
 }
 gold(amount:number){
  this.coinCarry+=amount*tuning[this.zone].loot
  const earned=Math.floor(this.coinCarry+1e-8)
  this.coinCarry-=earned
  return earned
 }
 gem(){
  this.gemCarry+=tuning[this.zone].loot
  if(this.gemCarry<1-1e-8)return 0
  this.gemCarry--
  return 1
 }
 incoming(amount:number){
  // Do not round every small hit up to one. Massed infantry would undo the
  // entire damage adjustment. The surviving formation still fights at rest.
  this.damageCarry+=amount*tuning[this.zone].damage*(this.rest?.35:this.captainPower===0?1.2:1)
  const power=Math.floor(this.damageCarry+1e-8)
  this.damageCarry-=power
  return power
 }
 private get captain(){return captains[(this.wave-4)%captains.length]}
 shielded(e:Enemy){return this.captainPower===1&&e.uid!==this.targetUid&&!e.launch}
 private lead(g:Game,dt:number){
  const leader=g.enemies.find(e=>e.uid===this.targetUid&&e.hp>0)
  this.captainPower=leader&&!leader.frozen?(this.wave-4)%captains.length:-1
  if(this.captainPower!==2&&this.captainPower!==3)return
  this.pulse+=dt
  if(this.pulse<5)return
  this.pulse-=5
  if(this.captainPower===3)g.eventUnit(regions[this.zone].partner,1,0)
  else{
   let healed=0
   for(const e of g.enemies){
    if(e.uid===this.targetUid||e.reserve||e.hidden||e.launch||e.hp<=0||e.hp>=e.maxHp)continue
    e.hp=Math.min(e.maxHp,e.hp+Math.ceil(.18*e.maxHp))
    if(++healed===4)break
   }
  }
 }
 begin(g:Game){
  this.wave=g.wave
  this.initial=g.kills
  this.round=1
  this.age=this.bonus=this.elapsed=this.rest=this.targetUid=this.bossStage=0
  this.damageCarry=this.coinCarry=this.gemCarry=0
  this.captainPower=-1
  this.done=this.defeated=false
  if(this.wave!==1)this.deploy(g)
 }
 private deploy(g:Game){
  const type=this.attack
  if(type==='line'||type==='boss'||type==='mini')return
  const front=regions[this.zone]
  const chief=type==='chief'
  const id=chief?front.host:front[type][2]
  const side=(this.wave+this.round)%2?1:-1
  // A full column must not exceed the device troop cap. Make an existing
  // soldier lead the charge if there isn't room to send a new one.
  const recruit=(i:number)=>g.eventUnit(id,i===0?side:side===1?-1:1,i)
  const first=recruit(0)??g.enemies.find(e=>e.id===id&&!e.hidden&&!e.reserve&&!e.elite)
  if(type==='flank'||type==='swarm')recruit(1)
  if(!first)return
  this.targetUid=first.uid
  if(chief){
   this.pulse=0
   const art=(['barrier','barrier','mend','mend','fury','fury'] as const)[(this.wave-4)%6]
   first.elite={art,charges:2}
   first.omenScale=1.3
   first.hp=first.maxHp=Math.max(210,Math.ceil(first.maxHp*1.65))
   first.def={...first.def,name:this.captain[0],
    fortressDamage:first.def.fortressDamage*(art==='fury'?2:1)}
  }
 }
 fallen(e:Enemy){
  if(e.uid===this.targetUid||this.attack==='mini'&&e.miniBoss){
   this.captainPower=-1
   this.defeated=true
   this.bonus=Math.min(.85,this.period*.06)
  }
 }
 // Boss health drives the last counterattacks independently of the regional
 // boss's own summon, interrupt and enrage AI. Do not mutate the enemy pool
 // inside a hit callback.
 private counterattack(g:Game){
  const boss=g.enemies.find(e=>e.def.isBoss&&e.hp>0)
  if(!boss||this.bossStage>=3||boss.hp>boss.maxHp*(.75-.25*this.bossStage))return
  const type=(['flank','sky','swarm'] as const)[this.bossStage++]
  const id=regions[this.zone][type][2]
  g.eventUnit(id,-1,0)
  if(this.bossStage>1)g.eventUnit(id,1,1)
  g.announce(orders[this.zone][type])
 }
 update(g:Game,dt:number){
  if(dt<=0)return
  this.elapsed+=dt
  if(this.done)return
  if(this.rest){
   this.rest=Math.max(0,this.rest-dt)
   if(this.rest>1e-8)return
   this.rest=this.age=this.bonus=this.targetUid=0
   this.round++
   this.defeated=false
   this.deploy(g)
   g.announce(this.attack==='chief'?this.captain.join(' · '):'Lượt '+this.round+'/'+this.rounds+' · '+this.objective)
   return
  }
  if(this.bossReady)this.counterattack(g)
  if(this.attack==='chief'&&!this.defeated)this.lead(g,dt)
  this.age+=dt
  const met=this.kills(g.kills)>=Math.ceil(this.target*this.round/this.rounds)
  const speedup=met?Math.min(.8,this.period*.04):0
  if(this.age+this.bonus+speedup<this.period-1e-8)return
  this.captainPower=-1
  if(this.round===this.rounds){this.done=true;return}
  this.rest=restSeconds
  g.mana=Math.min(g.maxMana,g.mana+8)
 }
}
