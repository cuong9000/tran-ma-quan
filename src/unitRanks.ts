import * as T from 'three'
import type {Enemy} from './game'

// Raycasts and death animations retain the articulated model. Draw the living
// ranks as a batch per shared mesh rather than a call per soldier and limb.
const uniforms=[0xe1d9d2,0xc2cfda,0xffe0bc,0xffffff]
export function usesRanks(e:Enemy){
 return !!e.beach||e.id==='dread_guard'||e.id==='dread_rider'
}

export function unitRanks(scene:T.Scene){
 const parts=new Map<T.BufferGeometry,T.InstancedMesh>()
 const right=new Map<T.BufferGeometry,T.InstancedMesh>()
 const mirror=new T.Matrix4().makeScale(-1,1,1),matrix=new T.Matrix4()
 const tint=new T.Color()
 return {
  clear(){
   for(const batch of parts.values()){batch.count=0;batch.visible=false}
   for(const batch of right.values()){batch.count=0;batch.visible=false}
  },
  add(m:T.Group,e:Enemy){
   // Keep instance transforms right-handed. Mirror the whole right file
   // so face winding and the original raycast model still agree.
   const flipped=m.scale.x<0,batches=flipped?right:parts
   if(e.beach)tint.setHex(e.frozen?0x94f1ff:e.id==='cavalry'?0xffffff:uniforms[e.uid%4])
   m.traverseVisible(node=>{
    if(!(node instanceof T.Mesh))return
    let batch=batches.get(node.geometry)
    if(!batch){
     // Both feet of up to 48 infantry share a single draw, as do the
     // left and right limbs of each mount.
     batch=new T.InstancedMesh(node.geometry,node.material,e.beach?96:48)
     if(flipped)batch.scale.x=-1
     batch.frustumCulled=false
     batch.castShadow=e.beach||node.castShadow
     batch.receiveShadow=e.beach||node.receiveShadow
     batch.visible=false
     // Three allocates the weight texture using the current instance count.
     if(node.morphTargetInfluences)batch.setMorphAt(0,node)
     batch.count=0
     batch.instanceMatrix.setUsage(T.DynamicDrawUsage)
     scene.add(batch)
     batches.set(node.geometry,batch)
    }
    batch.setMatrixAt(batch.count,flipped?matrix.multiplyMatrices(mirror,node.matrixWorld):node.matrixWorld)
    if(batch.morphTexture){
     batch.setMorphAt(batch.count,node)
     if(!batch.count)batch.morphTexture.needsUpdate=true
    }
    // Keep the original guard's RGBA emissive mask and rider colours.
    if(e.beach)batch.setColorAt(batch.count,tint)
    if(++batch.count===1){
     batch.visible=true
     batch.instanceMatrix.needsUpdate=true
     if(batch.instanceColor)batch.instanceColor.needsUpdate=true
    }
   })
  },
  dispose(){
   for(const batches of [parts,right]){
    for(const batch of batches.values()){batch.removeFromParent();batch.dispose()}
    batches.clear()
   }
  }
 }
}
