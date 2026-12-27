import * as T from 'three'
import {expect,test} from 'vitest'
import {weaponLight} from './weaponLight'

const from=new T.Vector3(0,-.33,-1.46),to=new T.Vector3(0,0,-55)
function setup(){
 const root=new T.Group()
 const depth={
  uDepth:{value:null},uScreen:{value:new T.Vector2(1280,720)},
  uHasDepth:{value:0},uNear:{value:.05},uFar:{value:550}
 }
 const fx=weaponLight(root,depth)
 const strips=root.children[0] as T.Mesh<T.BufferGeometry,T.ShaderMaterial>
 const smoke=root.children[1] as T.Mesh<T.InstancedBufferGeometry,T.ShaderMaterial>
 return {root,depth,fx,strips,smoke}
}

test.each([0,1,2])('weapon %i · release follows muzzle and survives pause without following the next shot',i=>{
 const {fx,strips,smoke,root,depth}=setup()
 expect(root.children).toHaveLength(2)
 expect(strips.material.uniforms.uDepth).toBe(depth.uDepth)
 expect(smoke.material.uniforms.uHasDepth).toBe(depth.uHasDepth)
 expect(strips.material.forceSinglePass).toBe(true)
 const start=from.clone(),end=to.clone()
 fx.fire(start,end,i)
 start.set(200,200,200);end.copy(start)
 fx.update(.09,false,false)
 expect(fx.count).toBe(1)
 expect(strips.visible).toBe(true)
 expect(smoke.visible).toBe(i===1)
 const xyz=strips.geometry.getAttribute('position')
 const initial=xyz.array.slice()
 const bounds=new T.Box3().setFromBufferAttribute(xyz as T.BufferAttribute)
 expect(bounds.min.z).toBeLessThan(from.z)
 expect(bounds.min.z).toBeGreaterThan(-6)
 expect(bounds.max.x).toBeGreaterThan(.10)
 expect(bounds.max.x).toBeLessThan(1)
 const size=strips.geometry.drawRange.count
 fx.update(0,false,false)
 expect(xyz.array).toEqual(initial)
 fx.update(0,false,true)
 expect(strips.geometry.drawRange.count).toBeLessThan(size)
 fx.update(.075,false,false)
 expect(xyz.array).not.toEqual(initial)
 fx.update(.65,false,false)
 expect(fx.count).toBe(0)
 expect(root.children.every(m=>!m.visible)).toBe(true)
 fx.dispose()
 expect(root.children).toHaveLength(0)
})

test('rapid, cannon and bow silhouettes, cooling and pool limits',()=>{
 const {fx,root,strips,smoke}=setup()
 const sizes=new Set<number>()
 for(const i of [0,1,2,3]){
  fx.update(0,true,false)
  fx.fire(from,to,i%3,i===3)
  fx.update(.075,false,false)
  sizes.add(strips.geometry.drawRange.count)
 }
 expect(sizes.size).toBe(4)
 const up=from.clone().add(new T.Vector3(0,9,0))
 for(let i=0;i<24;i++)fx.fire(from,up,1)
 fx.update(.08,false,false)
 expect(fx.count).toBe(6)
 const idx=strips.geometry.index!
 expect(strips.geometry.drawRange.count).toBeLessThanOrEqual(idx.count)
 expect(Math.max(...idx.array)).toBeLessThan(strips.geometry.getAttribute('position').count)
 expect(smoke.geometry.instanceCount).toBeLessThanOrEqual(smoke.geometry.getAttribute('sprite').count)
 for(const m of [smoke,strips])for(const attr of Object.values(m.geometry.attributes)){
  expect(attr.array.every(Number.isFinite)).toBe(true)
 }
 fx.update(.28,false,false)
 expect(smoke.visible).toBe(true)
 expect(smoke.geometry.getAttribute('phase').getZ(0)).toBeGreaterThan(0)
 fx.update(0,true,false)
 fx.fire(from,from,1)
 fx.fire(from,to,-1)
 fx.update(0,false,false)
 expect(fx.count).toBe(0)
 expect(root.children.some(m=>m.visible)).toBe(false)
 fx.dispose()
})
