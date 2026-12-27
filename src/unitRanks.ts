import * as T from 'three'
import type {Enemy} from './game'

// Raycasts and death animations retain the articulated model. Draw the living
// ranks as a batch per shared mesh rather than a call per soldier and limb.
const uniforms=[0xe1d9d2,0xc2cfda,0xffe0bc,0xffffff]
const shared=new Set(['dread_guard','dread_rider','thorn_imp','shade','cloud_fox','blood_hawk','storm_hawk'])
export function usesRanks(e:Enemy){
 return !!e.beach||shared.has(e.id)||!!e.field&&(e.id==='cavalry'||e.id==='bull_demon'||e.id==='catapult')
}

export function unitRanks(scene:T.Scene){
 const parts=new Map<T.BufferGeometry,T.InstancedMesh>()
 const right=new Map<T.BufferGeometry,T.InstancedMesh>()
 const mirror=new T.Matrix4().makeScale(-1,1,1),matrix=new T.Matrix4()
 const tint=new T.Color()
 const view=new T.Frustum(),sun=new T.Frustum(),bounds=new T.Sphere()
 let culling=false,shadows=false
 return {
  clear(camera?:T.PerspectiveCamera,light?:T.DirectionalLight){
   culling=!!camera
   shadows=!!light
   if(camera)view.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
   if(light){
    light.updateMatrixWorld()
    light.target.updateMatrixWorld()
    light.shadow.updateMatrices(light)
    sun.copy(light.shadow.getFrustum())
   }
   for(const batch of parts.values()){batch.count=0;batch.visible=false}
   for(const batch of right.values()){batch.count=0;batch.visible=false}
  },
  add(m:T.Group,e:Enemy){
   if(e.beach)tint.setHex(e.frozen?0x94f1ff:e.id==='cavalry'?0xffffff:uniforms[e.uid%4])
   m.traverseVisible(node=>{
    if(!(node instanceof T.Mesh))return
    if(culling){
     // Bounds include morph targets. Keep off-camera casters that can
     // still project a shadow into the directional light's map.
     if(!node.geometry.boundingSphere)node.geometry.computeBoundingSphere()
     bounds.copy(node.geometry.boundingSphere).applyMatrix4(node.matrixWorld)
     if(!view.intersectsSphere(bounds)&&!(shadows&&(e.beach||node.castShadow)&&sun.intersectsSphere(bounds)))return
    }
    // A horse is reflected at its root, a hawk at the wing joint. Three
    // selects winding per draw, so each individual instance must be positive.
    const flipped=node.matrixWorld.determinant()<0,batches=flipped?right:parts
    let batch=batches.get(node.geometry)
    if(!batch){
     // Both feet of up to 48 infantry share a single draw, as do the
     // left and right limbs of each mount.
     // Include up to twelve falling figures in the same pass. Paired
     // limbs can appear twice per unit and each wing has separate joints.
     batch=new T.InstancedMesh(node.geometry,node.material,e.beach?128:96)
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
     // The previous frame may have a different set of visible instances.
     batch.boundingSphere=null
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
