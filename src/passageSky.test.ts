import {expect,it,vi} from 'vitest'
import type * as T from 'three'
import {passageSky} from './passageSky'

it('leaves the scene untouched outside the cloud pass and reuses the same quad',()=>{
 const sky=passageSky()
 const draw=vi.fn((_mesh:T.Mesh<T.BufferGeometry,T.ShaderMaterial>)=>{
  expect(renderer.autoClear).toBe(false)
 })
 const renderer={autoClear:true,domElement:{width:844,height:390},render:draw} as unknown as T.WebGLRenderer
 sky.render(renderer,'coast',0,0,false)
 expect(draw).not.toHaveBeenCalled()
 sky.render(renderer,'coast',.4,.15,false)
 expect(renderer.autoClear).toBe(true)
 const mesh=draw.mock.calls[0][0],u=mesh.material.uniforms
 const color=u.mist.value.getHex()
 expect(u.aspect.value).toBeCloseTo(844/390)
 expect(mesh.material.depthWrite).toBe(false)
 const release=vi.fn()
 u.clouds.value.addEventListener('dispose',release)
 renderer.domElement.width=320
 renderer.autoClear=false
 sky.render(renderer,'abyss',1.05,.48,true)
 expect(renderer.autoClear).toBe(false)
 expect(draw.mock.calls[1][0]).toBe(mesh)
 expect(u.aspect.value).toBeCloseTo(320/390)
 expect(u.mist.value.getHex()).not.toBe(color)
 expect(u.low.value).toBe(true)
 expect(u.amount.value).toBe(1)
 sky.dispose()
 expect(release).toHaveBeenCalledOnce()
})

it('restores the previous clear mode even after a failed draw',()=>{
 const renderer={autoClear:true,domElement:{width:16,height:9},render(){throw Error('draw failed')}} as unknown as T.WebGLRenderer
 const sky=passageSky()
 expect(()=>sky.render(renderer,'grove',1,1,false)).toThrow('draw failed')
 expect(renderer.autoClear).toBe(true)
 sky.dispose()
})
