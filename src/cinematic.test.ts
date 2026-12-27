import * as T from 'three'
import {expect,test} from 'vitest'
import {cinematic,filmUniforms} from './cinematic'
import {skyState} from './dayWeather'
import {wind} from './wind'

function setup(){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(49,16/9,.05,550)
 const sun=new T.DirectionalLight(),rim=new T.DirectionalLight(),ambient=new T.HemisphereLight()
 const uniforms=filmUniforms(),fx=cinematic(scene,camera,{sun,rim,ambient},uniforms)
 return {scene,camera,uniforms,fx,ambient,rim}
}

test('sun position follows the sky instead of the weapon and exits cleanly behind the eye',()=>{
 const {camera,uniforms,fx}=setup()
 const update=()=>fx.update('mountain',skyState('mountain',6),6,.01,false,false)
 camera.rotation.x=-.105
 camera.updateMatrixWorld()
 update()
 const light=uniforms.sunScreen.value
 expect(light.x).toBeCloseTo(.305,2)
 expect(light.y).toBeCloseTo(.77,1)
 expect(light.w).toBe(1)
 camera.position.set(50,20,-10);camera.updateMatrixWorld()
 update()
 expect(light.x).toBeCloseTo(.305,2)
 camera.rotation.y=Math.PI;camera.updateMatrixWorld()
 update()
 expect(light.w).toBe(0)
})

test('one pooled reflection for muzzle and shell, stable on pause, absent for reduced motion and low quality',()=>{
 const {scene,fx,uniforms,ambient,rim}=setup()
 const original=ambient.groundColor.clone(),pos=rim.position.clone()
 const update=(dt:number,quiet=false,low=false,end=0)=>fx.update('abyss',skyState('abyss',65),65,dt,quiet,low,end)
 const at=new T.Vector3(1,2,-50)
 update(0)
 for(const kind of [0,1,2,'spell','blast'] as const){
  fx.ignite(at,kind)
  update(.05)
  const bright=fx.intensity
  expect(bright).toBeGreaterThan(0)
  update(0)
  expect(fx.intensity).toBe(bright)
  expect(scene.children).toHaveLength(1)
  update(.5)
  expect(fx.intensity).toBe(0)
 }
 expect(uniforms.umbra.value).toBe(1)
 for(const mode of ['low','motion','end']){
  update(0)
  fx.ignite(at,'blast')
  update(.05,mode==='motion',mode==='low',Number(mode==='end'))
  expect(fx.intensity).toBe(0)
  expect(scene.children).toHaveLength(0)
 }
 fx.clear()
 expect(uniforms.film.value.x).toBe(0)
 expect(ambient.groundColor).toEqual(original)
 expect(rim.position).toEqual(pos)
})

test.each(['coast','grove','heaven','mountain','abyss'] as const)('%s · a single seeded wind mesh, weather fade and reduced mode',zone=>{
 const scene=new T.Scene(),fx=wind(scene)
 fx.update(zone,3,true,false,0)
 expect(scene.children).toHaveLength(1)
 const mesh=scene.children[0] as T.Mesh<T.InstancedBufferGeometry,T.ShaderMaterial>
 const count=mesh.geometry.instanceCount
 expect(count).toBeGreaterThan(0)
 expect(mesh.geometry.attributes.seed.count).toBe(count)
 expect(mesh.geometry.attributes.position.array.every(Number.isFinite)).toBe(true)
 fx.update(zone,3,true,true,0,.73)
 expect(mesh.geometry.instanceCount).toBeLessThan(count)
 expect(mesh.material.uniforms.state.value.w).toBeLessThan(1)
 fx.update(zone,3,true,true,0,1)
 expect(mesh.visible).toBe(false)
 fx.update(zone,3,false,false,0)
 expect(mesh.visible).toBe(false)
 fx.dispose()
 expect(scene.children).toHaveLength(0)
})
