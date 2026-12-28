import {describe,expect,it,vi} from 'vitest'
import * as T from 'three'
import {gateCitadel} from './gateCitadel'
import {gateBridge} from './gateBridge'
import {gateShip} from './gateShip'
import {gateWater} from './gateWater'

describe('Hải Long Quan home scene',()=>{
 it('keeps the gate, the causeway and lamp heights aligned',()=>{
  const {root}=gateCitadel()
  root.position.set(15,6,-36)
  const bridge=gateBridge(new T.Texture(),new T.Texture())
  const entrance=new T.Vector3(0,.41,7.58)
  const road=new T.Vector3(0,6.35,.3)
  expect(root.localToWorld(entrance).distanceTo(bridge.localToWorld(road))).toBeLessThan(.2)
  const bounds=new T.Box3().setFromObject(root)
  expect(bounds.max.y).toBeGreaterThan(22)
  expect(bounds.max.y).toBeLessThan(25)
  expect(bridge.children.filter(o=>o instanceof T.Sprite)).toHaveLength(14)
 })
 it('keeps the hull at the waterline and shares deforming sails between boats',()=>{
  const {root,update}=gateShip(),copy=root.clone()
  const bounds=new T.Box3().setFromObject(root)
  expect(bounds.min.y).toBeLessThan(0)
  expect(bounds.max.y).toBeGreaterThan(7)
  const cloth=(node:T.Group)=>(node.getObjectByName('Battened sails') as T.Mesh).geometry.attributes.position
  expect(cloth(root)).toBe(cloth(copy))
  update(0)
  const initial=Array.from(cloth(root).array)
  update(1)
  expect(Array.from(cloth(copy).array)).not.toEqual(initial)
  update(0)
  expect(Array.from(cloth(root).array)).toEqual(initial)
 })
 it('uses a reflected camera below sea level, throttles updates and restores the render target on failure',()=>{
  const load=vi.spyOn(T.TextureLoader.prototype,'load').mockReturnValue(new T.Texture())
  const scene=new T.Scene()
  const sea=gateWater(scene)
  load.mockRestore()
  const surface=scene.children.find(o=>o instanceof T.Mesh&&o.geometry.type==='PlaneGeometry')!
  const camera=new T.PerspectiveCamera()
  camera.position.set(3,10,24)
  camera.rotation.set(-.1,.27,0,'YXZ')
  camera.layers.enable(1)
  const target=new T.WebGLRenderTarget(2,2)
  const setRenderTarget=vi.fn()
  const render=vi.fn((_scene:T.Scene,mirror:T.PerspectiveCamera)=>{
   expect(surface.visible).toBe(false)
   expect(mirror.position.toArray()).toEqual([3,-10,24])
   expect(mirror.rotation.x).toBeCloseTo(.1)
   expect(mirror.rotation.y).toBeCloseTo(.27)
   expect(mirror.layers.isEnabled(1)).toBe(false)
  })
  const renderer={domElement:{width:1280},getRenderTarget:()=>target,setRenderTarget,render}
  const step=(time:number)=>sea.update(renderer as unknown as T.WebGLRenderer,camera,time,new T.Group(),0)
  step(0);step(0);step(.015)
  expect(render).toHaveBeenCalledTimes(1)
  expect(surface.visible).toBe(true)
  render.mockImplementationOnce(()=>{throw new Error('test interruption')})
  expect(()=>step(1)).toThrow('test interruption')
  expect(setRenderTarget).toHaveBeenLastCalledWith(target)
  expect(surface.visible).toBe(true)
  sea.dispose()
  target.dispose()
 })
})
