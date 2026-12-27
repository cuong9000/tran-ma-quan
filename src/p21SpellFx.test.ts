import {expect,test} from 'vitest'
import * as T from 'three'
import {Game} from './game'
import {frostFx} from './frostFx'
import {createMagic} from './magic'
import {ThunderChain} from './storm'
import {MeteorField,impactAt} from './meteor'
import {meteorFx} from './meteorFx'
import {swordRainFx} from './swordRainFx'

test.each([true,false])('spell ornaments keep the cast anchors, pause and cancel together (low=%s)',low=>{
 const root=new T.Group(),cam=new T.PerspectiveCamera(52,16/9,.05,550)
 cam.position.y=7;cam.updateMatrixWorld()
 const depth={uDepth:{value:null},uScreen:{value:new T.Vector2(844,390)},
  uHasDepth:{value:0},uNear:{value:.05},uFar:{value:550}}
 const game=new Game()
 game.start('grove',true);game.next()
 const targets=game.enemies.filter(e=>!e.hidden&&e.def.lane==='land').slice(0,6)
 const frost=frostFx(root,depth,new T.Texture())
 const storm=createMagic(root,depth),chain=new ThunderChain(targets)
 const noise=new T.Texture(),field=new MeteorField(targets[0])
 const fire=meteorFx(root,depth,noise,()=>{},()=>{})
 const rain=swordRainFx(root)
 rain.cast(targets,cam,low)
 game.skill(0)
 game.frost!.age=.58
 chain.age=.36
 field.age=.44
 function frame(){
  frost.update(0,game.frost,targets,cam,low,false)
  storm.update(0,false,chain,low)
  fire.update(field,false,low,false)
  rain.update(.39)
 }
 frame()
 const ornaments=root.children.filter(o=>o.name.startsWith('spell-')) as T.InstancedMesh[]
 expect(ornaments.map(m=>m.count)).toEqual([low?8:16,8,low?14:24,low?24:48])
 const wing=root.getObjectByName('spell-vermilion')!
 const core=root.getObjectByName('meteor-core')!
 expect(wing.position.equals(core.position)).toBe(true)
 for(const m of ornaments){
  const pose=m.instanceMatrix.array.slice()
  expect(m.visible).toBe(true)
  expect(m.count).toBeLessThanOrEqual(m.instanceMatrix.count)
  expect(pose.every(Number.isFinite)).toBe(true)
  frame()
  expect(m.instanceMatrix.array).toEqual(pose)
 }
 field.age=impactAt+.14
 fire.update(field,false,low,false)
 expect(core.visible).toBe(false)
 expect(wing.visible).toBe(true)
 expect(wing.position.x).toBe(field.at.x)
 fire.update(field,false,low,true)
 frost.update(0,game.frost,targets,cam,low,true)
 storm.update(0,true,chain,low)
 rain.update(undefined)
 expect(ornaments.every(m=>!m.visible&&!m.count)).toBe(true)
 frost.dispose();storm.dispose();fire.dispose();noise.dispose();rain.dispose()
 expect(root.children).toHaveLength(0)
})
