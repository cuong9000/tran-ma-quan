import {expect,test} from 'vitest'
import {Raycaster,Vector3} from 'three'
import {fieldX,infantryX,fieldHeight,stages} from './campaigns'
import {Game} from './game'
import {enemyModel} from './models'
import {pose,DragonFall} from './actors'
import {migrate,restore,snapshot} from './save'

function begin(wave:number){
 const game=new Game()
 game.start('mountain')
 game.wave=wave
 game.next()
 return game
}

test('Sơn Môn has ten authored waves with no sea spawns and one final boss',()=>{
 const {waves}=stages.mountain
 expect(waves).toHaveLength(10)
 expect(waves.filter(w=>w.isBossWave).map(w=>w.wave)).toEqual([10])
 expect(waves.flatMap(w=>w.groups).some(g=>g.lane==='sea')).toBe(false)
 for(const [i,w] of waves.entries()){
  const g=begin(i+1)
  expect(w.wave).toBe(g.wave)
  expect(g.remaining).toBe(w.groups.reduce((n,group)=>n+group.count,0))
 }
})

test('the army fills the plain, with rams advancing on opposite flanks',()=>{
 const g=begin(5)
 g.update(4)
 expect(g.enemies.filter(e=>e.id==='siege_ram').map(e=>Math.sign(e.x))).toEqual([1,-1])
 expect(new Set(g.enemies.map(e=>e.track)).size).toBeGreaterThan(12)
 for(let i=0;i<140;i++){
  g.update(.1)
  for(const enemy of g.enemies){
   expect(enemy.y).toBeCloseTo(fieldHeight(-enemy.z))
   expect(enemy.x).toBeCloseTo((enemy.id==='vanguard'?infantryX:fieldX)(enemy.track,-enemy.z,enemy.offset??0))
  }
 }
})

test('a ram winds up only after arrival, freezes mid-swing and deals a single hit',()=>{
 const g=begin(5),ram=g.enemies[0]
 const events:string[]=[]
 g.onThreat=(kind,e)=>{if(e===ram)events.push(kind)}
 g.update(g.musterLeft+5+14)
 expect(ram.critical).toBe(false)
 expect(events).toEqual([])
 g.update(2)
 expect(ram.weak).toBe(true)
 expect(events).toEqual(['warning'])
 const left=ram.attack
 expect(g.skill(0)).toBe(true)
 g.update(4)
 expect(ram.attack).toBe(left)
 for(const e of [...g.enemies])if(e!==ram)while(e.hp)g.hit(e,0,false)
 const hp=g.hp,gems=g.gems
 g.update(left+.02)
 expect(g.hp).toBe(hp-56)
 expect(ram.weak).toBe(false)
 expect(events).toEqual(['warning','strike'])
 while(ram.hp)g.hit(ram,1,false)
 expect(g.gems).toBe(gems+1)
})

test.each([[5,16.4],[10,9.95]])('the moving core in wave %i accepts a real ray before impact', (wave,t)=>{
 const g=begin(wave),enemy=g.enemies[0],mesh=enemyModel(enemy.id)
 pose(mesh,enemy,false)
 expect(mesh.getObjectByName('weak')!.visible).toBe(false)
 g.update(g.musterLeft+5+t)
 for(const reduced of [false,true]){
  pose(mesh,enemy,reduced);mesh.updateMatrixWorld()
  const eye=new Vector3(0,7,0)
  const aim=mesh.getObjectByName('ram')!.localToWorld(new Vector3(0,-.3,4.46)).sub(eye).normalize()
  const hit=new Raycaster(eye,aim).intersectObject(mesh,true).find(h=>h.object.visible)
  expect(hit?.object.name).toBe('weak')
 }
 expect(g.hit(enemy,2,true)).toBeGreaterThan(110)
})

test('the king summons its own escort once, enrages and never triggers the dragon cinematic',()=>{
 const g=begin(10),king=g.enemies[0]
 g.update(g.musterLeft+5+8.1)
 expect(king.x).toBeGreaterThan(0)
 for(const e of [...g.enemies])if(e!==king)while(e.hp)g.hit(e,0,false)
 const before=g.remaining
 while(king.hp>2200)g.hit(king,1,false)
 g.update(.1)
 expect(king.phase).toBe(1)
 expect(g.remaining).toBe(before+3)
 expect(g.enemies.slice(1).every(e=>e.x<0)).toBe(true)
 while(king.hp>1000)g.hit(king,1,false)
 g.update(.1)
 expect(king.phase).toBe(2)
 expect(king.weak).toBe(true)
 expect(g.remaining).toBe(before+3)
 const hp=g.hp
 g.update(king.attack+.01)
 expect(g.hp).toBe(hp-112)
 expect(king.attack).toBeCloseTo(3.6,1)
 while(king.hp)g.hit(king,2,true)
 const death=new DragonFall(()=>{})
 death.begin(king)
 expect(death.snapshot).toBeUndefined()
 expect(g.state).toBe('combat')
 for(const e of [...g.enemies])while(e.hp)g.hit(e,1,false)
 expect(g.state).toBe('victory')
})

test('mountain intermission preserves training and gear, legacy saves select the coast',()=>{
 const g=begin(4)
 g.update(9)
 for(const e of [...g.enemies])while(e.hp)g.hit(e,1,false)
 expect(g.state).toBe('intermission')
 expect(g.train('walls')).toBe(true)
 expect(g.evolve(1)).toBe(true)
 expect(g.pickCard(g.offers[0])).toBe(true)
 const data=snapshot(g,200)
 expect(migrate({...data,campaign:'unknown'})).toBeUndefined()
 g.start('coast')
 expect(restore(g,migrate(data)!)).toBe(200)
 expect(g.campaign).toBe('mountain')
 expect(g.maxHp).toBe(1150)
 expect(g.tiers[1]).toBe(2)
 expect(g.picked).toBe(data.picked)
 g.next()
 expect(g.enemies[0].id).toBe('siege_ram')
 g.start()
 restore(g,{version:1,wave:5,hp:800,mana:80,gold:5,level:2,gems:0})
 expect(g.campaign).toBe('coast')
 g.next()
 expect(g.enemies[0].id).toBe('sea_drake')
})

test('lethal siege damage is terminal and retry starts at the correct mountain wave',()=>{
 const g=begin(10)
 g.hp=1
 const save=snapshot(g,0)
 g.update(g.musterLeft+5+15)
 expect(g.state).toBe('defeat')
 expect(g.hp).toBe(0)
 g.start()
 restore(g,migrate(save)!)
 g.next()
 expect(g.hp).toBe(1)
 expect(g.enemies[0].id).toBe('mountain_king')
})
