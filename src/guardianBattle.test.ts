import * as T from 'three'
import {expect,test} from 'vitest'
import {Game} from './game'
import {aimHeight} from './campaigns'
import {summonsList,summons,windup,interval,type SummonId} from './command'
import {guardianFx} from './guardianFx'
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
 return {fx,strip,shield,post,impacts:()=>impacts}
}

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
