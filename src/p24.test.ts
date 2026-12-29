import {expect,test} from 'vitest'
import * as T from 'three'
import {Game} from './game'
import {campaigns} from './pass'
import type {Campaign} from './campaigns'
import {skyState,dayWeather} from './dayWeather'
import {defeatDuration,victoryFlight} from './afterFlight'
import {migrate,restore,snapshot} from './save'
import {defenceFx} from './defenceFx'
import {beachEye} from './shore'

const regions:Campaign[]=['mountain','coast','grove','heaven','abyss']
function battle(id:Campaign,wave:number,camp=false){
 const g=new Game()
 g.startPass(id)
 g.wave=wave
 g.kills=campaigns[id].totals[wave-Number(!camp)]
 if(camp)g.state='intermission'
 else g.next()
 return g
}
test.each(regions)('%s · complete day, night and dawn with quiet lightning in reduced motion',id=>{
 const sky=(t:number)=>skyState(id,t)
 expect([0,38,64,94,112].map(t=>sky(t).phase)).toEqual(['day','sunset','night','dawn','day'])
 expect(sky(112)).toEqual(sky(0))
 for(const t of [18,38,64]){
  expect(sky(t).intensity).toBe(1)
  expect(sky(t).flash).toBe(Number(sky(t).condition==='storm'))
  expect(skyState(id,t,true).flash).toBe(0)
 }
})
test('precipitation, moonlight and fog respect the active region and release all meshes',()=>{
 const scene=new T.Scene(),camera=new T.PerspectiveCamera()
 scene.fog=new T.FogExp2(0xffffff,.005)
 const sun=new T.DirectionalLight()
 scene.add(sun,new T.HemisphereLight())
 const sky=dayWeather(scene,camera),g=battle('mountain',4)
 const points=scene.children.find(o=>o instanceof T.Points) as T.Points
 g.run.seconds=18
 sky.update(g,false,false,true)
 expect(points.visible).toBe(true)
 expect(points.geometry.drawRange.count).toBe(800)
 sky.update(g,false,true,true)
 expect(points.visible).toBe(false)
 g.run.seconds=38
 sky.update(g,false,false,true)
 expect(scene.fog.density).toBeGreaterThan(.01)
 g.run.seconds=68
 sky.update(g,false,false,true)
 expect(sun.intensity).toBeLessThan(.5)
 sky.dispose()
 expect(scene.children).toHaveLength(2)
})
test.each(regions)('%s · construction orders carry over, save and cannot be duplicated',id=>{
 const g=battle(id,6,true)
 const d=g.garrison
 expect(d.orders(g)).toBe(4)
 expect(d.build(g,'tower')).toBe(true)
 const record=snapshot(g,0)
 expect(migrate(record)).toEqual(record)
 const copy=new Game()
 copy.start(id)
 restore(copy,migrate(record)!)
 expect(copy.garrison.tower).toBe(1)
 expect(copy.garrison.build(copy,'ward')).toBe(true)
 expect(copy.garrison.build(copy,'tower')).toBe(true)
 expect(copy.garrison.build(copy,'tower')).toBe(true)
 expect(copy.garrison.orders(copy)).toBe(0)
 expect(copy.garrison.build(copy,'tower')).toBe(false)
 copy.next()
 expect(copy.garrison.shield).toBe(24)
 expect(copy.garrison.build(copy,'ward')).toBe(false)
 expect(copy.openCards()).toBe(true)
 expect(copy.garrison.orders(copy)).toBe(0)
 copy.next()
 expect(copy.garrison.orders(copy)).toBe(0)
 copy.startPass(id)
 expect(copy.garrison.tower+copy.garrison.ward).toBe(0)
 for(const tower of [-1,.5,3,NaN,'1'])expect(migrate({...record,fortifications:{tower,ward:0}})).toBeUndefined()
 const old={...record,fortifications:undefined}
 expect(migrate(old)?.wave).toBe(6)
})
test('ward blocks only available charge and has one recharge timer across card selection',()=>{
 const g=battle('grove',3,true)
 const d=g.garrison
 d.build(g,'ward')
 g.next()
 expect(d.absorb(9)).toBe(0)
 expect(d.absorb(17)).toBe(2)
 g.update(1)
 g.openCards()
 g.update(120)
 g.next()
 expect(d.shield).toBe(0)
 g.update(12.98)
 expect(d.shield).toBe(0)
 g.update(.03)
 expect(d.shield).toBe(24)
})
test('garrison chooses the nearest visible enemy and cannot hit a recycled recruit',()=>{
 const g=battle('mountain',4),d=g.garrison
 const e=g.enemies.find(x=>!x.hidden)!
 e.z=-18;e.x=0
 const hits:number[]=[]
 const advance=(dt:number)=>d.update(g,dt,(_,target,damage)=>{hits.push(target.uid,damage)})
 advance(1)
 expect(hits).toEqual([e.uid,9])
 advance(2.5)
 advance(.31)
 expect(d.volleys[0]?.uid).toBe(e.uid)
 e.uid=987654
 advance(.12)
 expect(hits).toHaveLength(2)
})
test('gate breaks only on timeout and intruders keep coming until next camp',()=>{
 const g=battle('coast',7)
 g.update(4)
 expect(g.breach.target?.kind).toBe('ram')
 g.update(4.1)
 expect(g.breach.gateBroken).toBe(true)
 expect(g.breach.target?.kind).toBe('intruder')
 g.breach.damage(200)
 g.update(7.1)
 expect(g.breach.target?.kind).toBe('intruder')
 g.wave=9;g.state='intermission';g.next()
 expect(g.breach.gateBroken).toBe(false)
 expect(g.breach.target).toBeUndefined()
})
test('an aimed bolt charges the repeater, a paused shot cannot harm the climber',()=>{
 const g=battle('mountain',4)
 g.update(3)
 const hp=g.breach.target!.hp
 g.pause()
 expect(g.intercept(0)).toBe(0)
 g.resume()
 expect(g.fire()).toBe(true)
 expect(g.intercept(0)).toBe(18)
 expect(g.breach.target!.hp).toBe(hp-18)
 expect(g.boltCharge).toBe(1)
})
test('allied bolts can finish an objective without adding to the player’s shooting statistics',()=>{
 const g=battle('mountain',2)
 const e=g.enemies.find(x=>!x.hidden&&!x.reserve&&x.id==='vanguard')!
 e.hp=1;e.z=-19;e.x=0
 g.kills=campaigns.mountain.totals[2]-1
 g.update(1.55)
 expect(g.wave).toBe(3)
 expect([g.run.shots,g.run.hits]).toEqual([0,0])
})
test('a legacy battle has no construction, sentry shots or breach contacts',()=>{
 const g=new Game()
 g.start('mountain')
 g.wave=7
 g.next()
 g.update(12)
 expect(g.breach.target).toBeUndefined()
 expect(g.garrison.volleys).toHaveLength(0)
 g.wave=9;g.state='intermission'
 expect(g.garrison.build(g,'ward')).toBe(false)
 expect(snapshot(g,0).fortifications).toBeUndefined()
})
test.each(regions)('%s · climbing, aim hit, frost and cannon interception',id=>{
 const g=battle(id,4)
 g.update(3.5)
 const t=g.breach.target!
 expect(t.kind).toBe('climber')
 const eye=new T.Vector3(0,g.beach?beachEye:7,0)
 const ray=new T.Ray(eye,new T.Vector3(t.x,t.y,t.z).sub(eye).normalize())
 expect(g.breach.trace(ray,2)).toBeUndefined()
 expect(g.breach.trace(ray,100)).toBeGreaterThan(4)
 const age=t.age
 expect(g.skill(0)).toBe(true)
 g.update(.6)
 expect(t.age).toBe(age)
 const seconds=g.run.seconds
 g.pause();g.update(60)
 expect(g.run.seconds).toBe(seconds)
 g.resume()
 const hp=t.hp
 expect(g.breach.damage(g.stats(1).damage)).toBe(hp)
 expect(g.breach.target).toBeUndefined()
 expect(g.breach.gateBroken).toBe(false)
})
test.each(regions)('%s · giant attacks three directions with a hittable core and bounded draw batches',id=>{
 const g=battle(id,10)
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(60,16/9)
 camera.position.y=g.beach?beachEye:7
 camera.updateMatrixWorld()
 const fx=defenceFx(scene,camera)
 g.garrison.ward=1
 g.garrison.tower=1
 const sides:number[]=[]
 for(let i=0;i<3;i++){
  g.update(i?1.5:2)
  const t=g.breach.target!
  expect(t.kind).toBe('claw')
  sides.push(t.side)
  fx.update(g,false,false)
  scene.traverse(m=>{
   if(!(m instanceof T.InstancedMesh))return
   expect(m.count).toBeLessThanOrEqual(m.instanceMatrix.count)
   expect(m.instanceMatrix.array.every(Number.isFinite)).toBe(true)
  })
  g.breach.damage(200)
 }
 expect(sides).toEqual([-1,1,0])
 fx.dispose()
 expect(scene.children).toHaveLength(0)
})
test('defeat route approaches the wall and stays stationary with reduced motion',()=>{
 const flight=victoryFlight('mountain',true)
 const cam=new T.PerspectiveCamera(57,16/9)
 flight(0,cam,false)
 const initial=cam.position.clone()
 flight(defeatDuration/2,cam,false)
 expect(cam.position.y).toBeLessThan(initial.y)
 flight(0,cam,true)
 const still=cam.matrixWorld.clone()
 flight(defeatDuration,cam,true)
 expect(cam.matrixWorld.equals(still)).toBe(true)
})
