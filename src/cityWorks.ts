import * as T from 'three'
import {Surface} from './gateCitadel'
import {plots} from './cityCourt'
import type {Branch} from './training'

const ease=T.MathUtils.smoothstep
// Fixed-size temporary building yard. Four timbers rise in staggered pairs,
// then brass braces slide home before the last tiles appear.
export function cityWorks(){
 const root=new T.Group()
 root.name='Assembly'
 const scaffold=new Surface(),rail=new Surface()
 scaffold.rod([0,0,0],[0,1,0],.052,0x9e5226,.044,7)
 for(const y of [.015,.38,.79,.94]){
  scaffold.rod([0,y,0],[0,y+.032,0],.074,0x71371a,.074,8)
  scaffold.rod([0,y+.01,0],[0,y+.018,0],.076,0xfcbe54,.076,8)
 }
 rail.block(0,0,0,2,.083,.081,0xac5525)
 rail.block(0,.047,0,2,.014,.089,0xffdb8c)
 const mat=new T.MeshStandardMaterial({vertexColors:true,metalness:.35,roughness:.49})
 const column=scaffold.mesh('Construction pole',mat)
 const beam=rail.mesh('Brass brace',mat)
 const posts=new T.InstancedMesh(column.geometry,mat,4)
 const braces=new T.InstancedMesh(beam.geometry,mat,4)
 const matrix=new T.Matrix4(),turn=new T.Matrix4().makeRotationY(Math.PI/2)
 const geo=new T.OctahedronGeometry(.09)
 const rivets=new T.InstancedMesh(geo,new T.MeshBasicMaterial({color:0xffe08d,toneMapped:false}),4)
 for(const mesh of [posts,braces,rivets]){
  mesh.frustumCulled=false
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  root.add(mesh)
 }
 root.visible=false
 return {root,update(key:Branch,level:number,u:number){
  root.visible=u>=0&&u<.74&&key!=='walls'
  if(!root.visible)return
  const rear=key==='mana'||key==='haste'
  const x=rear?2.36:level===1?2.11:4.076,z=rear?2.36:1.72
  const top=rear?(key==='mana'?level*1.54+1.07:level*.94+1.75):level===1?2.43:2.92
  root.position.set(...plots[key])
  if(!rear)root.position.z-=.61
  const lift=ease(u,.07,.51)
  const shrink=1-ease(u,.55,.74)
  for(let i=0;i<4;i++){
   const dx=i%2?1:-1,dz=i<2?-1:1
   const v=u-.025*i
   const high=top*ease(v,0,.131)*shrink
   const extension=ease(v,.125,.215)
   const y=.14+Math.min(high,top*(.26+.71*lift))
   posts.setMatrixAt(i,matrix.makeScale(shrink,high+.001,shrink).setPosition(dx*x,.14,dz*z))
   if(i<2)matrix.makeScale(x*extension,shrink,shrink).setPosition(0,y,dx*z)
   else matrix.makeScale(shrink,shrink,z*extension).multiply(turn).setPosition(dx*x,y,0)
   braces.setMatrixAt(i,matrix)
   const flare=(1+.85*Math.sin(u*52+i))*extension*shrink
   rivets.setMatrixAt(i,matrix.makeScale(flare,flare*1.7,flare).setPosition(dx*x,y,dz*z))
  }
  posts.instanceMatrix.needsUpdate=braces.instanceMatrix.needsUpdate=rivets.instanceMatrix.needsUpdate=true
 }}
}
