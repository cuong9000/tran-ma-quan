import {expect,test} from 'vitest'
import * as T from 'three'
import {atlasWeather} from './atlasWeather'

test('map weather keeps stable per-region batches and reduces density without rerolling seeds',()=>{
 for(let region=0;region<5;region++){
  const {root,update}=atlasWeather(region)
  const layers=root.children.filter(child=>child instanceof T.Mesh && child.geometry.isInstancedBufferGeometry) as T.Mesh<T.InstancedBufferGeometry,T.ShaderMaterial>[]
  expect(layers).toHaveLength(2)
  expect(root.children.length).toBeLessThanOrEqual(3)
  const counts=layers.map(m=>m.geometry.instanceCount)
  const seeds=layers.map(m=>m.geometry.attributes.seed)
  update(12.7,1,true)
  for(const [i,layer] of layers.entries()){
   expect(layer.geometry.instanceCount).toBeGreaterThan(0)
   expect(layer.geometry.instanceCount).toBeLessThan(counts[i])
   expect(layer.material.uniforms.clock.value).toBe(12.7)
   expect(layer.material.uniforms.focus.value).toBe(1)
  }
  update(0,0,false)
  for(const [i,layer] of layers.entries()){
   expect(root.children).toContain(layer)
   expect(layer.geometry.instanceCount).toBe(counts[i])
   expect(layer.geometry.attributes.seed).toBe(seeds[i])
   expect(seeds[i].count).toBe(counts[i])
   expect(seeds[i].array.every(Number.isFinite)).toBe(true)
   expect(layer.material.uniforms.clock.value).toBe(0)
   expect(layer.material.uniforms.flash.value).toBe(0)
  }
 }
})

test('only the harbour flashes, with a gradual rise, fall and quiet frame',()=>{
 const weather=Array.from({length:5},(_,i)=>atlasWeather(i))
 const values=weather.map(({root,update})=>{
  const flash=(root.children[0] as T.Mesh<T.BufferGeometry,T.ShaderMaterial>).material.uniforms.flash
  return [0,2.08,2.4,2.72,3.3,0].map(time=>{
   update(time,1,false)
   return flash.value
  })
 })
 values.forEach((v,i)=>{
  if(i===1) expect(v.map(n=>Number(n.toFixed(2)))).toEqual([0,.5,1,.5,0,0])
  else expect(v.every(n=>n===0)).toBe(true)
 })
})
