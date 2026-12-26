import {expect,test} from 'vitest'
import {InstancedMesh,PerspectiveCamera,Ray,Raycaster,Scene,Vector3} from 'three'
import {Game} from './game'
import {creature,stages,maxTroops} from './campaigns'
import {legion} from './legion'
import {siege} from './balance.json'
import {enemyModel} from './models'
import {pose} from './actors'

function start(wave=4){
 const g=new Game()
 g.start('mountain')
 g.wave=wave
 g.next()
 return g
}

test('all waves muster far away, pause holds the countdown and no enemies move early',()=>{
 for(const w of stages.mountain.waves){
  const g=start(w.wave)
  expect(g.musterLeft).toBe(8)
  const initial=g.enemies.map(e=>[e.uid,e.x,e.z,e.attack])
  expect(g.enemies.length).toBeGreaterThanOrEqual(39)
  expect(g.enemies.every(e=>e.z<=-95&&e.z> -145)).toBe(true)
  g.update(2.21)
  g.pause()
  g.update(50)
  expect(g.musterLeft).toBeCloseTo(5.79)
  g.resume()
  g.update(g.musterLeft)
  expect(g.musterLeft).toBe(0)
  expect(g.enemies.map(e=>[e.uid,e.x,e.z,e.attack])).toEqual(initial)
  expect(g.enemies.every(e=>!e.age&&!e.critical)).toBe(true)
  expect(g.hp).toBe(g.maxHp)
  g.update(.25)
  expect(g.enemies.every((e,i)=>e.z>initial[i][2])).toBe(true)
  expect(g.enemies[0].age).toBeCloseTo(.25)
 }
 const g=new Game()
 g.start('coast');g.next()
 expect(g.musterLeft).toBe(0)
})

test('mounted beasts share cavalry stats but the coastal roster still rides horses',()=>{
 const g=start()
 const charge=g.enemies.filter(e=>e.id==='cavalry')
 expect(charge.map(creature)).toEqual(['hellbeast','wolf','wolf'])
 expect(charge.map(e=>e.def.name)).toEqual(['Ma Thú Kỵ','Lang Kỵ','Lang Kỵ'])
 g.update(g.musterLeft+11.7)
 for(const e of charge){
  const m=enemyModel(creature(e))
  expect(m.getObjectByName('steed')).toBeUndefined()
  expect(m.getObjectByName(creature(e))).toBeDefined()
  for(const reduced of [true,false]){
   pose(m,e,reduced)
   m.updateMatrixWorld()
   const eye=new Vector3(0,7,0)
   const aim=m.localToWorld(new Vector3(0,1.76,1.47)).sub(eye).normalize()
   expect(new Raycaster(eye,aim).intersectObject(m,true).length).toBeGreaterThan(0)
  }
 }
 const coast=new Game()
 coast.start('coast')
 coast.wave=stages.coast.waves.find(w=>w.groups.some(x=>x.enemyId==='cavalry'))!.wave
 coast.next()
 const horse=coast.enemies.find(e=>e.id==='cavalry')!
 expect(enemyModel(creature(horse)).getObjectByName('steed')).toBeDefined()
 expect(horse.def.name).toBe('Ma Kỵ Binh')
 expect(horse.maxHp).toBe(charge[0].maxHp)
})

test('crawlers are hittable low, leave space above their heads and release their hit volume on death',()=>{
 const g=start(1)
 g.update(g.musterLeft+19)
 const e=g.enemies[0],scene=new Scene(),pack=legion(scene)
 expect(creature(e)).toBe('crawler')
 const origin=new Vector3(0,7,0)
 const camera=new PerspectiveCamera(49,16/9,.05,550)
 camera.position.copy(origin)
 camera.lookAt(e.x,e.y,e.z)
 camera.updateMatrixWorld()
 const ray=(y:number)=>new Ray(origin,new Vector3(e.x,e.y+y,e.z).sub(origin).normalize())
 const costs:number[]=[]
 for(const reduced of [false,true]){
  pack.update([e],1,reduced,false,camera,reduced?100:1080)
  costs.push(scene.children.reduce((sum,m)=>sum+(m instanceof InstancedMesh?m.count*m.geometry.index!.count:0),0))
  expect(pack.trace(ray(.89),90)?.enemy).toBe(e)
  expect(pack.trace(ray(2.64),90)).toBeUndefined()
  expect(pack.trace(ray(.89),3)).toBeUndefined()
 }
 expect(costs[1]).toBeGreaterThan(0)
 expect(costs[1]).toBeLessThan(costs[0])
 g.hit(e,0,false)
 expect(pack.trace(ray(.89),90)).toBeUndefined()
 pack.update([],1.1,false,false,camera,720)
 expect(pack.trace(ray(.89),90)).toBeUndefined()
})

test('the mountain ranged and summoned units use beasts, without changing their attack type',()=>{
 const g=start(10)
 const archer=g.enemies.find(e=>e.id==='archer')!
 expect(creature(archer)).toBe('crawler')
 expect(archer.def.behavior).toBe('ranged_stop_and_attack')
 expect(archer.def.name).toBe('Độc Trảo')
 const king=g.enemies[0]
 while(king.hp>2200)g.hit(king,0,false)
 g.update(g.musterLeft+.1)
 expect(g.enemies.slice(-3).map(creature)).toEqual(['wolf','crawler','crawler'])
})

test('the entire mixed army is targetable and cannon splash respects its radius',()=>{
 const g=start()
 expect(g.remaining).toBe(126)
 const soldiers=g.enemies.filter(e=>e.id==='vanguard')
 expect(soldiers.length).toBe(120)
 const target=soldiers[0],before=g.remaining
 const nearby=soldiers.filter(e=>Math.hypot(e.x-target.x,e.y-target.y,e.z-target.z)<=6)
 g.switchWeapon(1)
 expect(g.fire()).toBe(true)
 g.hit(target,1,false)
 expect(nearby.length).toBeGreaterThan(1)
 expect(g.remaining).toBe(before-nearby.length)
 expect(nearby.every(e=>!e.hp)).toBe(true)
 g.update(g.musterLeft+.5)
 expect(g.enemies[0].age).toBeCloseTo(.5)
})

test('only the front soldier in each file attacks and a successor advances after a kill',()=>{
 const g=start(1)
 g.update(g.musterLeft+24)
 const file=g.enemies.filter(e=>e.track===0)
 expect(file[0].z).toBe(-12)
 expect(file[1].z).toBeCloseTo(-14.45)
 expect(file.slice(1).every(e=>!e.critical&&e.attack===1.5)).toBe(true)
 g.hit(file[0],0,false)
 g.update(2)
 expect(file[1].z).toBe(-12)
 expect(file[1].attack).toBeLessThan(1.5)
})

test('a shot can interrupt a rock after its launcher dies, even during frost',()=>{
 const g=start()
 const cart=g.enemies.find(e=>e.id==='catapult')!
 const events:string[]=[]
 g.onThreat=(kind,e)=>{if(e===cart)events.push(kind)}
 g.update(g.musterLeft+11.7)
 expect(events).toEqual(['warning','launch'])
 const rock=g.enemies.find(e=>e.launch)!
 expect(rock.y).toBeGreaterThan(rock.launch!.y)
 while(cart.hp)g.hit(cart,0,false)
 expect(g.skill(0)).toBe(true)
 const before=[rock.x,rock.y,rock.z,rock.attack]
 g.update(3.9)
 expect([rock.x,rock.y,rock.z,rock.attack]).toEqual(before)
 expect(g.hit(rock,0,false)).toBe(1)
 expect(g.enemies.includes(rock)).toBe(false)
 expect(g.hp).toBe(g.maxHp)
})

test.each([1,1000])('a last unblocked stone resolves before victory with %i fortress HP',hp=>{
 const g=start()
 g.update(g.musterLeft+11.7)
 for(const e of [...g.enemies])if(!e.launch)while(e.hp)g.hit(e,0,false)
 expect(g.state).toBe('combat')
 expect(g.remaining).toBe(1)
 g.hp=hp
 g.update(siege.flightTime+.1)
 expect(g.hp).toBe(Math.max(0,hp-44))
 expect(g.state).toBe(hp<=44?'defeat':'intermission')
})

test('Ngưu Ma has an exposed chest gem and deals damage only after a windup',()=>{
 const g=start()
 const bull=g.enemies.find(e=>e.id==='bull_demon')!
 for(const e of [...g.enemies])if(e!==bull)while(e.hp)g.hit(e,0,false)
 g.update(g.musterLeft+19)
 expect(bull.critical).toBe(true)
 expect(bull.weak).toBe(true)
 const mesh=enemyModel(bull.id)
 for(const reduced of [false,true]){
  pose(mesh,bull,reduced);mesh.updateMatrixWorld()
  const eye=new Vector3(0,7,0)
  const aim=mesh.localToWorld(new Vector3(0,5.72,2.9)).sub(eye).normalize()
  expect(new Raycaster(eye,aim).intersectObject(mesh,true)[0].object.name).toBe('weak')
 }
 expect(g.hp).toBe(1000)
 g.update(bull.attack+.01)
 expect(g.hp).toBe(925)
 expect(g.hit(bull,2,true)).toBeGreaterThan(100)
})

test('every assault fits the instanced pool and idle defence eventually loses',()=>{
 for(const w of stages.mountain.waves){
  const g=start(w.wave)
  for(let i=0;i<140&&g.state==='combat';i++){
   g.update(1)
   expect(g.enemies.length).toBeLessThanOrEqual(maxTroops)
  }
  expect(g.state).toBe('defeat')
 }
})
