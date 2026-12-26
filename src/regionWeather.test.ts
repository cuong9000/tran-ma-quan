import {expect,test} from 'vitest'
import * as T from 'three'
import {regionWeather} from './regionWeather'
import type {Game} from './game'
import {buildGrove} from './groveWorld'
import {buildHeaven} from './heavenWorld'
import {buildAbyss} from './abyssWorld'

function setup(){
 const coast=new T.Group()
 const climate=regionWeather(coast)
 const game:Pick<Game,'campaign'|'state'|'wave'|'unified'>={campaign:'coast',state:'combat',wave:1,unified:true}
 const weather=Object.freeze({storm:1,flare:.4,rage:.7})
 const step=(seconds:number,reduced=false)=>climate.update(seconds,reduced,weather,game)
 return {coast,climate,game,step,weather,stage:climate.front.value}
}

test('the bay storm grows across camps and clears without mutating dragon state or allocating more rain',()=>{
 const {game,step,coast,weather,stage}=setup()
 for(let wave=1;wave<=10;wave++){
  game.wave=wave
  const expected=wave<4?0:wave<7?.30:wave<10?.73:1
  expect(step(wave).storm).toBeCloseTo(expected)
  expect(coast.children.length).toBe(wave<4?0:1)
 }
 expect(coast.children[0]).toBeInstanceOf(T.LineSegments)
 expect(step(10)).toEqual(weather)
 game.state='victory'
 expect(step(10)).toEqual({storm:1,flare:0,rage:0})
 expect(step(13).storm).toBeCloseTo(.5)
 expect(step(16).storm).toBe(0)
 expect(coast.children[0].visible).toBe(false)
 game.state='preparation'
 expect(step(17)).toBe(weather)
 expect(stage.toArray()).toEqual([0,0,0,0])
 game.state='combat'
 game.unified=false
 expect(step(18)).toBe(weather)
 expect(coast.children[0].visible).toBe(false)
})

test('reduced motion, card breaks and pausing freeze the clock, regional switches clear the previous storm',()=>{
 const {game,step,coast,stage}=setup()
 game.wave=10
 step(1)
 step(3)
 game.state='paused'
 step(32)
 game.state='intermission'
 step(48)
 game.state='combat'
 expect(step(49,true).flare).toBe(0)
 expect(coast.children[0].visible).toBe(false)
 expect(stage.w).toBe(2)
 step(50)
 expect(stage.w).toBe(3)
 expect(coast.children[0].visible).toBe(true)
 game.campaign='heaven'
 step(51)
 expect(stage.toArray()).toEqual([1,1,1,0])
 expect(coast.children[0].visible).toBe(false)
 game.campaign='mountain'
 step(52)
 expect(stage.toArray()).toEqual([0,0,0,0])
})

test.each([
 ['grove',buildGrove,0xff6fa0],
 ['heaven',buildHeaven,0x69eeff],
 ['abyss',buildAbyss,0xff3276]
] as const)('%s shares its milestone uniform across sky and terrain, with no extra renderable', (campaign,build,edge)=>{
 const {climate,game,step,stage,coast}=setup()
 game.campaign=campaign
 const group=new T.Group()
 build(group,new T.Texture(),new T.Texture(),climate.front)
 let affected=0
 group.traverse(o=>{
  if(!(o instanceof T.Mesh||o instanceof T.Points)||!(o.material instanceof T.ShaderMaterial))return
  const mat=o.material
  if(!/uniform vec4 front/.test(mat.vertexShader+mat.fragmentShader))return
  expect(mat.uniforms.front).toBe(climate.front)
  affected++
 })
 expect(affected).toBeGreaterThanOrEqual(2)
 const fog=new T.FogExp2(0x123456)
 const sun=new T.DirectionalLight(),rim=new T.DirectionalLight()
 for(const wave of [1,4,7,10]){
  game.wave=wave
  step(wave)
  expect(stage.toArray().slice(0,3)).toEqual([Number(wave>=4),Number(wave>=7),Number(wave===10)])
 }
 climate.tint(fog,sun,rim)
 expect(rim.color.getHex()).toBe(edge)
 expect(coast.children.length).toBe(0)
 game.state='victory'
 step(10)
 step(13)
 expect(stage.x).toBeCloseTo(.5)
 step(16)
 expect(stage.x+stage.y+stage.z).toBe(0)
})
