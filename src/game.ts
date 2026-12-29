import {campaignNames,creature,fieldHeight,fieldX,infantryX,mountainNames,stages,type Campaign} from './campaigns'
import {approach,Formation} from './formation'
import {Warband,type Warrior} from './warband'
import {Breach} from './breach'
import {Garrison} from './garrison'
import {towerStep,type TowerStatus} from './towerSkills'
import {Command} from './command'
import {BattleDirector,freshSeed} from './director'
import {Challenge,type Trial,type Elite,type Tactic} from './challenge'
import type {Side} from './omens'
import {Convergence,imprint,launch,stepArc,type Element,type Mark,type LaunchArc} from './convergence'
import {awaken,counter,unleash,type Awakening} from './ascension'
import {Assault,countsForVictory,fronts,marchTime,runIn,type Arrival} from './assault'
import {campAfter,campaigns,crawlerPeriod,finalWave,passGold} from './pass'
import {BattlePlan} from './battlePlan'
import {newRun} from './honours'
import {Grove} from './grove'
import {advanceReserve,berth,shipX,type Station} from './reserves'
import {runAshore,type Landing} from './landing'
import {chargeSeconds,discharge,sailShot} from './broadside'
import {shoreDepth} from './shore'
import {centre,fraction,type Blast} from './cannon'
import type {ArrowContact,PiercingLine} from './pierce'
import {Repeater} from './repeater'
import {SwordRain,lockSwords,rainTimes,rainPower,rainEnd} from './swordRain'
import {MeteorField,fieldEnd} from './meteor'
import {ThunderChain,contactTime,stormEnd} from './storm'
import {Heaven,bladeFlight,disrupt,glide,volley} from './heaven'
import {Abyss,advanceAbyss,breakSlam,linkWards,march} from './abyss'
import map from '../tran-ma-quan-spec/specs/battlefield-hai-long-quan.json'
import { weapons } from '../tran-ma-quan-spec/specs/weapons.json'
import { enemies as types } from '../tran-ma-quan-spec/specs/enemies.json'
import { skills } from '../tran-ma-quan-spec/specs/skills.json'
import balance from './balance.json'
import {airTracks,fly} from './flight'
import {initialTraining, training, trainingValue, type Branch} from './training'
import {
  burnDamage, burnInterval, burnTicks, cards, chainPercent, chainRange,
  maxTier, offerIds, splitPercent, tierCost, weaponStats,
} from './progression'

type State = 'menu' | 'preparation' | 'combat' | 'paused' | 'intermission' | 'victory' | 'defeat'
type Definition = typeof types[number]
export type Wreck={x:number,z:number,lane:Definition['lane'],heavy:boolean}
export type Scar={x:number,y:number,z:number,angle:number,kind:'body'|'crater',uid:number}
export const frostDuration=skills[0].durationSeconds!
export type FrostArray={age:number,locked:number,broken:number}
export interface Enemy extends TowerStatus {
  elite?:{art:Elite,charges:number,healIn?:number}
  strategy?:Tactic
  omenScale?:number
  coldWard?:boolean
  omen?:boolean
  // Presentation only. The enemy clock also stops during a freeze.
  struckAt?:number
  shock?:number
  warband?:Warrior
  mark?:Mark
  toss?:LaunchArc
  awakening?:Awakening
  landing?:Landing
  beach?:boolean
  plunge?:{velocity:number,landed?:number,x:number,z:number}
  blocked?:boolean
  heading?:number
  reserve?:Station
  miniBoss?:boolean
  tactic?:'captain'|'escort'|'raider'|'climber'|'flanker'
  leap?:number
  climb?:number
  evade?:number
  rallied?:boolean
  guardFor?:number
  guards?:number
  route?:{x:number,slot:number,side:number}
  sidestep?:number
  uid: number
  id: string
  x: number
  y: number
  z: number
  hp: number
  maxHp: number
  critical: boolean
  weak: boolean
  hidden: boolean
  frozen: number
  def: Definition
  track: number
  field?: boolean
  offset?: number
  stop?: number
  launch?: {x:number,y:number,z:number}
  age: number
  attack: number
  lastSurge?: number
  arrival?: Arrival & {x:number,y:number}
  blades?: number
  seals?: number
  breakHits?: number
  burn?: {ticks:number, left:number, weapon:number}
  phase: number
}

const definitions = new Map(types.map(def => [def.id, def]))
const beasts=new Map(Object.entries({...mountainNames,wolf:'Lang Kỵ',hellbeast:'Ma Thú Kỵ'}).map(([id,name])=>{
  const source=id==='wolf'||id==='hellbeast'?'cavalry':id
  return [id,{...definitions.get(source)!,name}]
}))
// Keep a hull's lane reserved until the next wave, including the time it sinks.
const shipTracks = [0,1,-1,2] as const
const scheduleFor = (stage:typeof stages[Campaign]) => stage.waves.map(wave => wave.groups.flatMap(group => {
  if (definitions.get(group.enemyId)?.lane !== group.lane) throw Error('Unknown enemy or lane: ' + group.enemyId)
  const delay='delay' in group&&typeof group.delay==='number'?group.delay:stage===stages.mountain&&group.lane==='sky'?6:0
  const rankSize='rankSize' in group&&typeof group.rankSize==='number'?group.rankSize:1
  return Array.from({length:group.count}, (_, i) => ({time:delay+Math.floor(i/rankSize)*group.interval, id:group.enemyId}))
}).sort((a,b) => a.time - b.time))
const schedules=Object.fromEntries(Object.entries(stages).map(([id,stage])=>[id,scheduleFor(stage)])) as Record<Campaign,ReturnType<typeof scheduleFor>>

// Positions are feet at stage datum. Positive depth points along camera forward (-Z).
function ground(e: Enemy, dt: number) {
  const charging = e.def.behavior === 'ground_charge' && -e.z < balance.chargeDistance
  const ram=e.def.behavior==='siege_ram'
  const stop = e.stop ?? (ram ? (e.def.isBoss?balance.siege.kingStop:balance.siege.ramStop) :
    e.def.behavior === 'ranged_stop_and_attack' ? 32 : 12)
  const speed=e.def.speed*(charging?balance.chargeMultiplier:1)
  e.z = Math.min(-stop,e.z+(e.field?approach(e,dt,speed):speed*dt))
  e.x = e.id==='vanguard'?infantryX(e.track,-e.z,e.offset??0):e.field?fieldX(e.track,-e.z):.4*e.z+e.track*1.4
  e.y = e.field?fieldHeight(-e.z):1
  if(e.id==='vanguard')return stop===12&&e.z===-stop
  if(!ram&&e.id!=='bull_demon'&&e.id!=='catapult')e.critical = charging || -e.z < stop + 4
  return e.z === -stop
}

function sea(e: Enemy, dt: number, beach=false) {
  const deploy = e.def.behavior === 'sea_approach_deploy'
  const stop = beach ? e.reserve?.stop??(e.id==='light_warship'?49:shoreDepth+3) : e.def.isBoss ? 34 : deploy ? 16 : 23
  e.z = Math.min(-stop, e.z + e.def.speed * dt)
  const ship = e.id === 'transport_ship' || e.id === 'light_warship'
  // Space the full-width hulls across the bay. Keep the inner berth clear of
  // the causeway near shore. Forward speed and landing distance stay the same.
  if(beach)e.x=ship?e.track*33:e.def.isBoss?0:-6+Math.sin(e.age*.8)*.9
  else e.x = ship?shipX(e.track,e.z):-.38*e.z+e.track*1.55+Math.sin((65+e.z)*.12)*.9
  if(beach&&e.omen&&e.id==='sea_drake')e.x=14*e.track+Math.sin(e.age)*1.3
  e.y = .18 * Math.sin(e.age*2 + e.track)
  e.critical = deploy && -e.z < stop + 8
  if (e.def.behavior === 'dive_emerge_attack') {
    const t = e.age % balance.drakeCycle
    e.hidden = t >= balance.drakeCycle - balance.diveDuration
    e.weak = t < 3
  }
  return e.z === -stop
}

export class Game {
  challenge=new Challenge()
  director=new BattleDirector()
  campaign:Campaign='coast'
  assault=false
  unified=false
  battle:BattlePlan|undefined=undefined
  run=newRun()
  cardBreak=false
  canChooseMode=false
  kills=0
  bossSlain=false
  wrecks:Wreck[]=[]
  scars:Scar[]=[]
  get invasion(){return this.stream?.invasion}
  get deployed(){return !!this.stream}
  get pressure(){return this.invasion?.pressure??this.stream?.pressure??0}
  private scar(kind:Scar['kind'],x:number,z:number,uid:number){
    if(!this.invasion||z> -7||z< -116)return
    let count=0,first=-1
    for(let i=0;i<this.scars.length;i++){
      const old=this.scars[i]
      if(old.kind!==kind)continue
      if(first===-1)first=i
      if((x-old.x)**2+(z-old.z)**2<(kind==='body'?.95:5))return
      count++
    }
    if(count>=(kind==='body'?48:16))this.scars.splice(first,1)
    this.scars.push({kind,x,y:fieldHeight(-z),z,uid,angle:Math.atan2(-x,-z)})
  }
  private stream?:Assault
  private get plan(){return campaigns[this.campaign]}
  get quota(){return this.unified?this.plan.totals[finalWave]:fronts[this.campaign].quota}
  get bossAt(){return this.unified?this.plan.totals[finalWave-1]:fronts[this.campaign].bossAt}
  get waveTarget(){return this.battle?.target??this.plan.targets[this.wave-1]}
  get waveKills(){return Math.min(this.waveTarget,this.battle?.kills(this.kills)??Math.max(0,this.kills-this.plan.totals[this.wave-1]))}
  private get claimed(){return this.ranks.reduce((sum,n)=>sum+n,0)}
  get pendingCards(){
    if(!this.unified)return 0
    const camp=this.state==='intermission'&&!this.cardBreak
    return Math.max(0,this.wave-1+Number(camp)-this.claimed)
  }
  get bossName(){return definitions.get(fronts[this.campaign].boss)!.name}
  get mountain(){return this.campaign==='mountain'}
  get beach(){return this.unified&&this.campaign==='coast'}
  get intercepted(){return this.stream?.fleet?.intercepted(this.run.seconds)??0}
  get grove(){return this.campaign==='grove'}
  get heaven(){return this.campaign==='heaven'}
  get abyss(){return this.campaign==='abyss'}
  private demons=new Abyss()
  private sky=new Heaven()
  private forest=new Grove()
  get poisoned(){return this.forest.poisoned}
  // The boss bar has its own countdown. Leave the alert free for other threats.
  get groveWarning(){return this.grove?this.forest.warning(this.enemies,false):''}
  get stage(){return stages[this.campaign]}
  get regionName(){return campaignNames[this.campaign]}
  private get schedule(){return schedules[this.campaign][this.wave-1]}
  state: State = 'menu'
  wave = 1
  training = initialTraining()
  hp = this.maxHp
  gold = 0
  gems = 0
  level = 1
  tiers = weapons.map(() => 1)
  ranks = cards.map(() => 0)
  picked = -1
  onThreat?: (kind:'warning'|'strike'|'launch', enemy:Enemy) => void
  onSink?: (ship:Enemy) => void
  onFallen?: (enemy:Enemy) => void
  onReaction?: (e:Enemy,element:Element)=>void
  onRitual?: (e:Enemy,action:'begin'|'release'|'break')=>void
  warband=new Warband()
  breach=new Breach()
  garrison=new Garrison()
  command=new Command()
  private hurt(power:number){
    if(!power||this.director.immune)return
    if(this.unified)power=this.challenge.incoming(this,power)
    if(this.battle)power=this.battle.incoming(power)
    this.hp=Math.max(0,this.hp-this.garrison.absorb(this.command.protect(power)))
  }
  private static assist(g:Game,e:Enemy,power:number){g.damage(e,power)}
  elements=new Convergence()
  onEffect?: (kind:'split'|'chain'|'burn', source:Enemy, target:Enemy, damage:number, weapon:number) => void
  mana = this.maxMana
  weapon = 0
  cooldowns = skills.map(()=>0)
  ultimate=0
  combo=0
  comboLeft=0
  comboBonus=0
  onSalvo?: (i:number,targets:Enemy[])=>void
  onSpellHit?: (e:Enemy,amount:number,first:boolean,rainWave?:number)=>void
  onStormHit?: (e:Enemy,first:boolean)=>void
  onShatter?: (e:Enemy)=>void
  frost?:FrostArray
  storm?:ThunderChain
  rain?:SwordRain
  meteor?:MeteorField
  private salvos:{i:number,x:number,y:number,z:number,air:boolean,ids:number[],left:number,tick:number}[]=[]
  enemies: Enemy[] = []
  intermissionLeft = 0
  musterLeft = 0

  private previous: State = 'menu'
  private elapsed = 0
  private cursor = 0
  private uid = 0
  private formation = 0
  private nextShip = 0
  private nextFlyer = 0
  private army = new Formation()
  private pool: Enemy[] = []
  private notice = ''
  private noticeTime = 0
  private slots = weapons.map(w => ({ammo:w.magazineSize, reload:0, wait:0, interval:1/w.fireRatePerSecond}))
  private repeater=new Repeater()
  get boltCharge(){return this.repeater.charge}
  get rapidLeft(){return this.repeater.left}

  get remaining() {
    if(this.battle)return this.bossSlain?0:Math.max(this.battle.done?0:1,this.waveTarget-this.waveKills)
    if(this.assault)return this.bossSlain?0:Math.max(0,this.quota-this.kills)
    // Restoring a reward screen does not replay its spawn schedule.
    if (this.state === 'intermission' || (this.state === 'paused' && this.previous === 'intermission')) return 0
    return this.enemies.length + this.schedule.length - this.cursor
  }
  get ammo() { return this.slots[this.weapon].ammo }
  get reloadLeft() { return this.slots[this.weapon].reload }
  get fireWait() { return this.slots[this.weapon].wait }
  get fireInterval() { return this.slots[this.weapon].interval }
  get upgradeCost() { return balance.upgradeBaseCost * this.level }
  get maxHp() { return trainingValue('walls', this.training.walls) }
  get healthPercent() { return Math.ceil(this.hp * 100 / this.maxHp) }
  get repairAmount() { return trainingValue('repair', this.training.repair) }
  get maxMana() { return trainingValue('mana', this.training.mana) }
  cooldown(i:number) {
    return skills[i].cooldownSeconds * trainingValue('haste', this.training.haste) / 100
  }
  private spellDamage(base:number) {
    return Math.round(base * trainingValue('power', this.training.power) / 100)
  }
  get offers() {
    if(this.state!=='intermission')return []
    const turn=this.unified?this.claimed+Number(this.picked<0):this.wave
    return offerIds(turn,this.ranks,this.picked)
  }
  get message() {
    if(this.heaven||this.abyss)return this.noticeTime>0?this.notice:''
    if(this.grove)return this.forest.warning(this.enemies)||(this.noticeTime>0?this.notice:'')
    for (const e of this.enemies) {
      if (e.def.isBoss && e.critical) return this.mountain?'Phá thành! Bắn lõi vàng':'Sóng thần! Bắn vào điểm yếu'
    }
    return this.noticeTime > 0 ? this.notice : ''
  }

  private notify(text: string) {
    this.notice = text
    this.noticeTime = 2
  }

  start(campaign:Campaign=this.campaign,assault=false) {
    const {onReaction,onRitual}=this
    const {uid, onEffect, onThreat,onSalvo,onSpellHit,onStormHit,onShatter,onSink,onFallen} = this
    Object.assign(this, new Game())
    this.campaign=campaign
    this.assault=assault
    this.uid = uid
    this.onEffect = onEffect
    this.onThreat = onThreat
    this.onSalvo=onSalvo
    this.onSpellHit=onSpellHit
    this.onStormHit=onStormHit
    this.onShatter=onShatter
    this.onSink=onSink
    this.onFallen=onFallen
    this.onReaction=onReaction
    this.onRitual=onRitual
    this.state = 'preparation'
  }

  startCampaign(campaign:Campaign,seed=freshSeed(),mode:Trial='normal'){
    this.startPass(campaign,seed,mode)
    this.battle=new BattlePlan(campaign)
  }

  startPass(campaign:Campaign='mountain',seed=freshSeed(),mode:Trial='normal'){
    this.start(campaign,true)
    this.unified=true
    this.director=new BattleDirector((seed>>>0)||1)
    this.challenge.mode=mode
  }

  announce(message:string){this.notify(message)}
  fleetRush(){this.stream?.fleet?.rush()}

  eventUnit(id:string,side:Side,i:number){
    if(this.invasion&&this.enemies.filter(e=>!e.launch).length>=this.invasion.capacity)return
    const sky=id.includes('hawk')||id==='cloud_fox'||id==='sword_circle'
    const from=sky?56:id==='sea_drake'?65:id==='shade'?29:44
    const depth=from+25+i*6
    const e=this.reinforcement(id,{depth,from,seconds:(depth-from)/10})
    e.omen=true
    if(id==='cavalry'||id==='dread_rider'||id==='shade'||id==='blood_marshal'||id==='bull_demon'||id==='thorn_imp'){
      e.track=side*(id==='shade'?1:id==='blood_marshal'?2.2:3.3+i*.5)
      if(this.mountain)ground(e,0)
      else if(this.abyss)march(e,0)
      else this.forest.move(e,0)
      e.arrival!.x=e.x*from/depth
    }
    if(id==='sea_drake'){e.track=side;e.arrival!.x=side*14}
    if(sky||id==='sea_drake'||this.director.adaptation==='spread'||id==='cavalry'){
      e.arrival!.start={x:side*(this.director.adaptation==='spread'?42:30),y:e.y}
    }
    runIn(e)
    return e
  }
  assistEvent(e:Enemy,power:number){this.damage(e,power)}

  openCards(){
    if(this.state!=='combat'||!this.pendingCards)return false
    this.cardBreak=true
    this.picked=-1
    this.state='intermission'
    return true
  }

  private enterPass(capacity:number){
    if(this.state!=='preparation'&&this.state!=='intermission')return
    const resume=this.cardBreak
    if(this.state==='intermission'&&!resume)this.wave++
    this.state='combat'
    this.cardBreak=false
    this.picked=-1
    if(!this.stream){
      this.stream=new Assault(this.campaign,this.reinforcement.bind(this),capacity)
      this.musterLeft=this.wave===1?balance.siege.musterSeconds:0
    }
    if(!resume){
      this.battle?.begin(this)
      this.challenge.depart()
      this.challenge.assess(this)
      this.breach.reset()
      this.command.depart()
      this.garrison.depart(this.enemies)
      this.notify('Đợt '+this.wave+' · '+(this.battle?.objective??this.plan.orders[this.wave-1]))
      this.update(0)
    }
  }

  // Resolve a whole projectile or spell tick before opening the camp.
  private advancePass(){
    if(!this.unified||this.state!=='combat')return
    if(this.battle&&this.wave===finalWave){this.checkClear();return}
    while(this.wave<finalWave&&(this.battle?this.battle.done:this.kills>=this.plan.totals[this.wave])){
      this.gold+=balance.campaignRewards[this.campaign].clear
      this.challenge.reward(this)
      if(campAfter(this.wave)){
        this.director.camp()
        this.picked=-1
        this.state='intermission'
        this.gems++
        this.slots.forEach((s,i)=>{
          s.ammo=weapons[i].magazineSize
          s.reload=s.wait=0
        })
        return
      }
      this.wave++
      this.battle?.begin(this)
      this.notify('Đợt '+this.wave+' · '+(this.battle?.objective??this.plan.orders[this.wave-1]))
    }
  }

  next(capacity=400) {
    if(this.unified)return this.enterPass(capacity)
    if (this.state === 'intermission') this.wave++
    else if (this.state !== 'preparation') return
    this.picked = -1
    this.wrecks.length=0
    this.scars.length=0
    this.combo=this.comboLeft=this.comboBonus=0
    this.clearSpells()
    this.elapsed = this.cursor = this.intermissionLeft = this.nextShip = this.nextFlyer = 0
    this.army.reset()
    if(this.grove)this.forest=new Grove()
    if(this.heaven)this.sky=new Heaven()
    if(this.abyss)this.demons=new Abyss()
    this.musterLeft=this.mountain&&!this.assault?balance.siege.musterSeconds:0
    if(this.mountain)this.formation=0
    this.state = 'combat'
    if(this.assault){
      this.stream=new Assault(this.campaign,this.reinforcement.bind(this),capacity)
      this.notify('Hạ '+this.quota+' địch hoặc '+this.bossName)
      this.update(0)
      return
    }
    const boss=this.stage.waves[this.wave-1].groups.map(group=>definitions.get(group.enemyId)).find(def=>def?.isBoss)
    this.notify(boss ? boss.name+' xuất hiện!' : 'Đợt ' + this.wave)
    this.update(0)
  }

  pause() {
    if (this.state === 'combat' || this.state === 'intermission' || this.state === 'preparation') {
      this.repeater.cancelShot()
      this.previous = this.state
      this.state = 'paused'
    }
  }
  resume() {
    if (this.state === 'paused') this.state = this.previous
  }

  repair() {
    const f = map.fortress
    if (this.state !== 'intermission' || this.cardBreak || this.gold < f.repairCost || this.hp >= this.maxHp) return false
    this.hp = Math.min(this.maxHp, this.hp + this.repairAmount)
    this.gold -= f.repairCost
    return true
  }

  train(key:Branch) {
    if (this.state !== 'intermission' || this.cardBreak || !Object.hasOwn(training,key)) return false
    const cost = training[key].cost[this.training[key]]
    if (cost === undefined || this.gold < cost) return false
    this.gold -= cost
    const oldRate = trainingValue('haste', this.training.haste)
    this.training[key]++
    if (key === 'walls') this.hp += training.walls.step
    if (key === 'mana') this.mana += training.mana.step
    // Preserve the fraction already recovered on active cooldowns.
    if (key === 'haste') {
      const ratio = trainingValue('haste', this.training.haste) / oldRate
      this.cooldowns = this.cooldowns.map(t => t * ratio)
    }
    return true
  }

  upgrade() {
    if (this.state !== 'intermission' || this.cardBreak || this.gold < this.upgradeCost) return false
    this.gold -= this.upgradeCost
    this.level++
    return true
  }

  pickCard(id: number) {
    if (this.picked !== -1 || (this.unified&&!this.pendingCards) || !this.offers.includes(id)) return false
    this.ranks[id]++
    this.picked = this.pendingCards?-1:id
    return true
  }

  evolve(i: number) {
    const tier = this.tiers[i]
    if (this.state !== 'intermission' || this.cardBreak || !Number.isInteger(i) || !tier || tier >= maxTier) return false
    const cost = tierCost(tier+1)
    if (this.gold < cost.gold || this.gems < cost.gems) return false
    this.gold -= cost.gold
    this.gems -= cost.gems
    this.tiers[i]++
    return true
  }

  stats(i: number, tier = this.tiers[i]) {
    return weaponStats(i, tier, this.level, this.ranks)
  }

  switchWeapon(i: number) {
    if ((this.state === 'combat' || this.state === 'preparation') && weapons[i] && this.weapon!==i) {
      this.repeater.cancelShot()
      this.weapon = i
    }
  }

  reload() {
    const slot = this.slots[this.weapon]
    const w = this.stats(this.weapon)
    if (this.state === 'combat' && !slot.reload && slot.ammo < w.magazineSize) slot.reload = w.reloadSeconds
  }

  fire(held=false) {
    const slot = this.slots[this.weapon]
    if (this.state !== 'combat' || slot.wait || slot.reload || !slot.ammo) return false
    if(this.unified){
      this.run.shots++
      this.director.shots[this.weapon]++
    }
    const rate=this.stats(this.weapon).fireRatePerSecond
    slot.wait=slot.interval=this.assault&&this.weapon===0?this.repeater.fire(this.elapsed,rate,held):1/rate
    if (--slot.ammo === 0) this.reload()
    return true
  }

  private resolveBolt(damage:number){
    const restored=this.repeater.resolve(damage>0)
    if(restored)this.mana=Math.min(this.maxMana,this.mana+restored)
  }

  intercept(i:number){
    if(!this.unified||this.state!=='combat'||!weapons[i])return 0
    const damage=this.breach.damage(this.stats(i).damage)
    if(i===0)this.resolveBolt(damage)
    return damage
  }

  hit(e: Enemy, i: number, weak: boolean) {
    if(this.assault&&i===1&&!e.launch)return this.detonate(centre(e),e,weak).direct
    const damage=this.strike(e,i,weak)
    if(this.assault&&i===0)this.resolveBolt(damage)
    this.advancePass()
    return damage
  }

  pierce(line:PiercingLine){
    const contacts:ArrowContact[]=[]
    let total=0
    const before=this.kills
    if(this.assault&&this.weapon===2){
      const w=this.stats(2)
      for(const hit of line.hits){
        if(this.state!=='combat')break
        const e=hit.enemy
        if(!e.hp||e.hidden||!this.enemies.includes(e))continue
        // Only the first impact can interrupt, trigger cards, or charge the ultimate.
        const power=1-contacts.length*.1
        const armor=e.def.armor*(1-w.armorPenetration)
        const dealt=contacts.length?this.damage(e,Math.round(w.damage*power*(1-armor))):this.strike(e,2,hit.weak&&e.weak)
        if(dealt){total+=dealt;contacts.push(hit)}
      }
    }
    this.advancePass()
    return {contacts,total,kills:this.kills-before}
  }

  detonate(at:Blast,target?:Enemy,weak=false){
    const result={direct:0,total:0,hits:0,kills:0}
    if(!this.assault||this.state!=='combat'||target&&(target.hidden||target.launch||!this.enemies.includes(target)))return result
    const before=this.kills
    if(target){
      result.direct=result.total=this.strike(target,1,weak)
      result.hits=Number(result.direct>0)
    }else if(at.lane==='land')this.scar('crater',at.x,at.z,-1)
    const w=this.stats(1)
    // Process the direct hit first. No chained weak hits, interrupts,
    // or additional ultimate charge for enemies caught by the blast.
    for(let i=this.enemies.length-1;i>=0&&this.state==='combat';i--){
      const other=this.enemies[i]
      if(other===target)continue
      const power=fraction(at,other)
      if(!power)continue
      const armor=other.def.armor*(1-w.armorPenetration)
      const amount=this.damage(other,Math.round(w.damage*power*(1-armor)))
      if(this.unified&&other.hp&&amount)launch(other,power)
      if(amount){result.total+=amount;result.hits++}
    }
    result.kills=this.kills-before
    this.advancePass()
    return result
  }

  private strike(e: Enemy, i: number, weak: boolean) {
    if (!weapons[i] || this.state !== 'combat' || e.hidden || !this.enemies.includes(e)) return 0
    if(this.unified){
      this.warband.dodge(this,e)
      if(counter(e,weak&&e.weak?2:1))this.onRitual?.(e,'break')
    }
    const w = this.stats(i)
    const armor = e.def.armor * (1 - w.armorPenetration)
    if(weak&&e.weak&&e.def.behavior==='poison'){
      this.forest.resetCast(e)
      this.notify('Đã ngắt sương độc!')
    }
    if(weak&&e.weak&&e.def.behavior==='sword_fan'){
      disrupt(e)
      if(!e.blades)this.notify('Đã phá kiếm trận!')
    }
    if(weak&&e.def.behavior==='abyss_slam'&&breakSlam(e))this.notify('Đã ngắt đòn phá thành!')
    if(i===1&&!e.launch)this.scar('crater',e.x,e.z,e.uid)
    const actual = this.damage(e, Math.round(w.damage * (1 - armor) * (weak ? balance.weakMultiplier : 1)))
    if(i===1&&this.unified&&e.hp>0&&actual)launch(e,1)
    this.ultimate=Math.min(100,this.ultimate+Math.ceil(actual/8)+(weak?5:0))
    if(this.mountain&&!this.assault&&i===1&&e.id!=='firestone'){
      for(let n=this.enemies.length-1;n>=0&&this.state==='combat';n--){
        const other=this.enemies[n]
        if(other!==e&&other.id==='vanguard'&&Math.hypot(other.x-e.x,other.y-e.y,other.z-e.z)<=6)
          this.damage(other,Math.round(w.damage*.4))
      }
    }
    if (this.ranks[2] && e.hp > 0) {
      // Refresh duration, preserving time to the next tick even under rapid fire.
      e.burn ??= {ticks:0, left:burnInterval, weapon:i}
      e.burn.ticks = burnTicks
      e.burn.weapon = i
    }
    if (this.ranks[0]) this.spread('split', e, i, w, this.ranks[0])
    if (this.ranks[1]) this.spread('chain', e, i, w, this.ranks[1])
    return actual
  }

  // Secondary hits never proc another card or inherit the primary weak hit.
  // Scan the live list after each kill. Equal distances use spawn order.
  private spread(kind: 'split'|'chain', primary: Enemy, weapon: number, w: typeof weapons[number], count: number) {
    const chain = kind === 'chain'
    const power = w.damage * (chain ? chainPercent : splitPercent) / 100
    const struck = [primary]
    let source = primary
    for (let n=0; n<count; n++) {
      let target: Enemy | undefined
      let best = Infinity
      for (const other of this.enemies) {
        if (other.hidden || struck.includes(other)) continue
        const d = (other.x-source.x)**2 + (other.y-source.y)**2 + (other.z-source.z)**2
        if (chain ? d > chainRange**2 : other.x**2 + other.z**2 > w.range**2) continue
        if (d < best) {
          best = d
          target = other
        }
      }
      if (!target) break
      struck.push(target)
      const armor = target.def.armor * (1 - w.armorPenetration)
      const amount = this.damage(target, Math.round(power * (1 - armor)))
      this.onEffect?.(kind, source, target, amount, weapon)
      if (chain) source = target
    }
  }

  private damage(e: Enemy, amount: number) {
    if(this.state!=='combat'||e.hp<=0)return 0
    if(e.elite||e.strategy)amount=this.challenge.mitigate(e,amount)
    if(amount>0&&this.battle?.shielded(e))amount=Math.max(1,Math.round(.8*amount))
    if(e.guards)amount=Math.max(1,Math.round(amount*(1-.32*e.guards)))
    if(e.seals)amount=Math.max(1,Math.round(amount*(1-(e.def.isBoss?balance.abyss.bossReduction:balance.abyss.shieldReduction))))
    else if(this.unified&&e.id==='demon_emperor'&&e.seals===0)
      amount=Math.round(amount*(1+balance.campaignPressure.abyss.exposedBonus))
    const actual = Math.min(amount, e.hp)
    e.hp -= actual
    if(actual>0){
      e.struckAt=e.age
      e.shock=Math.min(1,actual/Math.max(1,e.maxHp)*2.6)
    }
    if (e.hp === 0) {
      // Snapshot the break before retire can reuse this object for a recruit.
      if(this.frost&&e.frozen>0){
        this.frost.broken++
        this.onShatter?.(e)
      }
      if(e.id==='naval_shell'){
        // Intercepting a shot protects the wall. It cannot chain kills,
        // grant gold, leave wrecks, or progress a campaign objective.
        this.retire(e)
        return actual
      }
      this.combo++
      this.comboLeft=4
      const bonus=e.id==='vanguard'||e.launch?0:Math.min(5,this.combo-1)
      const loot=this.unified?passGold(this.campaign,e.def.rewardGold,bonus):e.def.rewardGold+bonus
      const extra=this.unified?passGold(this.campaign,0,bonus):bonus
      if(this.battle){
        const coins=this.battle.gold(loot-extra),streak=this.battle.gold(extra)
        this.comboBonus+=streak
        this.gold+=coins+streak
        this.battle.fallen(e)
      }else{
        this.comboBonus+=extra
        this.gold+=loot
      }
      if(e.elite){
        this.challenge.elites++
        this.gold+=50
        this.gems++
        this.announce('Hạ tinh anh · +50 Kim Nguyên · +1 Linh Thạch')
      }
      if(countsForVictory(e)){
        this.onFallen?.(e)
        if(this.unified)this.director.fallen(this,e)
      }
      if(e.def.isBoss||e.miniBoss)this.gems++
      else if(e.def.behavior==='dive_emerge_attack'||e.id==='siege_ram'||e.id==='bull_demon'||e.id==='catapult'||e.id==='venom_bloom'||e.id==='sword_circle'||e.id==='abyss_ward')this.gems+=this.battle?.gem()??1
      if(e.miniBoss&&!this.mountain)this.notify(e.def.name+' đã gục · +1 Linh Thạch')
      // Keep positions, never pooled Enemy references. Retain a sparse
      // footprint for the camera pass through the middle of the field.
      if(countsForVictory(e)&&e.z<=-7&&e.z>=-78){
        const heavy=!!e.def.isBoss||e.id==='catapult'||e.id==='bull_demon'||e.id.endsWith('ship')
        if(heavy||!this.wrecks.some(w=>(w.x-e.x)**2+(w.z-e.z)**2<7)){
          this.wrecks.push({x:e.x,z:e.z,lane:e.def.lane,heavy})
          if(this.unified&&this.wrecks.length>80)this.wrecks.shift()
        }
      }
      if(this.invasion){
        if(creature(e)==='crawler')this.scar('body',e.x,e.z,e.uid)
        const notice=this.invasion.killed(e,this.enemies)
        if(notice)this.notify(notice)
      }
      if(e.landing)this.stream?.fleet?.intercept(e,this.run.seconds,this.enemies)
      if(e.id==='transport_ship'||e.id==='light_warship')this.onSink?.(e)
      this.retire(e)
      if(this.assault){
        if(countsForVictory(e))this.kills++
        if(e.def.isBoss&&(!this.unified||e.id===fronts[this.campaign].boss))this.bossSlain=true
      }
      if(e.id==='abyss_ward'&&!linkWards(this.enemies))this.notify('Đã phá hết Ma Ấn!')
      this.checkClear()
    }
    return actual
  }

  private contact(e:Enemy,element:Element,power:number){
    if(!this.unified||e.launch||e.hidden||e.hp<=0)return power
    const now=this.run.seconds
    const reaction=imprint(e,element,now)
    if(!reaction)return power
    this.elements.note(reaction,now)
    if(counter(e,4))this.onRitual?.(e,'break')
    this.onReaction?.(e,element)
    return Math.round(power*reaction.multiplier)
  }

  skill(i: number, visible?: (e: Enemy) => boolean, aim?: (e:Enemy)=>number) {
    const skill = skills[i]
    if (this.state !== 'combat' || !Number.isInteger(i) || !skill || this.cooldowns[i]) return false
    const charged=i===3&&this.ultimate>=100
    const free=charged||this.director.free
    if (!free&&this.mana < skill.manaCost) {
      this.notify('Không đủ linh lực')
      return false
    }
    const targets = this.enemies.filter(e => e.hp>0&&!e.hidden && (i === 0 || i===3 || !visible || visible(e)))
    if (!targets.length&&!(i===0&&this.breach.target)) {
      this.notify('Chưa có mục tiêu')
      return false
    }
    this.notify(skill.name)
    if(this.unified)this.challenge.casts|=1<<i
    if(charged&&!this.director.free)this.ultimate=0
    if(!free)this.mana -= skill.manaCost
    if(i===0)this.director.ice++
    this.cooldowns[i] = this.cooldown(i)
    if(i===3&&this.assault){
      const chosen=lockSwords(targets,this.mountain,visible,aim)
      this.rain=new SwordRain(chosen)
      this.onSalvo?.(i,chosen)
    }else if(i>=2){
      if(i===2&&aim)targets.sort((a,b)=>aim(a)-aim(b))
      else targets.sort((a,b)=>Number(b.critical)-Number(a.critical)||b.z-a.z)
      const {x,y,z,def}=targets[0]
      const chosen=targets.slice(0,i===2?1:8)
      if(this.assault&&i===2)this.meteor=new MeteorField(chosen[0],this.mountain)
      else this.salvos.push({i,x,y,z,air:def.lane==='sky',ids:chosen.map(e=>e.uid),left:.55,tick:0})
      this.onSalvo?.(i,chosen)
    }else if (i === 0) {
      this.breach.freeze(frostDuration)
      if(this.assault)this.frost={age:0,locked:targets.length,broken:0}
      for (const e of targets){
        if(this.state!=='combat')break
        e.frozen=e.coldWard?frostDuration*.4:frostDuration
        // Ice has no base damage. When used as a finisher, shatter the
        // stored element rather than giving the whole field free damage.
        if(this.unified&&!e.launch){
          const damage=this.contact(e,'frost',40)
          if(damage>40)this.damage(e,this.spellDamage(damage))
        }
      }
      this.advancePass()
    } else if(this.assault){
      this.storm=new ThunderChain(targets,aim)
    } else {
      targets.sort((a,b) => Number(b.critical)-Number(a.critical) || b.z-a.z)
      for (const e of targets.slice(0,balance.lightningTargets)) this.damage(e,this.spellDamage(balance.lightningDamage))
    }
    return true
  }

  private advanceStorm(dt:number){
    const storm=this.storm!
    storm.age+=dt
    if(storm.age>=stormEnd-1e-9){this.storm=undefined;return}
    if(storm.pulse>=storm.ids.length||storm.age+1e-9<contactTime(storm.pulse))return
    const i=storm.pulse++
    const e=this.enemies.find(unit=>unit.uid===storm.ids[i])
    if(!e||!e.hp||e.hidden){
      storm.nodes[i].missed=true
      return
    }
    storm.follow(this.enemies)
    const before=this.kills
    storm.total+=this.damage(e,this.contact(e,'storm',this.spellDamage(balance.lightningDamage)))
    storm.kills+=this.kills-before
    storm.hits++
    this.onStormHit?.(e,storm.hits===1)
  }

  private advanceRain(dt:number){
    const rain=this.rain!
    rain.age+=dt
    if(rain.age>=rainEnd){this.rain=undefined;return}
    const wave=rain.wave
    if(wave>=rainTimes.length||rain.age+1e-9<rainTimes[wave])return
    rain.wave++
    const power=this.spellDamage(balance.swordDamage*rainPower[wave])
    let first=true
    for(let j=wave;j<rain.ids.length;j+=rainTimes.length){
      const e=this.enemies.find(t=>t.uid===rain.ids[j])
      if(!e||e.hidden||e.hp<=0)continue
      const before=this.kills
      const amount=this.damage(e,this.contact(e,'swords',power))
      if(this.unified&&amount&&e.hp>0)launch(e,.66)
      rain.total+=amount
      rain.hits++
      rain.kills+=this.kills-before
      this.onSpellHit?.(e,amount,first,wave)
      if(this.state!=='combat')return
      first=false
    }
  }

  private advanceMeteor(dt:number){
    const field=this.meteor!
    field.age+=dt
    if(field.age>=fieldEnd){this.meteor=undefined;return}
    if(field.age+1e-9<field.next)return
    if(!field.pulse&&field.at.lane==='land')this.scar('crater',field.at.x,field.at.z,field.uid)
    const power=this.spellDamage(field.power)
    // Snapshot before retire() removes killed targets from the live list.
    for(const e of this.enemies.filter(e=>field.covers(e))){
      const before=this.kills
      const amount=this.damage(e,field.pulse<=1?this.contact(e,'fire',power):power)
      if(this.unified&&field.pulse<=1&&amount&&e.hp>0)launch(e,field.pulse?.57:1)
      field.record(e.uid,amount,this.kills-before)
      this.onSpellHit?.(e,amount,field.pulse===0)
      if(this.state!=='combat')return
    }
    field.pulse++
  }

  private advanceSalvos(dt:number){
    for(let j=this.salvos.length-1;j>=0;j--){
      const cast=this.salvos[j]
      if((cast.left-=dt)>1e-9)continue
      const fire=cast.i===2
      if(fire&&!cast.tick)this.scar('crater',cast.x,cast.z,cast.ids[0])
      const targets=this.enemies.filter(e=>!e.hidden&&(fire?
        Math.hypot(e.x-cast.x,e.z-cast.z,cast.air||e.def.lane==='sky'?e.y-cast.y:0)<=12:cast.ids.includes(e.uid)))
      for(const e of targets){
        if(this.state!=='combat')return
        const base=fire?(cast.tick?balance.meteorBurn:balance.meteorDamage):balance.swordDamage
        const amount=this.damage(e,this.spellDamage(base))
        this.onSpellHit?.(e,amount,cast.tick===0)
        if(this.state!=='combat')return
      }
      if(!fire||++cast.tick===4)this.salvos.splice(j,1)
      else cast.left+=.6
    }
  }

  private reinforcement(id:string,a:Arrival){
    const e=this.spawn(id,a.from)
    if(!a.seconds)return e
    // Join each distinct flight trace at its natural starting radius.
    if(e.def.lane==='land'){
      e.z=-a.from
      if(this.abyss)march(e,0)
      else if(this.grove)this.forest.move(e,0)
      else ground(e,0)
    }
    e.arrival={...a,from:-e.z,x:e.x,y:e.y}
    if(this.unified&&e.def.lane==='sky')e.arrival.start={x:e.x*a.depth/-e.z,y:e.y+8}
    runIn(e)
    return e
  }

  private spawn(id: string, depth = 65, caster?:Enemy) {
    const def = definitions.get(id)!
    const e = this.pool.pop() ?? {} as Enemy
    e.uid = ++this.uid
    e.elite=e.strategy=undefined
    e.omenScale=e.omen=e.coldWard=undefined
    e.struckAt=e.shock=undefined
    e.warband=e.mark=e.toss=e.awakening=undefined
    e.id = id
    e.def = def
    e.tactic=e.leap=e.climb=e.evade=e.rallied=undefined
    e.guardFor=e.guards=e.route=e.sidestep=undefined
    e.hp = e.maxHp = def.hp
    e.age = e.frozen = e.phase = 0
    e.lastSurge = undefined
    e.arrival=undefined
    e.reserve=undefined
    e.landing=e.beach=e.blocked=e.heading=e.plunge=undefined
    e.miniBoss=undefined
    e.burn = undefined
    e.slowed=e.towerBurn=undefined
    e.z = -depth
    e.field=this.mountain
    e.offset=undefined
    e.stop=undefined
    e.launch=undefined
    e.blades=undefined
    e.seals=e.breakHits=undefined
    if(id==='firestone'||id==='naval_shell'||this.heaven)e.track=0
    else if(def.lane==='sky'){
      e.track=airTracks[this.nextFlyer++%airTracks.length]
      if(this.unified)e.track=airTracks.find(t=>!this.enemies.some(r=>r.id===id&&r.track===t))??e.track
    }
    else if(this.mountain){
      this.army.place(e,this.wave)
      if(this.assault&&id==='mountain_king')e.track=-1.25
      if(this.unified&&id==='bull_demon')e.track=this.enemies.some(r=>r.id===id&&r.track>0)?-3.8:3.8
      if(this.assault&&id==='cavalry'){
        const tracks=this.unified&&this.wave===2?[-3,3]:[0,-3,3,-5,5]
        e.track=tracks.find(t=>!this.enemies.some(r=>r.id===id&&r.track===t))??e.track
      }
      if(this.assault&&id==='catapult'){
        const left=this.enemies.some(r=>r.id===id&&r.stop===38)
        e.track=left?-2.8:-6.6
        e.stop=left?52:38
      }
      e.def=beasts.get(creature(e))??beasts.get(id)??def
    }
    else e.track=def.isBoss?0:(++this.formation*3)%5-2
    if(id==='light_warship'||id==='transport_ship'){
      // Reserve the center of the bay for the dragon's chest and claws.
      e.track=this.wave===10?2:shipTracks[this.nextShip++ % shipTracks.length]
      if(this.assault)e.track=berth(this.enemies)??e.track
    }
    e.hidden = e.weak = e.critical = false
    e.attack = def.behavior==='siege_ram'||id==='catapult'||id==='bull_demon'?balance.siege.firstStrike:def.isBoss ? balance.boss.period : balance.firstStrikeDelay
    if(this.abyss&&def.lane==='land'){
      this.demons.place(e,this.assault||this.wave===5||this.wave===10,this.enemies)
      // The marshal may survive until the emperor arrives. Keep their lanes distinct.
      if(this.unified&&id==='blood_marshal'){e.track=2.2;e.stop=36;march(e,0)}
    }else if(this.heaven)this.sky.place(e,this.assault||this.wave===10)
    else if(this.grove&&def.lane==='land')this.forest.place(e,this.assault||this.wave===10)
    else if (def.lane === 'land'){
      ground(e,0)
      e.weak=id==='bull_demon'
    }
    else if(id==='firestone')e.attack=balance.siege.flightTime
    else if(id==='naval_shell')e.attack=0 // discharge supplies its launch point
    else if (def.lane === 'sky') fly(e)
    else sea(e,0,this.beach)
    if(this.assault){
      // The short assault and the longer ten-wave pass use different siege budgets.
      if(this.abyss&&!def.isBoss){
        const guard=this.unified&&this.wave>=7&&id==='dread_guard'
        e.hp=e.maxHp=Math.ceil(e.hp*(guard?balance.campaignPressure.abyss.guardHealth:.65))
      }
      if(this.unified&&id==='cloud_fox')e.hp=e.maxHp=Math.ceil(e.hp*balance.campaignPressure.heaven.foxHealth)
      const scale=this.unified?this.plan.damage:this.abyss?.5:this.mountain?.31:.75
      // The phoenix deals its damage through launched blades. Its summoned
      // foxes keep ordinary troop damage, as do blades from sword circles.
      const source=id==='sky_blade'?caster?.id:id
      const power=this.unified&&source===fronts[this.campaign].boss?balance.campaignPressure[this.campaign].bossPower:1
      if(def.fortressDamage)e.def={...e.def,fortressDamage:Math.round(def.fortressDamage*scale*power)}
      if(this.unified&&countsForVictory(e))this.challenge.recruit(this,e)
    }
    this.enemies.push(e)
    if(this.abyss&&def.lane==='land')linkWards(this.enemies)
    return e
  }

  private retire(e: Enemy) {
    this.enemies.splice(this.enemies.indexOf(e),1)
    this.pool.push(e)
  }

  private clearSpells(){
    this.frost=undefined
    this.rain=undefined
    this.meteor=undefined
    this.storm=undefined
    this.salvos.length=0
  }

  private checkClear() {
    if (this.state !== 'combat' || this.remaining || this.unified&&this.wave!==finalWave) return
    const clearReward=this.unified?balance.campaignRewards[this.campaign].clear:balance.waveBonus
    this.gold += clearReward
    if(this.unified)this.challenge.reward(this,true)
    if(this.grove)this.forest=new Grove()
    this.state = this.assault||this.wave === this.stage.waves.length ? 'victory' : 'intermission'
    if(this.assault){
      this.stream=undefined
      this.clearSpells()
      this.enemies.length=0
    }
    this.notify('Thủ thành thành công! +' + clearReward + ' Kim Nguyên')
    this.intermissionLeft = this.stage.intermissionSeconds
    this.slots.forEach((s,i) => {
      s.ammo = weapons[i].magazineSize
      s.reload = s.wait = 0
    })
  }

  private boss(e: Enemy, dt: number) {
    const b = balance.boss
    if (!e.phase && e.hp <= e.maxHp * b.summonAt) {
      e.phase = 1
      this.notify('Long Vương triệu hồi viện binh!')
      if(this.stream?.fleet)this.stream.fleet.summon()
      else for (const id of b.summons) this.spawn(id)
    }
    if (e.hp <= e.maxHp * b.rageAt) e.phase = 2
    e.attack -= dt
    if (e.attack <= 1e-9) {
      this.hurt(e.def.fortressDamage * b.waveMultiplier)
      this.onThreat?.('strike',e)
      e.lastSurge=e.age
      e.attack = e.phase === 2 ? b.ragePeriod : b.period
    }
    e.critical = e.attack <= b.warning
    e.weak = e.critical || e.phase === 2
  }

  private siege(e:Enemy,dt:number,ready:boolean){
    const b=balance.siege
    if(e.def.isBoss){
      if(!e.phase&&e.hp<=e.maxHp*balance.boss.summonAt){
        e.phase=1
        if(this.invasion){
          this.invasion.callRaid()
          this.notify('Thiết Giáp Vương triệu hồi phục binh!')
        }else{
          this.notify('Viện binh đang tiến vào cánh trái!')
          for(const id of b.summons)this.spawn(id)
        }
      }
      if(e.hp<=e.maxHp*balance.boss.rageAt)e.phase=2
    }
    if(ready){
      e.attack-=dt
      if(e.attack<=1e-9){
        if(e.id==='catapult'){
          const stone=this.spawn('firestone')
          stone.x=e.x+1.4
          stone.y=e.y+9.8
          stone.z=e.z+1
          stone.launch={x:stone.x,y:stone.y,z:stone.z}
          this.onThreat?.('launch',e)
        }else{
          this.hurt(e.def.fortressDamage)
          this.onThreat?.('strike',e)
        }
        e.lastSurge=e.age
        e.attack=e.id==='catapult'?b.throwPeriod:e.id==='bull_demon'?b.smashPeriod:e.phase===2?b.ragePeriod:b.period
      }
    }
    e.critical=ready&&e.attack<=b.warning
    e.weak=e.id==='bull_demon'||(e.id!=='catapult'&&(e.critical||e.phase===2))
  }

  private poison(e:Enemy,dt:number,ready:boolean){
    if(e.def.isBoss){
      if(!e.phase&&e.hp<=e.maxHp*balance.boss.summonAt){
        e.phase=1
        this.spawn('shade')
        this.spawn('shade')
      }
      if(e.hp<=e.maxHp*balance.boss.rageAt)e.phase=2
    }
    if(ready&&this.forest.cast(e,dt))this.onThreat?.('strike',e)
  }

  private advance(e: Enemy, dt: number, holding:boolean) {
    const elapsed=dt
    if(e.slowed)dt=towerStep(e,dt)
    const frozen = e.frozen > 0
    const engaged=!holding&&!frozen&&this.command.intercept(e,dt)
    let ready = false
    if (frozen) {
      e.frozen = e.frozen <= dt+1e-9 ? 0 : e.frozen-dt
    } else if(!holding&&!engaged) {
      e.age += dt
      if(e.id==='vanguard'&&this.invasion)ready=this.invasion.move(e,dt)
      else if(e.landing){
        if(this.stream!.fleet!.advance(e,dt,this.enemies)){this.retire(e);return}
      }
      else if(e.reserve){
        if(this.beach)sea(e,dt,true)
        else advanceReserve(e,dt)
      }
      else if(e.arrival)runIn(e)
      else if(e.beach)ready=runAshore(e,dt,this.enemies)
      else if(e.def.lane==='land'){
        const move=this.assault?marchTime(e,this.enemies,dt)*(e.rallied?1.24:1):dt
        ready=this.abyss?march(e,move):this.grove?this.forest.move(e,move):ground(e,move)
      }
      else if(e.def.lane==='sea')ready=sea(e,dt,this.beach)
    }
    const burn = e.burn
    if (burn && !e.hidden && (burn.left -= elapsed) <= 1e-9) {
      burn.left += burnInterval
      if (--burn.ticks === 0) e.burn = undefined
      const amount = this.damage(e, burnDamage * this.ranks[2])
      this.onEffect?.('burn', e, e, amount, burn.weapon)
      if (e.hp === 0) return
    }
    if (frozen||holding||engaged||e.arrival||e.toss) return
    if(e.def.behavior==='abyss_slam'||e.id==='abyss_ward'){
      if(advanceAbyss(e,dt,ready,id=>this.spawn(id))){
        this.hurt(e.def.fortressDamage)
        this.onThreat?.('strike',e)
      }
      return
    }
    if(e.def.behavior==='sword_fan'){
      if(volley(e,dt,id=>this.spawn(id,undefined,e)))this.onThreat?.('launch',e)
      return
    }
    if(e.launch){
      let landed:boolean
      if(e.id==='sky_blade')landed=bladeFlight(e)
      else if(e.id==='naval_shell')landed=sailShot(e)
      else{
        const p=e.launch,t=Math.min(1,e.age/balance.siege.flightTime)
        e.attack=Math.max(0,balance.siege.flightTime-e.age)
        e.x=p.x*(1-t)+1.8*t
        e.z=p.z*(1-t)-3*t
        e.y=p.y*(1-t)+5.4*t+10*t*(1-t)
        landed=t>=1
      }
      if(landed){
        this.hurt(e.def.fortressDamage)
        this.onThreat?.('strike',e)
        this.retire(e)
        if(this.hp>0)this.checkClear()
      }
      return
    }
    if (e.def.lane === 'sky') {
      if (e.id==='cloud_fox'?glide(e):fly(e)) {
        this.hurt(e.def.fortressDamage)
        this.onThreat?.('strike',e)
      }
      return
    }
    const attackTime=dt*(1+this.pressure*.12)*(e.rallied?1.26:1)
    if (e.def.behavior==='siege_ram'||e.id==='catapult'||e.id==='bull_demon')return this.siege(e,attackTime,ready)
    if(e.def.behavior==='poison')return this.poison(e,dt,ready)
    if (e.def.isBoss) return this.boss(e,dt)
    if (!ready || e.hidden) return
    if (e.def.behavior === 'sea_approach_deploy') {
      this.notify('Quân địch đã đổ bộ!')
      for (let j=0; j<balance.landingTroops; j++) this.spawn('infantry',24+j*2)
      this.retire(e)
      return
    }
    e.attack -= attackTime
    if(this.beach&&e.id==='light_warship'){
      e.critical=e.attack<=chargeSeconds
      if(e.attack<=1e-9){
        discharge(e,this.spawn('naval_shell'))
        this.onThreat?.('launch',e)
      }
      return
    }
    if (e.attack <= 0) {
      this.hurt(e.def.fortressDamage)
      this.onThreat?.('strike',e)
      if(e.route){this.retire(e);return}
      e.attack = this.unified&&e.id==='vanguard'?crawlerPeriod:balance.attackPeriod
    }
    e.critical = e.attack < 1.2
  }

  update(seconds: number) {
    if (!Number.isFinite(seconds) || seconds < 0) return
    this.repeater.cancelShot()
    do {
      if (this.state !== 'combat' && this.state !== 'intermission') return
      if(this.unified&&this.state==='intermission')return
      const holding=this.musterLeft>0
      const thaw=this.frost?frostDuration-this.frost.age:Infinity
      const dt = this.state === 'intermission' ? seconds : Math.min(seconds,1/30,this.musterLeft||Infinity,thaw)
      if(this.unified)this.run.seconds+=dt
      seconds -= dt
      this.noticeTime -= dt
      this.mana = Math.min(this.maxMana,this.mana+dt*(balance.manaPerSecond+this.ranks[5]))
      for (let i=0; i<this.cooldowns.length; i++) this.cooldowns[i] = this.cooldowns[i] <= dt+1e-9 ? 0 : this.cooldowns[i]-dt
      if (this.state === 'intermission') {
        this.intermissionLeft = Math.max(0,this.intermissionLeft-dt)
        continue
      }
      for (let i=0; i<this.slots.length; i++) {
        const s = this.slots[i]
        s.wait = s.wait <= dt+1e-9 ? 0 : s.wait-dt
        if (s.reload && (s.reload -= dt) <= 1e-9) {
          s.reload = 0
          s.ammo = weapons[i].magazineSize
        }
      }
      if(holding){
        this.musterLeft=this.musterLeft<=dt+1e-9?0:this.musterLeft-dt
        if(!this.musterLeft)this.notify('Đại quân tiến công!')
      }else this.elapsed+=dt
      if(this.comboLeft>0&&(this.comboLeft-=dt)<=1e-9){
        this.combo=this.comboBonus=this.comboLeft=0
      }
      const schedule = this.schedule
      if(this.poisoned){
        this.hurt(this.forest.tick(dt))
        if(!this.hp){this.state='defeat';this.clearSpells();return}
      }
      this.battle?.update(this,dt)
      if(this.stream){
        if(!this.battle?.rest&&this.stream.update(holding?0:dt*this.director.pace*(this.battle?.pace??1),this.kills,this.enemies,this.unified?this.wave:0,this.battle?.bossReady??true)){
          this.notify(this.battle?this.bossName+' xuất trận!':this.unified?this.plan.orders[finalWave-1]:this.bossName+' xuất hiện! Hạ trùm hoặc đủ '+this.quota+' mạng')
        }
      }else while (schedule[this.cursor]?.time <= this.elapsed+1e-9) this.spawn(schedule[this.cursor++].id)
      if(this.storm)this.advanceStorm(dt)
      if(this.state!=='combat')return
      if(this.rain)this.advanceRain(dt)
      if(this.state!=='combat')return
      if(this.meteor)this.advanceMeteor(dt)
      if(this.state!=='combat')return
      this.advanceSalvos(dt)
      if(this.state!=='combat')return
      if(this.mountain&&!this.invasion)this.army.advance(this.enemies)
      const moving=this.unified&&!holding&&dt>0
      if(moving){
        this.director.update(this,dt)
        if(this.state!=='combat')return
      }
      if(moving)this.warband.beforeMove(this)
      for (let i=this.enemies.length-1; i>=0; i--) {
        const enemy=this.enemies[i],warned=enemy.critical,iced=enemy.frozen>0
        if(moving&&enemy.elite)this.challenge.tick(enemy,dt)
        if(enemy.toss)enemy.y-=enemy.toss.lift
        this.advance(enemy,dt,holding)
        if(this.state!=='combat')return
        if(enemy.toss&&enemy.hp>0)stepArc(enemy,iced?0:dt)
        if(moving&&!iced&&enemy.def.isBoss&&enemy.id===fronts[this.campaign].boss){
          const action=awaken(enemy,dt)
          if(action==='release'){
            this.challenge.ritual(this,enemy)
            this.hurt(unleash(this.campaign,enemy,id=>this.spawn(id,undefined,enemy)))
            enemy.lastSurge=enemy.age
          }
          if(action)this.onRitual?.(enemy,action)
        }
        if(!warned&&enemy.critical&&enemy.hp>0&&!enemy.hidden)this.onThreat?.('warning',enemy)
        if (this.hp <= 0) {
          this.hp = 0
          this.state = 'defeat'
          this.clearSpells()
          return
        }
      }
      if(moving){
        this.warband.update(this,dt)
        this.command.update(this,dt,Game.assist)
        if(this.state!=='combat')return
        this.garrison.update(this,dt,Game.assist)
        if(this.state!=='combat')return
        this.hurt(this.breach.update(this,towerStep(this.breach.target,dt)))
        if(!this.hp){this.state='defeat';this.clearSpells();return}
      }
      if(this.frost&&(this.frost.age+=dt)>=frostDuration-1e-9)this.frost=undefined
      this.advancePass()
    } while (seconds > 1e-9)
    this.storm?.follow(this.enemies)
  }
}


