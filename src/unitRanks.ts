import * as T from 'three'
import type {Enemy} from './game'
import {rankLod} from './rankLod'
import {deckKit} from './marines'

// Raycasts and death animations retain the articulated model. Draw the living
// ranks as a batch per shared mesh rather than a call per soldier and limb.
const uniforms=[0xe1d9d2,0xc2cfda,0xffe0bc,0xffffff]
const shared=new Set(['dread_guard','dread_rider','thorn_imp','shade','cloud_fox','blood_hawk','storm_hawk',
 'bull_demon','sea_drake','light_warship','naval_shell'])
export function usesRanks(e:Enemy){
 return !!e.beach||shared.has(e.id)||!!e.field&&(e.id==='cavalry'||e.id==='catapult')
}

export function unitRanks(scene:T.Scene){
 const parts=new Map<T.BufferGeometry,T.InstancedMesh>()
 const right=new Map<T.BufferGeometry,T.InstancedMesh>()
 const mirror=new T.Matrix4().makeScale(-1,1,1),matrix=new T.Matrix4()
 const passenger=new T.Matrix4()
 const tint=new T.Color()
 const view=new T.Frustum(),sun=new T.Frustum(),bounds=new T.Sphere()
 const full=rankLod(),compact=rankLod(true,92),mid=rankLod(false,160),eye=new T.Vector3()
 const limb=rankLod(true,48,true)
 let detail=full
 let focal=0
 let culling=false,shadows=false
 return {
  clear(camera?:T.PerspectiveCamera,light?:T.DirectionalLight,height=0,low=false){
   detail=low?compact:full
   focal=camera?height*camera.projectionMatrix.elements[5]:0
   if(focal)eye.setFromMatrixPosition(camera!.matrixWorld)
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
   else if(e.landing)tint.setHex(0xffffff)
   m.traverseVisible(node=>{
    if(!(node instanceof T.Mesh))return
    if(e.hp===0&&(node.name==='weak'||node.name==='energy'))return
    // Deck ranks already have instance matrices in ship-local space.
    // Flatten each visible passenger exactly once, preserving the raycast rig.
    if(node instanceof T.InstancedMesh){
     for(let i=0;i<node.count;i++){
      node.getMatrixAt(i,passenger)
      append(node,passenger.premultiply(node.matrixWorld))
     }
    }else append(node,node.matrixWorld)
   })
   function append(node:T.Mesh,world:T.Matrix4){
    if(culling){
     // Bounds include morph targets. Keep off-camera casters that can
     // still project a shadow into the directional light's map.
     if(!node.geometry.boundingSphere)node.geometry.computeBoundingSphere()
     bounds.copy(node.geometry.boundingSphere!).applyMatrix4(world)
     if(!view.intersectsSphere(bounds)&&!(shadows&&(e.beach||node.castShadow)&&sun.intersectsSphere(bounds)))return
    }
    // A horse is reflected at its root, a hawk at the wing joint. Three
    // selects winding per draw, so each individual instance must be positive.
    const flipped=world.determinant()<0,batches=flipped?right:parts
    const pixels=focal?focal*bounds.radius/Math.max(1,bounds.center.distanceTo(eye)):Infinity
    // On the beach, boots are separate meshes. Keep both feet moving and
    // switch to the full bow before the archer begins to draw the string.
    const marching=e.beach&&e.hp>0&&!e.critical&&(e.id==='infantry'||e.id==='archer')
     &&node.parent===m&&node.name==='body'&&!node.morphTargetInfluences?.some(Boolean)
    // Keep an intermediate silhouette for the larger low-setting ranks.
    const joint=detail===compact&&(node.name==='upper'||node.name==='lower'||node.name==='paw')
    const selected=joint?limb.select(node,pixels):marching&&pixels<29?deckKit(e.id==='archer').geometry:
     focal?detail.select(node,pixels):node.geometry
    const geometry=detail===compact&&selected===node.geometry?mid.select(node,pixels):selected
    let batch=batches.get(geometry)
    if(!batch){
     // Both feet of up to 48 infantry share a single draw, as do the
     // left and right limbs of each mount.
     // Include up to twelve falling figures in the same pass. Paired
     // limbs can appear twice per unit and each wing has separate joints.
     batch=new T.InstancedMesh(geometry,node.material,e.beach||node instanceof T.InstancedMesh?256:96)
     if(flipped)batch.scale.x=-1
     batch.frustumCulled=false
     batch.castShadow=e.beach||node.castShadow
     batch.receiveShadow=e.beach||node.receiveShadow
     batch.visible=false
     // Three allocates the weight texture using the current instance count.
     if(geometry===node.geometry&&node.morphTargetInfluences)batch.setMorphAt(0,node)
     batch.count=0
     batch.instanceMatrix.setUsage(T.DynamicDrawUsage)
     scene.add(batch)
     batches.set(geometry,batch)
    }
    batch.setMatrixAt(batch.count,flipped?matrix.multiplyMatrices(mirror,world):world)
    if(batch.morphTexture){
     batch.setMorphAt(batch.count,node)
     if(!batch.count)batch.morphTexture.needsUpdate=true
    }
    // Keep the original guard's RGBA emissive mask and rider colours.
    if(e.beach||node instanceof T.InstancedMesh)batch.setColorAt(batch.count,tint)
    if(++batch.count===1){
     // The previous frame may have a different set of visible instances.
     batch.boundingSphere=null
     batch.visible=true
     batch.instanceMatrix.needsUpdate=true
     if(batch.instanceColor)batch.instanceColor.needsUpdate=true
    }
   }
  },
  dispose(unused=new Set<T.BufferGeometry>()){
   for(const batches of [parts,right]){
    for(const batch of batches.values()){
     unused.add(batch.geometry)
     batch.removeFromParent();batch.dispose()
    }
    batches.clear()
   }
   full.dispose(unused)
   compact.dispose(unused)
   mid.dispose(unused)
   limb.dispose(unused)
   for(const geo of unused)geo.dispose()
  }
 }
}
