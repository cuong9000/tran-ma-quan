import {expect,test} from 'vitest'
import {Game,type Enemy,frostDuration} from './game'
import {cargoSize} from './landing'
import {rampTip,sandHeight,shoreDepth} from './shore'

function start(){
 const g=new Game()
 g.startPass('coast')
 g.next()
 return g
}
function sink(g:Game,e:Enemy){
 while(e.hp>0)g.hit(e,2,true)
}
const ships=(g:Game)=>g.enemies.filter(e=>e.landing)
const troops=(g:Game)=>g.enemies.filter(e=>e.beach)

test('a held fleet has no independent land spawns, even if a ship sinks before launch',()=>{
 const g=start()
 expect(ships(g).map(e=>e.x).sort((a,b)=>a-b)).toEqual([-22,-11,0,11,22])
 const first=ships(g)[0]
 expect(first.landing?.remaining).toBe(cargoSize)
 sink(g,first)
 expect(g.kills).toBe(1)
 const remaining=ships(g).map(e=>[e.uid,e.z])
 g.update(8)
 expect(ships(g).map(e=>[e.uid,e.z])).toEqual(remaining)
 g.update(3.75)
 expect(troops(g)).toHaveLength(0)
 g.update(3.5)
 expect(troops(g)).toHaveLength(4*cargoSize)
 expect(troops(g).every(e=>Math.abs(e.track)>2)).toBe(true)
 expect(g.kills).toBe(1)
})

test('sinking loaded ships closes only their lanes, without awarding fictitious kills',()=>{
 const g=start()
 const [middle,left]=ships(g)
 sink(g,middle)
 sink(g,left)
 expect([g.kills,g.intercepted]).toEqual([2,16])
 g.pause()
 g.update(10)
 expect(g.intercepted).toBe(16)
 g.resume()
 g.update(8)
 expect(g.intercepted).toBe(0)
 // Fleet movement starts after the muster, even when a ship was sunk early.
 g.update(5.9)
 expect(ships(g).map(e=>e.track)).toEqual([1,-2,2])
 expect(troops(g).length).toBeGreaterThan(0)
 g.update(1.7)
 expect(ships(g)).toHaveLength(5)
 expect(ships(g).filter(e=>e.track===0||e.track===-1).every(e=>e.z< -80)).toBe(true)
 expect(troops(g)).toHaveLength(3*cargoSize)
})

test('a half-loaded transport delays its own replacement less than a full one',()=>{
 const g=start()
 const hull=ships(g)[0]
 g.update(12.8)
 expect(hull.landing!.remaining).toBe(4)
 sink(g,hull)
 expect(g.intercepted).toBe(4)
 const blocked=()=>ships(g).every(e=>e.track!==0)
 g.update(2.9)
 expect(blocked()).toBe(true)
 g.update(1.8)
 expect(blocked()).toBe(false)
 expect(troops(g).filter(e=>Math.abs(e.track)<2)).toHaveLength(4)
})

test('an empty transport gives no interception message or extra delay',()=>{
 const g=start()
 const hull=ships(g)[0]
 g.update(17)
 expect(hull.landing!.phase).toBe('withdraw')
 sink(g,hull)
 expect(g.intercepted).toBe(0)
 g.update(1.7)
 expect(ships(g).some(e=>e.track===0)).toBe(true)
})

test('men descend from their own bow in pairs, swim through the shallows and reach the beach',()=>{
 const g=start()
 const first=ships(g)[0]
 g.update(11.67)
 expect(first.z).toBe(-45)
 expect(first.landing!.ramp).toBeGreaterThan(0)
 expect(first.landing!.ramp).toBeLessThan(1)
 expect(troops(g)).toHaveLength(0)
 while(first.landing!.remaining===cargoSize&&first.age<5)g.update(1/30)
 const pair=troops(g)
 expect(pair).toHaveLength(2)
 expect(first.landing!.ramp).toBe(1)
 expect(first.landing!.remaining).toBe(cargoSize-2)
 for(const man of pair){
  expect(man.x).toBeCloseTo(first.x+Math.sign(man.track)*.65)
  expect(man.y).toBeCloseTo(first.y+2.45)
  expect(man.z).toBe(-40)
 }
 g.update(.63)
 expect(pair[0].z).toBeCloseTo(-37,0)
 expect(pair[0].y).toBeLessThan(-.25)
 g.update(1.35)
 for(const man of pair){
  expect(man.z).toBeGreaterThan(-shoreDepth)
  expect(man.y).toBeCloseTo(sandHeight(man.z))
  expect(Math.abs(man.x)).toBeGreaterThan(1)
 }
})

test('freeze suspends unloading and sinking denies only the remaining passengers',()=>{
 const g=start()
 g.update(12.1)
 const hull=ships(g)[0]
 const left=hull.landing!.remaining
 expect(left).toBeGreaterThan(0)
 expect(left).toBeLessThan(cargoSize)
 const crew=troops(g).map(e=>[e.uid,e.x,e.y,e.z])
 expect(g.skill(0)).toBe(true)
 g.update(frostDuration)
 expect(hull.landing!.remaining).toBe(left)
 expect(troops(g).map(e=>[e.uid,e.x,e.y,e.z])).toEqual(crew)
 sink(g,hull)
 g.update(3)
 expect(troops(g).filter(e=>Math.abs(e.track)<2)).toHaveLength(cargoSize-left)
 expect(g.kills).toBe(1)
})

test('empty carriers back away and are replaced without granting kill rewards',()=>{
 const g=start()
 const ids=new Set(ships(g).map(e=>e.uid))
 g.update(17)
 expect(troops(g)).toHaveLength(5*cargoSize)
 expect(ships(g).every(e=>e.z< -45&&e.landing!.phase==='withdraw')).toBe(true)
 const before=g.hp
 g.update(9)
 expect(g.hp).toBeLessThan(before)
 expect(troops(g).some(e=>e.z===-12&&Math.abs(e.x)<=10)).toBe(true)
 expect(ships(g).length).toBeGreaterThan(0)
 expect(ships(g).every(e=>!ids.has(e.uid))).toBe(true)
 expect(g.kills).toBe(0)
 expect(g.gold).toBe(0)
 g.update(10)
 expect(troops(g).length).toBeGreaterThan(5*cargoSize)
 expect(troops(g).length).toBeLessThanOrEqual(48)
})

test('the last pair owns the ramp until both files reach the shallows',()=>{
 const g=start()
 const ship=ships(g)[0],load=ship.landing!
 g.update(14.3)
 const last=troops(g).filter(t=>Math.abs(t.track)<2&&t.z< -rampTip)
 expect(last).toHaveLength(2)
 expect(load.remaining).toBe(0)
 last[0].frozen=1.5
 g.update(1.2)
 expect(last[1].z).toBeGreaterThan(-rampTip)
 expect([load.phase,load.ramp]).toEqual(['unload',1])
 g.update(1.8)
 expect(last[0].z).toBeGreaterThan(-rampTip)
 expect(load.phase).toBe('withdraw')
})

test('recalling the centre ship for the dragon holds the gangway open without releasing another row',()=>{
 const g=start()
 g.update(12.1)
 const ship=ships(g)[0],load=ship.landing!
 const aboard=load.remaining
 expect(aboard).toBe(6)
 g.wave=10
 g.update(.15)
 expect([load.phase,load.ramp]).toEqual(['recall',1])
 expect(ship.critical).toBe(false)
 g.update(1.6)
 expect(load.phase).toBe('withdraw')
 expect(load.remaining).toBe(aboard)
 expect(troops(g).filter(t=>Math.abs(t.track)<2)).toHaveLength(2)
})

test.each([2,3,6,8,9,10])('wave %i keeps the melee paths clear of the firing line',wave=>{
 const g=new Game()
 g.startPass('coast')
 g.wave=wave
 g.next()
 const fleet=ships(g)
 let shortest=Infinity
 for(let i=0;i<18*30;i++){
  g.update(1/30)
  const men=troops(g)
  for(const a of men){
   if(a.z< -rampTip){
    const carrier=fleet.find(ship=>ship.track===Math.round(a.track/4))
    expect(carrier?.landing?.ramp).toBe(1)
   }
   for(const b of men){
    if(a.uid<=b.uid)continue
    shortest=Math.min(shortest,(a.x-b.x)**2+(a.z-b.z)**2)
   }
  }
 }
 expect(Math.sqrt(shortest)).toBeGreaterThan(1.1)
 expect(troops(g)).toHaveLength(fleet.length*cargoSize)
 expect(troops(g).every(t=>t.z> -31)).toBe(true)
 expect(troops(g).some(t=>t.id==='archer'&&t.z===-25)).toBe(true)
 expect(troops(g).some(t=>t.id!=='archer'&&t.z===-12)).toBe(true)
})

test('later waves land ranged and mounted troops, the boss summons from offshore',()=>{
 const g=new Game()
 g.startPass('coast')
 g.wave=10
 g.next()
 const boss=g.enemies.find(e=>e.def.isBoss)!
 expect(boss.id).toBe('hai_long_vuong')
 while(boss.hp>boss.maxHp*.65)g.hit(boss,2,true)
 g.update(4)
 expect(boss.phase).toBe(1)
 expect(g.enemies.every(e=>e.def.lane!=='land'||e.beach)).toBe(true)
 expect(g.enemies.filter(e=>e.id==='light_warship')).toHaveLength(8)
 g.update(10)
 const archers=troops(g).filter(e=>e.id==='archer')
 expect(archers.length).toBeGreaterThan(0)
 expect(archers.some(e=>e.z===-25)).toBe(true)
 expect(troops(g).some(e=>e.id==='cavalry')).toBe(true)
 expect(ships(g).every(e=>e.x!==0)).toBe(true)
 sink(g,boss)
 expect(g.state).toBe('victory')
 expect(g.bossSlain).toBe(true)
})
