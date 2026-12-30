// Development-only bake of the pause and briefing sprites from the live meshes.
// Run node p55-icons.mjs while the Vite development server is running.
import * as T from 'three'
import {relicPool} from '../src/relicStage'
export function bake(){
 const size=160
 const output=document.createElement('canvas')
 output.width=size*3;output.height=size*2
 const c=output.getContext('2d')!
 const renderer=new T.WebGLRenderer({antialias:true})
 renderer.setSize(size,size)
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-1.06,1.06,1.06,-1.06,.1,10)
 camera.position.z=4
 const key=new T.DirectionalLight(0xfff1c8,2.25)
 key.position.set(-2,4,5)
 const rim=new T.DirectionalLight(0xcfefff,1.57)
 rim.position.set(1.2,-2,1)
 const models=relicPool()
 scene.add(key,rim,new T.HemisphereLight(0xfff5de,0xaba6f9,1.72))
 for(let id=0;id<6;id++){
  const m=models.get(id)
  m.update(.37,.21)
  m.root.rotation.y=.16
  scene.background=models.sky(id)
  scene.add(m.root)
  renderer.render(scene,camera)
  c.drawImage(renderer.domElement,id%3*size,Math.floor(id/3)*size)
  scene.remove(m.root)
 }
 models.dispose()
 renderer.dispose()
 return output.toDataURL('image/webp',.96)
}
