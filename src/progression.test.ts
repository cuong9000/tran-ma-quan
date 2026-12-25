import { expect, test } from 'vitest'
import { Game } from './game'
import { cards, offerIds, tierCost } from './progression'

function begin(wave=1) {
  const g = new Game()
  g.start()
  g.wave = wave
  g.next()
  return g
}

function clear(g:Game) {
  for(let i=0; i<3000 && g.state==='combat'; i++) {
    const target = g.enemies.find(e=>!e.hidden)
    if(target && g.fire()) g.hit(target,g.weapon,false)
    g.update(.05)
  }
}

test('each intermission allows one of three choices, or a skip, never a reroll',()=>{
  const g = begin()
  expect(g.offers).toEqual([])
  expect(g.pickCard(0)).toBe(false)
  clear(g)
  expect(g.offers).toEqual([0,1,2])
  expect(g.pickCard(3)).toBe(false)
  expect(g.pickCard(2)).toBe(true)
  g.pause()
  g.resume()
  expect(g.pickCard(1)).toBe(false)
  expect(g.ranks).toEqual([0,0,1,0,0,0])
  g.next()
  expect(g.picked).toBe(-1)
  clear(g)
  expect(g.offers).toEqual([3,4,5])
  g.next()
  expect(g.ranks).toEqual([0,0,1,0,0,0])
  g.start()
  expect(g.ranks).toEqual([0,0,0,0,0,0])
})

test('all possible choices and skips keep three distinct, rankable cards over nine rewards',()=>{
  const seen = new Set<string>()
  function check(wave:number,ranks:number[]) {
    if(wave===10) return
    const key = wave + '-' + ranks.join('')
    if(seen.has(key)) return
    seen.add(key)
    const ids = offerIds(wave,ranks)
    if(ids.length!==3 || new Set(ids).size!==3) throw Error('Offer count: '+key)
    check(wave+1,ranks)
    for(const id of ids) {
      if(!cards[id] || ranks[id]>=3) throw Error('Offer rank: '+key)
      const next = ranks.slice()
      next[id]++
      if(offerIds(wave,next,id).join()!==ids.join()) throw Error('Rerolled: '+key)
      check(wave+1,next)
    }
  }
  check(1,cards.map(()=>0))
  expect(seen.size).toBeGreaterThan(100)
})

test('can invest real campaign earnings in a single tier V weapon and defeat the boss',()=>{
  const g = begin()
  let firstMax = 0
  for(let wave=1; wave<=10; wave++) {
    clear(g)
    if(wave===10) break
    expect(g.state).toBe('intermission')
    expect(g.pickCard(g.offers[0])).toBe(true)
    const {gold,gems} = g
    const tier = g.tiers[0]
    const cost = tierCost(tier+1)
    if(g.evolve(0)) {
      expect(g.tiers).toEqual([tier+1,1,1])
      expect(g.gold).toBe(gold-cost.gold)
      expect(g.gems).toBe(gems-cost.gems)
      if(g.tiers[0]===5) firstMax = wave
    } else {
      expect([g.gold,g.gems,g.tiers[0]]).toEqual([gold,gems,tier])
    }
    g.next()
  }
  expect(firstMax).toBe(7)
  expect(g.state).toBe('victory')
  expect(g.offers).toEqual([])
  g.start()
  expect(g.tiers).toEqual([1,1,1])
})

test('evolution requires currency and intermission and applies to independent weapon timers',()=>{
  const g = begin()
  g.gold = 1500
  expect(g.evolve(0)).toBe(false)
  clear(g)
  expect(g.evolve(-1)).toBe(false)
  expect(g.evolve(3)).toBe(false)
  expect(g.evolve(2)).toBe(true)
  expect(g.evolve(2)).toBe(true)
  expect(g.evolve(2)).toBe(false)
  expect(g.tiers).toEqual([1,1,3])
  expect(g.upgrade()).toBe(true)
  g.ranks = [0,0,0,2,1,3]
  g.mana = 0
  g.next()
  expect(g.stats(0).damage).toBeCloseTo(18*1.2)
  g.switchWeapon(2)
  expect(g.fire()).toBe(true)
  expect(g.fireWait).toBeCloseTo(1/(1.1*1.2))
  expect(g.reloadLeft).toBeCloseTo(1.1*.7)
  const target = g.enemies[0]
  target.hp = 500
  expect(g.hit(target,2,false)).toBe(Math.round(75*1.5))
  g.update(.78)
  expect(g.mana).toBeCloseTo(3.9)
  expect(g.fire()).toBe(true)
})

test('split shots and lightning each strike a nearby target once, skipping hidden targets',()=>{
  const g = begin()
  g.update(6.1)
  const [a,b,c,d,e,f] = g.enemies
  for(const [i,t] of g.enemies.entries()) { t.x=0; t.z=-(i+1)*10 }
  f.z = -11
  f.hidden = true
  g.ranks = [2,3,1,0,0,0]
  const events: number[][] = []
  g.onEffect = (kind,from,to,damage,weapon) => events.push([Number(kind==='chain'),from.uid,to.uid,damage,weapon])
  expect(g.hit(a,0,true)).toBe(36)
  expect(events).toEqual([
    [0,a.uid,b.uid,6,0], [0,a.uid,c.uid,6,0],
    [1,a.uid,b.uid,9,0], [1,b.uid,c.uid,9,0], [1,c.uid,d.uid,9,0]
  ])
  expect([b.hp,c.hp,d.hp,e.hp,f.hp]).toEqual([55,55,61,70,70])
  expect(g.enemies.filter(t=>t.burn)).toEqual([a])
})

test('chain respects range, jumps from a kill, and secondary kills pay exactly once',()=>{
  const g = begin()
  g.update(8.5)
  const [a,b,c,...others] = g.enemies
  for(const t of others) g.hit(t,1,false)
  expect(g.enemies).toHaveLength(3)
  g.ranks[1] = 3
  a.x = b.x = c.x = 0
  a.z = -10; b.z = -22; c.z = -42
  a.hp = b.hp = c.hp = 4
  const gold = g.gold
  g.hit(a,0,false)
  expect(g.gold).toBe(gold+16+2*5) // Two kills at the combo cap.
  expect(g.enemies).toEqual([c])
  expect(g.hit(b,0,false)).toBe(0)
  g.hit(c,0,false)
  expect(g.gold).toBe(gold+24+3*5+40)
  expect(g.state).toBe('intermission')
})

test('burn refresh preserves ticks, survives pause, expires on reuse and reports lethal damage',()=>{
  const g = new Game()
  const events: number[][] = []
  g.onEffect = (_,from,to,amount,weapon) => events.push([from.uid,to.uid,amount,weapon])
  g.start()
  g.next()
  g.ranks[2] = 2
  const e = g.enemies[0], uid = e.uid
  g.hit(e,0,false)
  g.update(.3)
  g.hit(e,0,false)
  g.pause()
  g.update(5)
  expect(e.hp).toBe(34)
  g.resume()
  g.update(.2)
  expect(e.hp).toBe(22)
  g.update(1)
  expect(events).toEqual([[uid,uid,12,0],[uid,uid,12,0],[uid,uid,10,0]])
  expect(g.gold).toBe(8)
  g.update(2)
  expect(e.uid).not.toBe(uid)
  expect(e.burn).toBeUndefined()
  expect(e.hp).toBe(70)
  expect(events).toHaveLength(3)
})

test('drake is immune while submerged and burn resumes for four total ticks',()=>{
  const g = begin(5)
  g.ranks[2] = 3
  const e = g.enemies[0]
  g.update(6.8)
  const hit = g.hit(e,0,false)
  g.update(2)
  expect(e.hidden).toBe(true)
  expect(g.hit(e,0,false)).toBe(0)
  expect(e.hp).toBe(420-hit)
  g.update(4)
  expect(e.hp).toBe(420-hit-72)
  expect(e.burn).toBeUndefined()
})

test('a lethal burn resolves the boss wave once and emits its death for the sinking animation',()=>{
  const g = begin(10)
  g.update(8)
  const boss = g.enemies.find(e=>e.def.isBoss)!
  while (boss.hp>2000) g.hit(boss,1,false)
  g.update(.05)
  for(const other of [...g.enemies]) if(other!==boss) while(other.hp) g.hit(other,1,false)
  g.ranks[2] = 1
  boss.hp = 17
  const gold = g.gold
  const killed: number[] = []
  g.onEffect = (kind,_,enemy) => { if(kind==='burn' && !enemy.hp) killed.push(enemy.uid) }
  expect(g.hit(boss,0,false)).toBe(13)
  g.update(.5)
  expect(g.state).toBe('victory')
  g.update(5)
  expect(killed).toEqual([boss.uid])
  expect(g.gold).toBe(gold+250+40+5)
  expect(g.gems).toBe(1)
})
