import stage from '../tran-ma-quan-spec/specs/waves-hai-long-quan.json'
import map from '../tran-ma-quan-spec/specs/battlefield-hai-long-quan.json'
import { weapons } from '../tran-ma-quan-spec/specs/weapons.json'
import { enemies as types } from '../tran-ma-quan-spec/specs/enemies.json'
import { skills } from '../tran-ma-quan-spec/specs/skills.json'
import balance from './balance.json'
import {
  burnDamage, burnInterval, burnTicks, cards, chainPercent, chainRange,
  maxTier, offerIds, splitPercent, tierCost, weaponStats,
} from './progression'

type State = 'menu' | 'preparation' | 'combat' | 'paused' | 'intermission' | 'victory' | 'defeat'
type Definition = typeof types[number]
export interface Enemy {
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
  age: number
  attack: number
  lastSurge?: number
  burn?: {ticks:number, left:number, weapon:number}
  phase: number
}

const definitions = new Map(types.map(def => [def.id, def]))
// Keep a hull's lane reserved until the next wave, including the time it sinks.
const shipTracks = [0,1,-1,2] as const
const schedules = stage.waves.map(wave => wave.groups.flatMap(group => {
  if (definitions.get(group.enemyId)?.lane !== group.lane) throw Error('Unknown enemy or lane: ' + group.enemyId)
  return Array.from({length:group.count}, (_, i) => ({time:i*group.interval, id:group.enemyId}))
}).sort((a,b) => a.time - b.time))

// Positions are feet at stage datum. Positive depth points along camera forward (-Z).
function ground(e: Enemy, dt: number) {
  const charging = e.def.behavior === 'ground_charge' && -e.z < balance.chargeDistance
  const stop = e.def.behavior === 'ranged_stop_and_attack' ? 32 : 12
  e.z = Math.min(-stop, e.z + e.def.speed * dt * (charging ? balance.chargeMultiplier : 1))
  e.x = .4 * e.z + e.track * 1.4
  e.y = 1
  e.critical = charging || -e.z < stop + 4
  return e.z === -stop
}

function sea(e: Enemy, dt: number) {
  const deploy = e.def.behavior === 'sea_approach_deploy'
  const stop = e.def.isBoss ? 34 : deploy ? 16 : 23
  e.z = Math.min(-stop, e.z + e.def.speed * dt)
  const ship = e.id === 'transport_ship' || e.id === 'light_warship'
  // Space the full-width hulls across the bay. Keep the inner berth clear of
  // the causeway near shore. Forward speed and landing distance stay the same.
  const offset = ship ? e.track * 8.6 + Math.max(0, .38 * e.z + 10.9) : e.track * 1.55
  e.x = -.38 * e.z + offset + Math.sin((65+e.z)*.12)*.9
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
  state: State = 'menu'
  wave = 1
  hp = stage.fortressMaxHp
  gold = 0
  gems = 0
  level = 1
  tiers = weapons.map(() => 1)
  ranks = cards.map(() => 0)
  picked = -1
  onThreat?: (kind:'warning'|'strike', enemy:Enemy) => void
  onEffect?: (kind:'split'|'chain'|'burn', source:Enemy, target:Enemy, damage:number, weapon:number) => void
  mana = 100
  weapon = 0
  cooldowns = skills.map(()=>0)
  ultimate=0
  combo=0
  comboLeft=0
  comboBonus=0
  onSalvo?: (i:number,targets:Enemy[])=>void
  onSpellHit?: (e:Enemy,amount:number,first:boolean)=>void
  private salvos:{i:number,x:number,z:number,ids:number[],left:number,tick:number}[]=[]
  enemies: Enemy[] = []
  intermissionLeft = 0

  private previous: State = 'menu'
  private elapsed = 0
  private cursor = 0
  private uid = 0
  private formation = 0
  private nextShip = 0
  private pool: Enemy[] = []
  private notice = ''
  private noticeTime = 0
  private slots = weapons.map(w => ({ammo:w.magazineSize, reload:0, wait:0}))

  get remaining() {
    // Restoring a reward screen does not replay its spawn schedule.
    if (this.state === 'intermission' || (this.state === 'paused' && this.previous === 'intermission')) return 0
    return this.enemies.length + schedules[this.wave-1].length - this.cursor
  }
  get ammo() { return this.slots[this.weapon].ammo }
  get reloadLeft() { return this.slots[this.weapon].reload }
  get fireWait() { return this.slots[this.weapon].wait }
  get upgradeCost() { return balance.upgradeBaseCost * this.level }
  get offers() { return this.state === 'intermission' ? offerIds(this.wave, this.ranks, this.picked) : [] }
  get message() {
    for (const e of this.enemies) {
      if (e.def.isBoss && e.critical) return 'Sóng thần! Bắn vào điểm yếu'
    }
    return this.noticeTime > 0 ? this.notice : ''
  }

  private notify(text: string) {
    this.notice = text
    this.noticeTime = 2
  }

  start() {
    const {uid, onEffect, onThreat,onSalvo,onSpellHit} = this
    Object.assign(this, new Game())
    this.uid = uid
    this.onEffect = onEffect
    this.onThreat = onThreat
    this.onSalvo=onSalvo
    this.onSpellHit=onSpellHit
    this.state = 'preparation'
  }

  next() {
    if (this.state === 'intermission') this.wave++
    else if (this.state !== 'preparation') return
    this.picked = -1
    this.combo=this.comboLeft=this.comboBonus=0
    this.salvos.length=0
    this.elapsed = this.cursor = this.intermissionLeft = this.nextShip = 0
    this.state = 'combat'
    this.notify(stage.waves[this.wave-1].isBossWave ? 'Hải Long Vương xuất hiện!' : 'Đợt ' + this.wave)
    this.update(0)
  }

  pause() {
    if (this.state === 'combat' || this.state === 'intermission' || this.state === 'preparation') {
      this.previous = this.state
      this.state = 'paused'
    }
  }
  resume() {
    if (this.state === 'paused') this.state = this.previous
  }

  repair() {
    const f = map.fortress
    if (this.state !== 'intermission' || this.gold < f.repairCost || this.hp >= f.maxHp) return false
    this.hp = Math.min(f.maxHp, this.hp + f.repairAmount)
    this.gold -= f.repairCost
    return true
  }

  upgrade() {
    if (this.state !== 'intermission' || this.gold < this.upgradeCost) return false
    this.gold -= this.upgradeCost
    this.level++
    return true
  }

  pickCard(id: number) {
    if (this.picked !== -1 || !this.offers.includes(id)) return false
    this.ranks[id]++
    this.picked = id
    return true
  }

  evolve(i: number) {
    const tier = this.tiers[i]
    if (this.state !== 'intermission' || !Number.isInteger(i) || !tier || tier >= maxTier) return false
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
    if ((this.state === 'combat' || this.state === 'preparation') && weapons[i]) this.weapon = i
  }

  reload() {
    const slot = this.slots[this.weapon]
    const w = this.stats(this.weapon)
    if (this.state === 'combat' && !slot.reload && slot.ammo < w.magazineSize) slot.reload = w.reloadSeconds
  }

  fire() {
    const slot = this.slots[this.weapon]
    if (this.state !== 'combat' || slot.wait || slot.reload || !slot.ammo) return false
    slot.wait = 1 / this.stats(this.weapon).fireRatePerSecond
    if (--slot.ammo === 0) this.reload()
    return true
  }

  hit(e: Enemy, i: number, weak: boolean) {
    if (!weapons[i] || this.state !== 'combat' || e.hidden || !this.enemies.includes(e)) return 0
    const w = this.stats(i)
    const armor = e.def.armor * (1 - w.armorPenetration)
    const actual = this.damage(e, Math.round(w.damage * (1 - armor) * (weak ? balance.weakMultiplier : 1)))
    this.ultimate=Math.min(100,this.ultimate+Math.ceil(actual/8)+(weak?5:0))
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
    const actual = Math.min(amount, e.hp)
    e.hp -= actual
    if (e.hp === 0) {
      this.combo++
      this.comboLeft=4
      const bonus=Math.min(5,this.combo-1)
      this.comboBonus+=bonus
      this.gold += e.def.rewardGold+bonus
      if (e.def.isBoss || e.def.behavior === 'dive_emerge_attack') this.gems++
      this.retire(e)
      this.checkClear()
    }
    return actual
  }

  skill(i: number, visible?: (e: Enemy) => boolean, aim?: (e:Enemy)=>number) {
    const skill = skills[i]
    if (this.state !== 'combat' || !Number.isInteger(i) || !skill || this.cooldowns[i]) return false
    const free=i===3&&this.ultimate>=100
    if (!free&&this.mana < skill.manaCost) {
      this.notify('Không đủ linh lực')
      return false
    }
    const targets = this.enemies.filter(e => !e.hidden && (i === 0 || i===3 || !visible || visible(e)))
    if (!targets.length) {
      this.notify('Chưa có mục tiêu')
      return false
    }
    this.notify(skill.name)
    if(free)this.ultimate=0
    else this.mana -= skill.manaCost
    this.cooldowns[i] = skill.cooldownSeconds
    if(i>=2){
      if(i===2&&aim)targets.sort((a,b)=>aim(a)-aim(b))
      else targets.sort((a,b)=>Number(b.critical)-Number(a.critical)||b.z-a.z)
      const {x,z}=targets[0]
      const chosen=targets.slice(0,i===2?1:8)
      this.salvos.push({i,x,z,ids:chosen.map(e=>e.uid),left:.55,tick:0})
      this.onSalvo?.(i,chosen)
    }else if (i === 0) {
      for (const e of targets) e.frozen = skill.durationSeconds!
    } else {
      targets.sort((a,b) => Number(b.critical)-Number(a.critical) || b.z-a.z)
      for (const e of targets.slice(0,balance.lightningTargets)) this.damage(e,balance.lightningDamage)
    }
    return true
  }

  private advanceSalvos(dt:number){
    for(let j=this.salvos.length-1;j>=0;j--){
      const cast=this.salvos[j]
      if((cast.left-=dt)>1e-9)continue
      const fire=cast.i===2
      const targets=this.enemies.filter(e=>!e.hidden&&(fire?
        Math.hypot(e.x-cast.x,e.z-cast.z)<=12:cast.ids.includes(e.uid)))
      for(const e of targets){
        const amount=this.damage(e,fire?(cast.tick?22:105):180)
        this.onSpellHit?.(e,amount,cast.tick===0)
      }
      if(!fire||++cast.tick===4)this.salvos.splice(j,1)
      else cast.left+=.6
    }
  }

  private spawn(id: string, depth = 65) {
    const def = definitions.get(id)!
    const e = this.pool.pop() ?? {} as Enemy
    e.uid = ++this.uid
    e.id = id
    e.def = def
    e.hp = e.maxHp = def.hp
    e.age = e.frozen = e.phase = 0
    e.lastSurge = undefined
    e.burn = undefined
    e.z = -depth
    e.track = def.isBoss ? 0 : (++this.formation * 3) % 5 - 2
    if(id==='light_warship'||id==='transport_ship'){
      // Reserve the center of the bay for the dragon's chest and claws.
      e.track=this.wave===10?2:shipTracks[this.nextShip++ % shipTracks.length]
    }
    e.hidden = e.weak = e.critical = false
    e.attack = def.isBoss ? balance.boss.period : balance.firstStrikeDelay
    if (def.lane === 'land') ground(e,0)
    else sea(e,0)
    this.enemies.push(e)
  }

  private retire(e: Enemy) {
    this.enemies.splice(this.enemies.indexOf(e),1)
    this.pool.push(e)
  }

  private checkClear() {
    if (this.state !== 'combat' || this.remaining) return
    this.gold += balance.waveBonus
    this.state = this.wave === schedules.length ? 'victory' : 'intermission'
    this.notify('Thủ thành thành công! +' + balance.waveBonus + ' Kim Nguyên')
    this.intermissionLeft = stage.intermissionSeconds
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
      for (const id of b.summons) this.spawn(id)
    }
    if (e.hp <= e.maxHp * b.rageAt) e.phase = 2
    e.attack -= dt
    if (e.attack <= 1e-9) {
      this.hp -= e.def.fortressDamage * b.waveMultiplier
      this.onThreat?.('strike',e)
      e.lastSurge=e.age
      e.attack = e.phase === 2 ? b.ragePeriod : b.period
    }
    e.critical = e.attack <= b.warning
    e.weak = e.critical || e.phase === 2
  }

  private advance(e: Enemy, dt: number) {
    const frozen = e.frozen > 0
    let ready = false
    if (frozen) {
      e.frozen = e.frozen <= dt+1e-9 ? 0 : e.frozen-dt
    } else {
      e.age += dt
      ready = e.def.lane === 'land' ? ground(e,dt) : sea(e,dt)
    }
    const burn = e.burn
    if (burn && !e.hidden && (burn.left -= dt) <= 1e-9) {
      burn.left += burnInterval
      if (--burn.ticks === 0) e.burn = undefined
      const amount = this.damage(e, burnDamage * this.ranks[2])
      this.onEffect?.('burn', e, e, amount, burn.weapon)
      if (e.hp === 0) return
    }
    if (frozen) return
    if (e.def.isBoss) return this.boss(e,dt)
    if (!ready || e.hidden) return
    if (e.def.behavior === 'sea_approach_deploy') {
      this.notify('Quân địch đã đổ bộ!')
      for (let j=0; j<balance.landingTroops; j++) this.spawn('infantry',24+j*2)
      this.retire(e)
      return
    }
    e.attack -= dt
    if (e.attack <= 0) {
      this.hp -= e.def.fortressDamage
      this.onThreat?.('strike',e)
      e.attack = balance.attackPeriod
    }
    e.critical = e.attack < 1.2
  }

  update(seconds: number) {
    if (!Number.isFinite(seconds) || seconds < 0) return
    do {
      if (this.state !== 'combat' && this.state !== 'intermission') return
      const dt = this.state === 'intermission' ? seconds : Math.min(seconds,1/30)
      seconds -= dt
      this.noticeTime -= dt
      this.mana = Math.min(100,this.mana+dt*(balance.manaPerSecond+this.ranks[5]))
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
      this.elapsed += dt
      if(this.comboLeft>0&&(this.comboLeft-=dt)<=1e-9){
        this.combo=this.comboBonus=this.comboLeft=0
      }
      const schedule = schedules[this.wave-1]
      while (schedule[this.cursor]?.time <= this.elapsed+1e-9) this.spawn(schedule[this.cursor++].id)
      this.advanceSalvos(dt)
      for (let i=this.enemies.length-1; i>=0; i--) {
        const enemy=this.enemies[i],warned=enemy.critical
        this.advance(enemy,dt)
        if(!warned&&enemy.critical&&enemy.hp>0&&!enemy.hidden)this.onThreat?.('warning',enemy)
        if (this.hp <= 0) {
          this.hp = 0
          this.state = 'defeat'
          return
        }
      }
    } while (seconds > 1e-9)
  }
}


