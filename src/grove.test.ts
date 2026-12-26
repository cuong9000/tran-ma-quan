import {expect,test} from 'vitest'
import {Box3,Raycaster,Vector3} from 'three'
import {Game} from './game'
import {enemyModel} from './models'
import {pose,DragonFall} from './actors'
import {mapCampaigns,stages} from './campaigns'
import {restore,migrate,snapshot} from './save'
import {grove as rules} from './balance.json'

function begin(wave:number){
 const g=new Game()
 g.start('grove')
 g.wave=wave
 g.next()
 return g
}

test('U Minh Cốc opens the forest pin and has 10 waves with one final boss',()=>{
 expect(mapCampaigns[2]).toBe('grove')
 const {waves}=stages.grove
 expect(waves).toHaveLength(10)
 for(const w of waves){
  const g=begin(w.wave)
  expect(g.remaining).toBe(w.groups.reduce((sum,group)=>sum+group.count,0))
  expect(w.groups.some(group=>group.lane==='sea')).toBe(false)
  expect(g.enemies.some(e=>e.def.isBoss)).toBe(w.wave===10)
 }
})

test('the seal precedes the ambush and hidden shades cannot be hit, chained or frozen',()=>{
 const g=begin(2),shade=g.enemies.find(e=>e.id==='shade')!
 const {x,z,hp}=shade
 expect(x).toBeLessThan(0)
 expect(g.groveWarning).toMatch(/bên trái/)
 g.ranks[0]=1
 g.hit(g.enemies[0],0,false)
 expect(g.hit(shade,0,false)).toBe(0)
 expect(g.skill(0)).toBe(true)
 expect(shade.frozen).toBe(0)
 g.update(rules.ambushDelay-.05)
 expect(shade).toMatchObject({hidden:true,x,z,hp})
 g.update(.05)
 expect(shade.z).toBeCloseTo(z)
 expect(shade.hidden).toBe(false)
 g.update(.25)
 expect(shade.z).toBeGreaterThan(z)
 expect(g.hit(shade,0,false)).toBeGreaterThan(0)
 g.update(3.2)
 expect(g.groveWarning).toMatch(/bên phải/)
})

test.each([[3,7.6],[10,11.2]])('the exposed core in wave %i interrupts a cast only on a direct hit',(wave,t)=>{
 const g=begin(wave),enemy=g.enemies[0],mesh=enemyModel(enemy.id)
 const core=mesh.getObjectByName('weak')!
 pose(mesh,enemy,false)
 expect(core.visible).toBe(false)
 g.update(t)
 expect(enemy.critical).toBe(true)
 expect(g.message).toMatch(/lõi vàng/)
 for(const reduced of [false,true]){
  pose(mesh,enemy,reduced)
  mesh.updateMatrixWorld()
  const eye=new Vector3(0,7,0)
  const aim=new Box3().setFromObject(core).getCenter(new Vector3()).sub(eye).normalize()
  const hit=new Raycaster(eye,aim).intersectObject(mesh,true).find(h=>h.object.visible)
  expect(hit?.object).toBe(core)
 }
 const body=g.hit(enemy,0,false)
 expect(enemy.weak).toBe(true)
 const left=enemy.attack
 expect(g.hit(enemy,0,true)).toBeGreaterThan(body)
 expect(enemy.attack).toBe(rules.period)
 expect(enemy.weak).toBe(false)
 g.update(left+1.1)
 expect(g.poisoned).toBe(false)
})

test('a frozen caster waits, released poison ticks four times and respects pause',()=>{
 const g=begin(3),flower=g.enemies[0]
 g.update(7.5)
 const cast=flower.attack
 g.skill(0)
 g.update(flower.frozen)
 expect(flower.attack).toBeCloseTo(cast)
 g.update(cast+.15)
 expect(g.poisoned).toBe(true)
 expect(g.hp).toBe(g.maxHp)
 g.pause()
 g.update(9)
 g.resume()
 g.update(1)
 expect(g.hp).toBe(g.maxHp-flower.def.fortressDamage)
 g.update(3)
 expect(g.hp).toBe(g.maxHp-4*flower.def.fortressDamage)
 expect(g.poisoned).toBe(false)
})

test('clearing a wave dispels lingering mist and saves only the forest slot',()=>{
 const g=begin(3)
 g.update(9.5)
 expect(g.poisoned).toBe(true)
 for(const e of [...g.enemies])while(e.hp)g.hit(e,1,false)
 expect(g.gems).toBe(2)
 expect(g.poisoned).toBe(false)
 expect(g.state).toBe('intermission')
 const data=snapshot(g,75)
 expect(data.campaign).toBe('grove')
 expect(migrate({...data,version:1})).toBeUndefined()
 g.start('coast')
 expect(restore(g,migrate(data)!)).toBe(75)
 g.next()
 expect(g.wave).toBe(4)
 expect(g.groveWarning).toMatch(/Phục kích/)
})

test('lethal poison ends the battle and retry starts without clouds',()=>{
 const g=begin(3)
 g.hp=1
 const data=snapshot(g,0)
 g.update(12)
 expect(g.state).toBe('defeat')
 expect(g.hp).toBe(0)
 g.start()
 restore(g,migrate(data)!)
 g.next()
 expect(g.poisoned).toBe(false)
 expect(g.wave).toBe(3)
 expect(g.hp).toBe(1)
})

test('the tree lord ambushes once on both flanks, enrages and never triggers the dragon fall',()=>{
 const g=begin(10),lord=g.enemies[0]
 while(lord.hp>2000)g.hit(lord,1,false)
 const before=g.remaining
 g.update(.1)
 expect(g.remaining).toBe(before+2)
 expect(lord.phase).toBe(1)
 expect(g.groveWarning).toMatch(/hai bên/)
 while(lord.hp>1000)g.hit(lord,1,false)
 g.update(.1)
 expect(lord.phase).toBe(2)
 expect(g.remaining).toBe(before+2)
 g.update(11)
 expect(lord.weak).toBe(true)
 g.hit(lord,0,true)
 expect(lord.attack).toBe(rules.ragePeriod)
 while(lord.hp)g.hit(lord,1,false)
 const fall=new DragonFall(()=>{})
 fall.begin(lord)
 expect(fall.snapshot).toBeUndefined()
 for(const e of [...g.enemies])if(!e.hidden)while(e.hp)g.hit(e,1,false)
 expect(g.state).toBe('victory')
})
