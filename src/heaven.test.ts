import {expect,test} from 'vitest'
import {Box3,Raycaster,Vector3} from 'three'
import {Game,type Enemy} from './game'
import {mapCampaigns,saveKeys,stages} from './campaigns'
import {migrate,restore,snapshot} from './save'
import {enemyModel} from './models'
import {DragonFall,pose} from './actors'
import {heaven as rules} from './balance.json'

function start(wave:number){
 const g=new Game()
 g.start('heaven')
 g.wave=wave
 g.next()
 return g
}
const blades=(g:Game)=>g.enemies.filter(e=>e.id==='sky_blade')
function remove(g:Game,e:Enemy){
 while(e.hp>0&&g.state==='combat')g.hit(e,1,false)
}

test('Thiên Tiên Đài is the fourth map pin and has ten all-air waves',()=>{
 expect(mapCampaigns[3]).toBe('heaven')
 expect(saveKeys).toMatchObject({coast:1,mountain:2,grove:3,heaven:4})
 expect(stages.heaven.waves).toHaveLength(10)
 for(const w of stages.heaven.waves){
  const g=start(w.wave)
  expect(w.groups.every(group=>group.lane==='sky')).toBe(true)
  expect(g.remaining).toBe(w.groups.reduce((n,group)=>n+group.count,0))
  expect(g.enemies.some(e=>e.def.isBoss)).toBe(w.wave===10)
 }
})

test('Vân Hồ banks below the hawks and deals one hit before climbing',()=>{
 const g=start(2),fox=g.enemies[0]
 g.update(4.5)
 expect(fox.weak).toBe(true)
 expect(fox.y).toBeLessThan(g.enemies[1].y)
 const left=fox.attack
 remove(g,g.enemies[1])
 g.update(left+.1)
 expect(fox.phase).toBe(3)
 expect(fox.weak).toBe(false)
 expect(g.hp).toBe(g.maxHp-fox.def.fortressDamage)
})

test.each([[1,4.6],[3,4.5],[10,6.75]])('a ray reaches the live golden core in wave %i in both motion settings',(wave,time)=>{
 const g=start(wave),e=g.enemies[0]
 const mesh=enemyModel(e.id)
 const weak=mesh.getObjectByName('weak')!
 pose(mesh,e,false)
 expect(weak.visible).toBe(false)
 g.update(time)
 for(const reduced of [false,true]){
  pose(mesh,e,reduced)
  mesh.updateMatrixWorld()
  const eye=new Vector3(0,7,0)
  const ray=new Raycaster(eye,new Box3().setFromObject(weak).getCenter(new Vector3()).sub(eye).normalize())
  expect(ray.intersectObject(mesh,true).find(h=>h.object.visible)?.object).toBe(weak)
 }
})

test('a single core hit cancels the seal, a body shot does not',()=>{
 const g=start(3),seal=g.enemies[0],events:string[]=[]
 g.onThreat=(kind,e)=>{if(e===seal)events.push(kind)}
 g.update(5)
 expect(seal.blades).toBe(3)
 g.hit(seal,0,false)
 expect(seal.weak).toBe(true)
 g.hit(seal,0,true)
 expect(seal).toMatchObject({critical:false,weak:false,attack:rules.period,blades:0})
 g.update(2.5)
 expect(events).toEqual(['warning'])
 expect(blades(g)).toHaveLength(0)
 remove(g,seal)
 expect(g.gems).toBe(1)
})

test('launched swords survive their caster and respect frost, pause, interception and expiry',()=>{
 const g=start(3),seal=g.enemies[0]
 g.update(7.1)
 const shots=blades(g)
 expect(shots).toHaveLength(3)
 expect(new Set(shots.map(e=>e.x)).size).toBe(3)
 for(const e of [...g.enemies])if(!e.launch)remove(g,e)
 expect(seal.hp).toBe(0)
 expect(g.skill(0)).toBe(true)
 const shot=shots[0],pos=[shot.x,shot.y,shot.z,shot.attack]
 g.pause();g.update(10);g.resume();g.update(shot.frozen)
 expect([shot.x,shot.y,shot.z,shot.attack]).toEqual(pos)
 const gold=g.gold
 expect(g.hit(shots[1],0,false)).toBe(1)
 expect(g.gold).toBe(gold)
 g.update(shot.attack+.08)
 expect(blades(g)).toHaveLength(0)
 expect(g.hp).toBe(g.maxHp-2*shot.def.fortressDamage)
})

test('each critical removes two of five swords and the phoenix only summons once',()=>{
 const g=start(10),boss=g.enemies[0]
 g.update(6.5)
 expect(boss.blades).toBe(5)
 g.hit(boss,0,true)
 expect(boss.blades).toBe(3)
 g.hit(boss,0,true)
 expect(boss.blades).toBe(1)
 while(boss.hp>2200)g.hit(boss,1,false)
 const count=g.remaining
 g.update(.1)
 expect(boss.phase).toBe(1)
 expect(g.remaining).toBe(count+2)
 expect(g.enemies.slice(-2).map(e=>e.track)).toEqual([-1,1])
 while(boss.hp>1000)g.hit(boss,1,false)
 g.update(.1)
 expect(boss.phase).toBe(2)
 expect(g.remaining).toBe(count+2)
 g.hit(boss,0,true)
 expect(boss.attack).toBe(rules.ragePeriod)
 expect(boss.weak).toBe(false)
})

test('the stripped orbiting swords no longer present visible hit surfaces',()=>{
 const g=start(10),boss=g.enemies[0],mesh=enemyModel(boss.id)
 g.update(6.6)
 const count=()=>{
  pose(mesh,boss,false)
  return mesh.children.filter(child=>child.name.startsWith('blade')&&child.children.some(m=>m.visible)).length
 }
 expect(count()).toBe(5)
 for(const left of [3,1,0]){
  g.hit(boss,0,true)
  expect(count()).toBe(left)
 }
})

test('a partially blocked volley launches only its remaining swords',()=>{
 const g=start(10),boss=g.enemies[0]
 g.update(6.6)
 g.hit(boss,0,true)
 g.update(2.5)
 expect(blades(g).filter(e=>e.age<.2).map(e=>e.track)).toEqual([-1,0,1])
 expect(boss.weak).toBe(false)
 expect(boss.attack).toBeCloseTo(rules.period-.1,1)
})

test('the last blade must be resolved before victory, even if the phoenix falls',()=>{
 const g=start(10),boss=g.enemies[0]
 g.update(11.21)
 const shot=blades(g)[0]
 expect(blades(g)).toHaveLength(5)
 for(const e of [...g.enemies])if(e!==shot)remove(g,e)
 expect(g.remaining).toBe(1)
 expect(g.state).toBe('combat')
 const fall=new DragonFall(()=>{})
 fall.begin(boss)
 expect(fall.snapshot).toBeUndefined()
 g.hit(shot,0,false)
 expect(g.state).toBe('victory')
})

test('the last sword can cause defeat and retry starts at the saved sky wave',()=>{
 const g=start(10)
 const save=snapshot(g,0)
 g.update(11.21)
 const shot=blades(g)[0]
 for(const e of [...g.enemies])if(e!==shot)remove(g,e)
 g.hp=1
 g.update(1)
 expect(g.state).toBe('defeat')
 expect(g.hp).toBe(0)
 g.start('coast')
 restore(g,migrate(save)!)
 g.next()
 expect(g.heaven).toBe(true)
 expect(g.enemies[0].id).toBe('sky_phoenix')
 expect(blades(g)).toHaveLength(0)
 expect(migrate({...save,campaign:'constructor'})).toBeUndefined()
 expect(migrate({...save,version:1})).toBeUndefined()
})
