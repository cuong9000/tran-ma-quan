import * as T from 'three'
import {Forge} from './meshForge'

// Cache one baked geometry per sculpt. Copied meshes have their own pose,
// but never contribute to hit testing or the vulnerable core.
const templates=new Map<(f:Forge)=>void,T.Group>()
export function attach(socket:T.Object3D,name:string,build:(f:Forge)=>void){
 let template=templates.get(build)
 if(!template){
  const f=new Forge(true)
  build(f)
  template=f.finish()
  templates.set(build,template)
 }
 const group=template.clone()
 group.name=name
 for(const mesh of group.children){
  mesh.name=name+'-'+mesh.name
  mesh.userData.bossDetail=true
  mesh.raycast=()=>{}
 }
 socket.add(group)
 return group
}
