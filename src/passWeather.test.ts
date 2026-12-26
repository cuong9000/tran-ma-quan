import * as T from 'three'
import {expect,test} from 'vitest'
import {Game} from './game'
import {passWeather} from './passWeather'

function setup(){
 const group=new T.Group(),front=new T.Vector4(),time={value:0}
 const sun=new T.DirectionalLight(),rim=new T.DirectionalLight(),fog=new T.FogExp2(0x80738b)
 const update=passWeather(group,new T.Texture(),time,front,fog,sun,rim)
 const game=new Game()
 game.startPass()
 game.state='combat'
 const drawables=()=>{
  let count=0
  group.traverseVisible(o=>{if(o instanceof T.Mesh||o instanceof T.Points)count++})
  return count
 }
 return {game,front,time,drawables,step:(seconds:number,reduced=false)=>update(seconds,reduced,game)}
}

test('Sơn Môn adds bounded scenery at the siege milestones, then clears it in legacy play',()=>{
 const {game,front,drawables,step}=setup()
 for(let wave=1;wave<=10;wave++){
  game.wave=wave
  step(wave)
  expect(drawables()).toBe(wave<4?1:7)
  expect(front.x>0).toBe(wave>=4)
  expect(front.y>0).toBe(wave>=7)
  expect(front.z>0).toBe(wave===10)
 }
 game.start('mountain',true)
 step(11)
 expect(drawables()).toBe(0)
 expect(front.toArray()).toEqual([0,0,0,0])
 game.start('coast')
 step(12)
 expect(drawables()).toBe(0)
})

test('pause and camp freeze the wind, reduced motion also suppresses lightning',()=>{
 const {game,front,time,step}=setup()
 game.wave=9
 step(0)
 step(.1)
 step(.2)
 expect(front.w).toBeGreaterThan(0)
 const frozen=time.value
 game.state='paused'
 step(.3)
 game.state='intermission'
 step(.4)
 expect(time.value).toBe(frozen)
 game.state='combat'
 step(.5,true)
 expect(front.w).toBe(0)
 expect(time.value).toBe(frozen)
})

test('victory clears the eclipse gradually but retains scorched props and fires',()=>{
 const {game,front,drawables,step}=setup()
 game.wave=10
 step(0)
 game.state='victory'
 step(.1)
 expect(front.z).toBe(1)
 for(let i=2;i<=70;i++)step(i/10)
 expect(front.z).toBe(0)
 expect(front.x).toBe(1)
 expect(front.w).toBe(0)
 expect(drawables()).toBe(7)
})
