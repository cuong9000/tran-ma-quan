import * as T from 'three'
import {expect,test} from 'vitest'
import {Game} from './game'
import {aimHeight} from './campaigns'
import {summonsList,summons,windup,interval,type SummonId} from './command'
import {guardianFx} from './guardianFx'
import {foreClaw,fangs} from './guardianTiger'
import type {GuardianPost} from './guardianBattle'

function start(id:SummonId){
 const game=new Game()
 game.startPass('mountain')
 game.next()
 game.update(8)
 game.kills=200
 const targets=game.enemies.filter(e=>!e.hidden&&!e.reserve&&!e.launch).slice(0,5)
 expect(targets).toHaveLength(5)
 game.enemies=targets
 for(const [i,e] of targets.entries()){
  e.x=i*1.2;e.z=-29;e.y=1
 }
 game.command.issue(game,'focus',targets[0])
 expect(game.command.summon(game,id)).toBe(true)
 return game
}

test('The foreclaw reaches a moving target on the damage tick and holds through pause',()=>{
 const g=start('tiger'),c=g.command,s=c.active!,e=g.enemies[0]
 const {fx}=rig()
 const damage:number[]=[]
 function advance(dt:number){
  g.run.seconds+=dt
  c.update(g,dt,(_,enemy,power)=>{expect(enemy).toBe(e);damage.push(power)})
  fx.update(g,false,false,false)
 }
 advance(.21)
 expect(s.aim?.x).toEqual(e.x)
 expect(damage).toEqual([])
 e.x=2.91;e.z=-22
 advance(windup-.21)
 expect(damage).toEqual([summons.tiger.power])
 expect(s.aim).toBeUndefined()
 expect(s.x).toEqual(e.x)
 const claw=new T.Vector3(...foreClaw).applyMatrix4(fx.transform)
 expect(claw.distanceTo(new T.Vector3(e.x,e.y+aimHeight(e),e.z))).toBeLessThan(1e-5)
 const landed=fx.transform.clone()
 g.pause()
 fx.update(g,false,false,false)
 expect(fx.transform.equals(landed)).toBe(true)
 fx.dispose()
})

test('Tiger alternates both swipes with a bite and returns to the first swipe',()=>{
 const g=start('tiger'),{fx}=rig(),e=g.enemies[0]
 for(const [i,tip] of [foreClaw,foreClaw,fangs,foreClaw].entries()){
  e.x=i%2?-6:5;e.z=-27+i
  const dt=i?interval:windup
  g.run.seconds+=dt
  g.command.update(g,dt,()=>{})
  fx.update(g,false,false,false)
  const contact=new T.Vector3(...tip).applyMatrix4(fx.transform)
  expect(contact.distanceTo(new T.Vector3(e.x,e.y+aimHeight(e),e.z))).toBeLessThan(1e-5)
 }
 fx.dispose()
})

test('Wind-up does not retain a despawned enemy or inflict phantom damage',()=>{
 const g=start('tiger'),c=g.command
 g.run.seconds+=.3
 c.update(g,.3,()=>{throw Error('early damage')})
 expect(c.active?.aim).toBeDefined()
 g.enemies=[]
 g.run.seconds+=.35
 c.update(g,.35,()=>{throw Error('phantom damage')})
 expect(c.active?.aim).toBeUndefined()
 expect(c.active?.pulse).toBeGreaterThan(.76)
})

test.each(['phoenix','immortal'] as const)('%s sends a projectile before the damage tick',id=>{
 const g=start(id),c=g.command
 const {fx,strip}=rig()
 g.run.seconds+=.44
 c.update(g,.44,()=>{throw Error('early damage')})
 fx.update(g,false,false,false)
 expect(strip.visible).toBe(true)
 expect(strip.geometry.drawRange.count).toBeGreaterThan(0)
 fx.update(g,false,true,false)
 expect(strip.visible).toBe(false)
 fx.dispose()
})

test.each(summonsList)('%s records the actual secondary hits before enemies are recycled',id=>{
 const g=start(id),c=g.command,s=c.active!
 const at=g.run.seconds
 const points:{x:number,y:number,z:number}[]=[]
 g.run.seconds+=windup
 c.update(g,windup,(_,e,power)=>{
  expect(power).toBe(summons[id].power)
  points.push({x:e.x,y:e.y+aimHeight(e),z:e.z})
  e.x=333
 })
 expect(points.length).toBe(({dragon:3,phoenix:5,immortal:3,tiger:1,turtle:1})[id])
 expect({x:s.x,y:s.y,z:s.z}).toEqual(points[0])
 expect(s.splashes).toEqual(points.slice(1))
 expect(c.record()?.last).toEqual({id,at})
 g.enemies=g.enemies.slice(0,1)
 g.run.seconds+=interval
 c.update(g,interval,()=>{})
 expect(s.splashes).toEqual([])
})

function rig(){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(54,16/9,.05,600)
 camera.position.y=7
 camera.updateMatrixWorld()
 let impacts=0
 const post:GuardianPost={root:new T.Group(),pulse(){impacts++},depth:{
  uDepth:{value:null},uHasDepth:{value:0},uNear:{value:.05},uFar:{value:600},uScreen:{value:new T.Vector2(1280,720)}
 }}
 const fx=guardianFx(scene,camera,post)
 const [strip,shield]=post.root.children as T.Mesh[]
 return {fx,strip,shield,post,scene,impacts:()=>impacts}
}

test.each(summonsList)('%s lights follow the strike and settle before the next wind-up',id=>{
 const g=start(id),s=g.command.active!
 const {fx,scene}=rig()
 const light=scene.getObjectByName('guardian · glints') as T.Mesh
 const draw=(dt:number,reduced=false)=>{
  g.run.seconds+=dt
  g.command.update(g,dt,()=>{})
  fx.update(g,false,reduced,false)
  const attribute=light.geometry.attributes.radiance
  let peak=0
  for(let i=0;i<light.geometry.drawRange.count/6*4;i++)
   peak=Math.max(peak,attribute.getX(i),attribute.getY(i),attribute.getZ(i))
  return peak
 }
 const hit=draw(windup)
 expect(s.strikes).toBe(1)
 expect(hit).toBeGreaterThan(.3)
 expect(draw(.65)).toBeLessThan(hit*.1)
 const steady=draw(.04,true)
 expect(draw(interval-.69-.05,true)).toEqual(steady)
 expect(s.aim).toBeDefined()
 expect(draw(0)).toBeCloseTo(hit)
 expect(draw(.055)).toBeCloseTo(hit)
 expect(s.strikes).toBe(2)
 fx.dispose()
})

test.each(summonsList)('%s uses one dynamic trace, fixed-clock contacts and lower detail on mobile',id=>{
 const g=start(id),s=g.command.active!
 const {fx,strip,shield,post,impacts}=rig()
 fx.update(g,false,false,false)
 expect(strip.visible).toBe(false)
 expect(shield.visible).toBe(false)
 g.run.seconds+=windup
 g.command.update(g,windup,()=>{})
 fx.update(g,false,false,false)
 expect(strip.visible).toBe(true)
 expect(shield.visible).toBe(id==='turtle')
 const indices=strip.geometry.drawRange.count
 expect(indices).toBeGreaterThan(0)
 expect(indices).toBeLessThan(strip.geometry.index!.count)
 const xyz=strip.geometry.attributes.position.array
 const snapshot=xyz.slice()
 g.pause()
 fx.update(g,false,false,false)
 expect(xyz.every((v,i)=>v===snapshot[i])).toBe(true)
 expect(impacts()).toBe(id==='tiger'?1:0)
 fx.update(g,false,false,true)
 expect(strip.geometry.drawRange.count).toBeLessThan(indices)
 fx.update(g,false,true,true)
 expect(strip.visible).toBe(false)
 expect(shield.visible).toBe(id==='turtle')
 s.pulse=.66
 fx.update(g,false,false,false)
 expect(strip.visible).toBe(true)
 expect(strip.geometry.drawRange.count).toBeLessThan(indices)
 s.pulse=.84
 fx.update(g,false,false,false)
 expect(strip.visible).toBe(false)
 fx.update(g,true,false,false)
 expect(shield.visible).toBe(false)
 fx.dispose()
 expect(post.root.children).toHaveLength(0)
})
