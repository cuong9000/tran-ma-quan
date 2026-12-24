import { expect, test } from 'vitest'
import { Game } from './game'

function begin(wave=1) {
  const game = new Game()
  game.start()
  game.wave = wave
  game.next()
  return game
}

test('timers pause, switching weapons cannot bypass cooldown or reload', () => {
  const g = begin()
  expect(g.fire()).toBe(true)
  g.switchWeapon(2)
  g.fire()
  expect(g.ammo).toBe(0)
  g.switchWeapon(0)
  expect(g.fire()).toBe(false)
  g.pause()
  g.update(15)
  expect(g.fire()).toBe(false)
  g.resume()
  expect(g.fire()).toBe(false)
  g.update(.2)
  expect(g.fire()).toBe(true)
  g.switchWeapon(2)
  expect(g.fire()).toBe(false)
  g.update(.9)
  expect(g.fire()).toBe(true)
})

test('the four hulls in wave nine have distinct berths and stay off the road',()=>{
  const game=begin(9)
  game.update(7)
  for(let i=0;i<50;i++){
    const ships=game.enemies.filter(e=>e.def.lane==='sea')
    expect(ships).toHaveLength(4)
    expect(new Set(ships.map(e=>e.track)).size).toBe(4)
    for(const e of ships){
      expect(e.x-.4*e.z).toBeGreaterThan(9)
      for(const other of ships)if(e!==other)
        expect(Math.hypot(e.x-other.x,e.z-other.z)).toBeGreaterThan(7)
    }
    game.update(.25)
  }
})

test('wave four reserves the berth of a sinking hull even when its record is reused',()=>{
  const g=begin(4)
  const first=g.enemies.find(e=>e.id==='light_warship')!
  const track=first.track
  while(first.hp)g.hit(first,1,false)
  g.update(4.1)
  const next=g.enemies.find(e=>e.id==='light_warship')!
  expect(next.track).not.toBe(track)
})

test('armor, penetration, weak hits, kill and wave rewards', () => {
  const g = begin(5)
  const e = g.enemies[0]
  expect(g.hit(e,0,false)).toBe(14)
  expect(g.hit(e,2,true)).toBe(131)
  while (e.hp) g.hit(e,1,false)
  expect(g.gold).toBe(85)
  expect(g.gems).toBe(1)
  expect(g.state).toBe('intermission')
  expect(g.hit(e,1,false)).toBe(0)
  expect(g.upgrade()).toBe(false)
  g.gold = 200
  g.hp = 990
  expect(g.repair()).toBe(true)
  expect(g.hp).toBe(1000)
  expect(g.repair()).toBe(false)
  expect(g.upgrade()).toBe(true)
  expect(g.gold).toBe(0)
  g.next()
  expect(g.wave).toBe(6)
  expect(g.hit(g.enemies.find(a=>a.id==='infantry')!,0,false)).toBe(22)
})

test('periods without enemies do not complete a wave, skills enforce visibility and costs', () => {
  const g = begin()
  expect(g.skill(1,()=>false)).toBe(false)
  expect(g.skill(1)).toBe(true)
  expect(g.remaining).toBe(7)
  expect(g.state).toBe('combat')
  g.update(1.3)
  expect(g.skill(1)).toBe(false)
  expect(g.skill(0)).toBe(true)
  const depth = g.enemies[0].z
  g.update(4)
  expect(g.enemies[0].z).toBe(depth)
  g.update(.5)
  expect(g.enemies[0].z).toBeGreaterThan(depth)
})

test('mixed attack, transports disembark and defeat is terminal', () => {
  const g = begin(6)
  expect(g.enemies.map(e=>e.def.lane)).toEqual(['sea','land'])
  g.update(32)
  expect(g.enemies).toHaveLength(12)
  expect(g.enemies.every(e=>e.id==='infantry')).toBe(true)
  g.update(200)
  expect(g.state).toBe('defeat')
  expect(g.hp).toBe(0)
  expect(g.hit(g.enemies[0],2,true)).toBe(0)
  g.next()
  expect(g.state).toBe('defeat')
})

test('boss telegraphs, damages fortress, summons and enters rage', () => {
  const g = begin(10)
  const boss = g.enemies[0]
  g.update(5)
  expect(boss.weak && boss.critical).toBe(true)
  g.update(2.1)
  expect(g.hp).toBe(895)
  while (boss.hp>1000) g.hit(boss,1,false)
  g.update(.1)
  expect(g.enemies.some(e=>e.id==='light_warship')).toBe(true)
  expect(boss.phase).toBe(2)
  while (boss.hp) g.hit(boss,1,false)
  expect(g.state).toBe('combat')
})

test('the summoned ship stays off the line between the fortress and the dragon',()=>{
  const g=begin(10)
  const boss=g.enemies[0]
  while(boss.hp>2000)g.hit(boss,2,false)
  g.update(.1)
  const ship=g.enemies.find(e=>e.id==='light_warship')!
  expect(ship).toBeDefined()
  for(let i=0;i<20;i++){
    const offset=Math.abs(ship.x*boss.z-boss.x*ship.z)/Math.hypot(boss.x,boss.z)
    expect(offset).toBeGreaterThan(12)
    g.update(1)
  }
})

test('rage does not create a false wave impact before the next scheduled attack',()=>{
  const g=begin(10)
  const boss=g.enemies[0]
  g.update(7.01)
  expect(boss.lastSurge).toBeCloseTo(7,1)
  while(boss.hp>1000)g.hit(boss,1,false)
  g.update(2)
  expect(boss.phase).toBe(2)
  expect(boss.lastSurge).toBeCloseTo(7,1)
  g.update(5)
  expect(boss.lastSurge).toBeCloseTo(14,1)
  g.update(5)
  expect(boss.lastSurge).toBeCloseTo(19,1)
})

test('ten waves with rapid-fire crossbow, including actual cooldowns and reloads', () => {
  const g = begin()
  for (let wave=1;wave<=10;wave++) {
    for (let tick=0;tick<2400 && g.state==='combat';tick++) {
      const e = g.enemies.find(a=>!a.hidden)
      if (e && g.fire()) g.hit(e,0,false)
      g.update(.05)
    }
    expect(g.remaining).toBe(0)
    if (wave<10) {
      expect(g.state).toBe('intermission')
      g.upgrade()
      g.next()
    }
  }
  expect(g.state).toBe('victory')
  g.update(200)
  expect(g.state).toBe('victory')
})
