import {expect,test} from 'vitest'
import {InstancedMesh,PerspectiveCamera,Scene} from 'three'
import {Game,type Enemy} from './game'
import {lockSwords,rainEnd,rainTimes} from './swordRain'
import {swordRainFx} from './swordRainFx'
import type {Campaign} from './campaigns'

function begin(region:Campaign='mountain'){
 const g=new Game()
 g.start(region,true)
 g.next()
 return g
}

test.each(['mountain','coast','grove','heaven','abyss'] as const)('%s locks only once, deals three distinct waves and spends a single cast',region=>{
 const g=begin(region)
 const hits:number[]=[],damage:number[]=[],waves:number[]=[]
 for(const e of g.enemies){e.hp=e.maxHp=1000;e.frozen=6}
 g.onSpellHit=(e,amount,first,wave)=>{
  hits.push(e.uid);damage.push(amount)
  if(first)waves.push(wave!)
 }
 expect(g.skill(3)).toBe(true)
 expect(g.mana).toBe(20)
 expect(g.cooldowns[3]).toBe(45)
 const n=region==='mountain'?24:12
 expect(g.rain!.ids).toHaveLength(n)
 expect(new Set(g.rain!.ids).size).toBe(n)
 expect(g.skill(3)).toBe(false)
 g.update(.85)
 expect(hits).toHaveLength(0)
 g.update(.01)
 expect(hits).toHaveLength(n/3)
 g.pause()
 const age=g.rain!.age
 g.update(12)
 expect(g.rain!.age).toBe(age)
 expect(hits).toHaveLength(n/3)
 g.resume()
 g.update(.42)
 expect(hits).toHaveLength(2*n/3)
 g.update(.42)
 expect(waves).toEqual([0,1,2])
 expect(hits).toHaveLength(n)
 expect(new Set(hits).size).toBe(n)
 expect(g.rain!.total).toBe(damage.reduce((a,b)=>a+b,0))
 expect(g.rain!.kills).toBe(0)
 if(region==='grove')expect(damage).toEqual([180,180,180,180,135,135,135,135,90,90,90,90])
 g.update(1)
 expect(g.rain).toBeUndefined()
})

test('a new uid, hidden target or dead unit is skipped without retargeting the next rank',()=>{
 const g=begin()
 g.ultimate=100;g.mana=0
 expect(g.skill(3)).toBe(true)
 expect([g.ultimate,g.mana]).toEqual([0,0])
 const ids=g.rain!.ids
 const [a,b,c]=ids.map(id=>g.enemies.find(e=>e.uid===id)!)
 const old=a.hp
 a.uid=50000
 b.hidden=true
 c.hp=0
 const hits:number[]=[]
 g.onSpellHit=e=>hits.push(e.uid)
 g.update(1.8)
 expect(hits).toHaveLength(ids.length-3)
 expect(hits.every(id=>ids.includes(id))).toBe(true)
 expect(a.hp).toBe(old)
 expect(b.hp).toBeGreaterThan(0)
})

test('priority goes to the boss, active threats, then visible enemies near the sightline',()=>{
 const g=begin()
 const [normal,threat,boss,focus,off]=g.enemies.slice(0,5)
 for(const e of [normal,threat,boss,focus,off]){
  e.x=0;e.y=1;e.z=-30;e.critical=false
 }
 boss.def={...boss.def,isBoss:true}
 threat.critical=true
 const targets=lockSwords([normal,off,threat,boss,focus],false,e=>e!==off,e=>e===focus?0:1)
 expect(targets.map(t=>t.uid)).toEqual([boss,threat,focus,normal,off].map(t=>t.uid))
})

test('a boss kill stops the rain before other hits or extra rewards',()=>{
 const g=begin('grove')
 const boss=g.enemies[0]
 boss.def={...boss.def,isBoss:true}
 boss.hp=1
 let contacts=0
 g.onSpellHit=()=>contacts++
 expect(g.skill(3)).toBe(true)
 g.update(3)
 expect([g.state,g.bossSlain,g.kills,contacts]).toEqual(['victory',true,1,1])
 expect(g.rain).toBeUndefined()
})

test('rain ends on the quota even while a simultaneous meteor is burning',()=>{
 const g=begin()
 for(const e of g.enemies)e.hp=1
 g.ultimate=100
 g.skill(3)
 g.update(.6)
 g.skill(2)
 g.kills=g.quota-1
 let hits=0
 g.onSpellHit=()=>hits++
 g.update(4)
 expect(g.state).toBe('victory')
 expect(g.rain).toBeUndefined()
 expect(hits).toBe(1)
 expect(g.kills).toBe(g.quota)
})

test('a nonlethal meteor impact can precede the final kill, but no damage lands afterwards',()=>{
 const g=begin()
 g.kills=g.quota-1
 g.ultimate=100
 expect(g.skill(2)).toBe(true)
 expect(g.skill(3)).toBe(true)
 let contacts=0,final=0
 g.onSpellHit=()=>{
  expect(final).toBe(0)
  contacts++
  if(g.state==='victory')final=contacts
 }
 g.update(5)
 expect(g.state).toBe('victory')
 expect(g.kills).toBe(g.quota)
 expect(contacts).toBeGreaterThan(0)
 expect(final).toBe(contacts)
 expect(g.rain).toBeUndefined()
})

test('unavailable enemies never spend a free cast, seals and upgraded spell power still apply',()=>{
 const g=begin('abyss')
 const only=g.enemies[0]
 g.enemies=[only]
 only.hidden=true
 g.ultimate=100
 g.training.power=2
 expect(g.skill(3)).toBe(false)
 expect([g.ultimate,g.cooldowns[3]]).toEqual([100,0])
 only.hidden=false
 only.hp=only.maxHp=1000
 only.frozen=5
 only.seals=1
 expect(g.skill(3)).toBe(true)
 g.update(.85)
 only.seals=1
 g.update(.01)
 expect(g.rain!.total).toBe(117)
 g.update(1)
 expect(g.rain!.hits).toBe(1)
})

test('three-stage sword rain is confined to assault mode and resets on retry',()=>{
 const g=begin()
 g.skill(3)
 g.update(.7)
 g.start('coast')
 expect(g.rain).toBeUndefined()
 g.next()
 g.update(9)
 const chosen:Enemy[]=[]
 g.onSalvo=(_,targets)=>chosen.push(...targets)
 expect(g.skill(3)).toBe(true)
 expect(g.rain).toBeUndefined()
 expect(chosen).toHaveLength(8)
 g.update(.56)
 expect(g.state).toBe('intermission')
})

test('two reusable batches cover both sword densities without invalid transforms or leaking a cancelled cast',()=>{
 const scene=new Scene(),camera=new PerspectiveCamera(49,16/9,.05,550)
 camera.position.set(0,7,0)
 camera.updateMatrixWorld()
 const fx=swordRainFx(scene)
 const enemies=begin().enemies
 for(const low of [false,true]){
  fx.cast(enemies.slice(0,low?1:24),camera,low)
  fx.update(.39)
  expect(fx.blades).toBe(low?120:240)
  const [blades]=scene.children as InstancedMesh[]
  const saved=blades.instanceMatrix.array.slice()
  fx.update(.39)
  expect(blades.instanceMatrix.array).toEqual(saved)
  for(const t of [.51,.689,...rainTimes,1.82,2.21]){
   fx.update(t)
   for(const child of scene.children as InstancedMesh[]){
    expect(child.count).toBeLessThanOrEqual(child.instanceMatrix.count)
    expect(child.instanceMatrix.array.every(Number.isFinite)).toBe(true)
   }
  }
  fx.update(rainEnd)
  expect(fx.blades+fx.trails).toBe(0)
  expect(scene.children.every(child=>!child.visible)).toBe(true)
 }
 fx.cast(enemies.slice(0,12),camera,false)
 fx.update(.6)
 fx.update(undefined)
 expect(fx.blades+fx.trails).toBe(0)
 fx.dispose()
 expect(scene.children).toHaveLength(0)
})
