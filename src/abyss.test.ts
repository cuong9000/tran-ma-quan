import {expect,test} from 'vitest'
import {Box3,Raycaster,Vector3} from 'three'
import {Game,type Enemy} from './game'
import {mapCampaigns,saveKeys,stages} from './campaigns'
import {migrate,restore,snapshot} from './save'
import {enemyModel} from './models'
import {pose,DragonFall} from './actors'
import {abyss as rules} from './balance.json'

function begin(wave:number){
 const g=new Game()
 g.start('abyss')
 g.wave=wave
 g.next()
 return g
}
const wards=(g:Game)=>g.enemies.filter(e=>e.id==='abyss_ward')
function remove(g:Game,e:Enemy){
 while(e.hp&&g.state==='combat')g.hit(e,1,false)
}
function unseal(g:Game){
 for(const ward of wards(g))remove(g,ward)
}

test('Ma Vực opens the last map pin, schedules two bosses and uses its own checkpoint',()=>{
 expect(mapCampaigns[4]).toBe('abyss')
 expect(saveKeys).toEqual({coast:1,mountain:2,grove:3,heaven:4,abyss:5})
 expect(stages.abyss.waves).toHaveLength(10)
 for(const w of stages.abyss.waves){
  const g=begin(w.wave)
  expect(g.remaining).toBe(w.groups.reduce((n,e)=>n+e.count,0))
  expect(g.enemies.some(e=>e.def.isBoss)).toBe([5,10].includes(w.wave))
  expect(g.enemies.every(e=>e.def.lane!=='sea')).toBe(true)
 }
})

test('the cavalry and hawks join at the planned delays, also after retry',()=>{
 const g=begin(4),data=snapshot(g,0)
 const run=()=>{
  const first=g.enemies.filter(e=>e.id==='dread_guard')
  expect(first).toHaveLength(3)
  expect(new Set(first.map(e=>e.x)).size).toBe(3)
  g.update(1)
  expect(g.enemies.some(e=>e.id==='dread_rider')).toBe(false)
  g.update(.2)
  expect(g.enemies.some(e=>e.id==='dread_rider')).toBe(true)
  expect(g.enemies.some(e=>e.def.lane==='sky')).toBe(false)
  g.update(2.5)
  expect(g.enemies.some(e=>e.def.lane==='sky')).toBe(true)
  return g.enemies.map(e=>[e.id,e.x,e.y,e.z,e.seals])
 }
 const before=run()
 g.start('grove')
 restore(g,migrate(data)!)
 g.next()
 expect(g.abyss).toBe(true)
 expect(run()).toEqual(before)
})

test('a seal protects other ground units but not itself or incoming hawks',()=>{
 const g=begin(4)
 g.update(3.6)
 const guard=g.enemies.find(e=>e.id==='dread_guard')!
 const hawk=g.enemies.find(e=>e.def.lane==='sky')!
 const ward=wards(g)[0]
 expect(guard.seals).toBe(2)
 expect(hawk.seals).toBeUndefined()
 expect(g.hit(ward,0,false)).toBe(17)
 expect(g.hit(guard,0,false)).toBe(8)
 remove(g,ward)
 expect(guard.seals).toBe(1)
 expect(g.hit(guard,0,false)).toBe(8)
 unseal(g)
 expect(g.hit(guard,0,false)).toBe(15)
 expect(g.gems).toBe(2)
})

test('shield damage reduction applies to lightning, and breaks instantly under frost',()=>{
 const g=begin(10),boss=g.enemies[0]
 expect(g.hit(boss,0,false)).toBe(2)
 const hp=boss.hp
 // Limit the field of view to the boss. A full view also includes five nearer targets.
 expect(g.skill(1,e=>e===boss)).toBe(true)
 expect(hp-boss.hp).toBe(23)
 g.update(9.2)
 expect(boss.critical).toBe(true)
 expect(boss.weak).toBe(false)
 g.skill(0)
 const time=boss.attack
 unseal(g)
 expect(boss.weak).toBe(true)
 g.update(1)
 expect(boss.attack).toBe(time)
 expect(g.hit(boss,0,false)).toBe(12)
 expect(g.hit(boss,0,true)).toBeGreaterThan(12)
 expect(boss.breakHits).toBe(1)
})

test.each([[3,6],[5,9.3],[10,9.3]])('golden cores in wave %i have accessible raycast surfaces',(wave,time)=>{
 const g=begin(wave),e=g.enemies[0],mesh=enemyModel(e.id)
 const core=mesh.getObjectByName('weak')!
 pose(mesh,e,false)
 expect(core.visible).toBe(false)
 g.update(time)
 if(e.def.isBoss)unseal(g)
 for(const reduced of [false,true]){
  pose(mesh,e,reduced)
  mesh.updateMatrixWorld()
  expect(core.visible).toBe(true)
  const eye=new Vector3(0,7,0)
  const ray=new Raycaster(eye,new Box3().setFromObject(core).getCenter(new Vector3()).sub(eye).normalize())
  expect(ray.intersectObject(mesh,true).find(h=>h.object.visible)?.object).toBe(core)
 }
})

test.each([[5,1],[10,2]])('interrupt the slam in wave %i with %i core shots',(wave,hits)=>{
 const g=begin(wave),boss=g.enemies[0]
 g.update(9)
 unseal(g)
 const left=boss.attack
 let impacts=0
 g.onThreat=(kind,e)=>{if(e===boss&&kind==='strike')impacts++}
 g.hit(boss,0,false)
 expect(boss.breakHits).toBe(hits)
 for(let i=0;i<hits;i++){
  expect(boss.weak).toBe(true)
  g.hit(boss,0,true)
 }
 expect(boss.weak).toBe(false)
 expect(boss.attack).toBe(rules.slamPeriod)
 g.update(left+.1)
 expect(impacts).toBe(0)
 g.update(boss.attack+.12)
 expect(impacts).toBe(1)
})

test('wards discharge once after the timer and respect pause and freeze',()=>{
 const g=begin(3),ward=wards(g)[0]
 g.update(5.8)
 const remaining=ward.attack
 g.pause();g.update(20);g.resume()
 g.skill(0)
 g.update(ward.frozen)
 expect(ward.attack).toBeCloseTo(remaining)
 g.update(remaining+.01)
 expect(g.hp).toBe(g.maxHp-ward.def.fortressDamage)
 expect(ward.attack).toBeCloseTo(rules.pulsePeriod,1)
})

test('the emperor restores only missing wards, flanks once, then enrages',()=>{
 const g=begin(10),boss=g.enemies[0]
 unseal(g)
 const before=g.remaining
 while(boss.hp>2700)g.hit(boss,1,false)
 g.update(.1)
 expect(boss.phase).toBe(1)
 expect(wards(g).map(e=>e.track)).toEqual([-1,1])
 expect(g.remaining).toBe(before+4)
 expect(boss.seals).toBe(2)
 unseal(g)
 while(boss.hp>1200)g.hit(boss,1,false)
 g.update(9.2)
 expect(wards(g)).toHaveLength(0)
 expect(boss.phase).toBe(2)
 g.hit(boss,0,true)
 g.hit(boss,0,true)
 expect(boss.attack).toBe(rules.ragePeriod)
})

test('the fifth wave grants an intermission and the last wave requires killing the escort',()=>{
 for(const wave of [5,10]){
  const g=begin(wave),boss=g.enemies[0]
  g.update(10)
  unseal(g)
  remove(g,boss)
  const fall=new DragonFall(()=>{})
  fall.begin(boss)
  expect(fall.snapshot).toBeUndefined()
  expect(g.state).toBe('combat')
  for(const e of [...g.enemies])remove(g,e)
  expect(g.state).toBe(wave===5?'intermission':'victory')
  if(wave===5){
   const data=snapshot(g,72)
   g.start('coast')
   expect(restore(g,migrate(data)!)).toBe(72)
   g.next()
   expect(g.wave).toBe(6)
   expect(g.abyss).toBe(true)
   expect(wards(g)).toHaveLength(1)
  }
 }
})

test('no unplayed wave can be won by waiting',()=>{
 for(let i=1;i<=10;i++){
  const g=begin(i)
  g.update(120)
  expect(g.state).toBe('defeat')
  expect(g.hp).toBe(0)
 }
})
