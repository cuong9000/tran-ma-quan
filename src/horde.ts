import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {Forge,iron,gold,wood,type Point} from './meshForge'
import type {Scar} from './game'
import {fieldHeight} from './campaigns'

// The horizon only needs the hunched silhouette, horn tips and hooked gait.
// Keep the same shoulder, skull and claw landmarks as the articulated model.
export function horizonCrawler(){
 const f=new Forge()
 const chitin=0x64445b,bone=0xffdbad,crest=0xc15b4d
 const mass=(p:Point,s:Point,c:number)=>f.add(new T.SphereGeometry(1,5,2).scale(...s).translate(...p),c)
 const limb=(a:Point,b:Point,r:number,end:number,color:number)=>{
  const v=new T.Vector3(...b).sub(new T.Vector3(...a)),mid=new T.Vector3(...a).addScaledVector(v,.5)
  const g=new T.CylinderGeometry(end,r,v.length(),4,1,true)
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.normalize()))
  f.add(g.translate(...mid.toArray()),color)
 }
 mass([0,.82,-.18],[.83,.72,1.18],chitin)
 mass([0,.82,.71],[.65,.61,.61],0x331932)
 limb([0,1.21,.08],[0,1.73,-.47],.35,0,crest)
 for(const s of [-1,1]){
  limb([s*.21,.91,.58],[s*.74,1.64,.21],.264,0,bone)
  limb([s*.21,.76,1.09],[s*.23,.29,1.28],.126,0,bone)
  limb([s*.47,.95,.11],[s*.93,.79,.31],.29,.215,crest)
  limb([s*.93,.79,.31],[s*.69,.04,1.16],.231,.103,chitin)
  limb([s*.39,.7,-.56],[s*.74,.04,-.65],.269,.13,chitin)
 }
 const mesh=f.finish('horizon-crawler').children[0] as T.Mesh
 mesh.material=new T.MeshLambertMaterial({vertexColors:true})
 return mesh
}

// Bake the fallen pose once. Pitched-back shoulders, splayed hind legs
// and a turned wrist leave the mask and claws readable without live eyes.
function fallenPose(body:T.Mesh,arm:T.Mesh,leg:T.Mesh){
 const pieces=[body.geometry.clone().rotateZ(.34).scale(1,.53,1).translate(0,-.05,0)]
 for(const s of [-1,1]){
  const front=arm.geometry.clone().rotateX(-.51).rotateY(.48).translate(.39,.51,.07)
  const hind=leg.geometry.clone().rotateX(.34).rotateZ(.47).translate(.25,.45,-.41)
  if(s<0)for(const g of [front,hind]){
   g.scale(-1,1,1)
   const i=g.index!
   for(let n=0;n<i.count;n+=3){
    const a=i.getX(n)
    i.setX(n,i.getX(n+1))
    i.setX(n+1,a)
   }
  }
  pieces.push(front,hind)
 }
 const g=mergeGeometries(pieces)
 pieces.forEach(piece=>piece.dispose())
 return g
}

function brokenBlade(){
 const f=new Forge()
 f.box([0,.12,.32],[.18,.065,1.42],0x9991a0)
 f.box([0,.164,.42],[.045,.039,1.19],iron)
 f.box([0,.13,-.37],[.63,.16,.104],gold)
 f.rod([0,.11,-.39],[0,.11,-.9],.094,wood,.072,5)
 f.rod([0,.11,-.9],[0,.11,-1.04],.099,gold,.058,5)
 return (f.finish('broken-blade').children[0] as T.Mesh).geometry
}

// A dark recessed bowl with an uneven raised rim, scattered spall and
// small hot seams. Keep the lowest ring above the opaque terrain.
function blastSite(){
 const vertices:number[]=[],colors:number[]=[],indices:number[]=[]
 const n=24,col=new T.Color()
 const rings=[
  [.01,.036,0x110d16],[.52,.044,0x291826],[.74,.095,0x452931],
  [.83,.213,0x61404a],[1,.024,0x271a23]
 ]
 for(let i=0;i<n;i++){
  const a=i*Math.PI*2/n,rough=.93+.08*Math.sin(5*a)+.07*Math.cos(9*a)
  rings.forEach(([r,h,c],k)=>{
   const hot=k===2&&i%5===1
   col.setHex(hot?0xe05528:c)
   vertices.push(Math.cos(a)*rough*r,h*(.92+.25*Math.sin(a*7)),Math.sin(a)*rough*r)
   colors.push(col.r,col.g,col.b)
   if(!k)return
   const p=i*rings.length+k,q=(i+1)%n*rings.length+k
   indices.push(p-1,q-1,p,p,q-1,q)
  })
 }
 const bowl=new T.BufferGeometry()
 bowl.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 bowl.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 bowl.setIndex(indices)
 bowl.computeVertexNormals()
 return bowl
}

export function battlefieldScars(scene:T.Scene,body:T.Mesh,arm:T.Mesh,leg:T.Mesh){
 const material=new T.MeshLambertMaterial({vertexColors:true})
 const batch=(geometry:T.BufferGeometry,limit:number)=>{
  const mesh=new T.InstancedMesh(geometry,material,limit)
  mesh.frustumCulled=false
  mesh.count=0
  scene.add(mesh)
  return mesh
 }
 const corpses=batch(fallenPose(body,arm,leg),48),blades=batch(brokenBlade(),48)
 const craters=batch(blastSite(),16)
 const chip=new T.OctahedronGeometry(1)
 // As with the other batches, keep an indexed mesh for profiling.
 chip.setIndex(Array.from({length:chip.attributes.position.count},(_,i)=>i))
 chip.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(chip.attributes.position.count*3).fill(1),3))
 const stones=batch(chip,16*13)
 const batches=[corpses,blades,craters,stones]
 const pose=new T.Object3D(),tint=new T.Color()
 function place(batch:T.InstancedMesh,color:number){
  pose.updateMatrix()
  batch.setMatrixAt(batch.count,pose.matrix)
  batch.setColorAt(batch.count++,tint.setHex(color))
 }
 let last:Scar|undefined,size=0,waiting=false
 function update(scars:readonly Scar[],falling:ReadonlySet<number>){
  if(!waiting&&last===scars.at(-1)&&size===scars.length)return
  last=scars.at(-1);size=scars.length;waiting=false
  for(const b of batches)b.count=0
  for(const mark of scars){
   const {x,y,z,angle,uid}=mark
   const tilt=Math.atan((fieldHeight(1-z)-fieldHeight(-1-z))*.5)
   const offset=Math.sin(uid*7.943)
   if(mark.kind==='body'){
    if(corpses.count>=48)continue
    if(falling.has(uid)){waiting=true;continue}
    pose.position.set(x,y+.042,z)
    pose.rotation.set(tilt,angle+offset*1.29,offset*.16)
    pose.scale.set(1,.86+offset*.13,1)
    place(corpses,uid%2?0x9e8a89:0x988184)
    if(uid%3===0){
     pose.position.set(x+1.19*offset,y+.03,z+.92)
     pose.rotation.set(tilt,angle+uid*2.395,.04)
     pose.scale.setScalar(.89)
     place(blades,0xbaab9a)
    }
   }else if(craters.count<16){
    const radius=2.14+offset*.45
    pose.position.set(x,y+.011,z)
    pose.rotation.set(tilt,angle,0)
    pose.scale.set(radius,1,radius*.94)
    place(craters,0xffffff)
    for(let j=0;j<13;j++){
     const a=j*2.4+uid,r=radius*(.76+.57*Math.abs(Math.cos(7*a)))
     const s=.084+.26*Math.cos(a*3)**4
     pose.position.set(x+r*Math.sin(a),fieldHeight(-z-r*Math.cos(a))+.036,z+r*Math.cos(a))
     pose.rotation.set(.36,a,.41)
     pose.scale.set(s,s*.86,s*1.48)
     place(stones,j%3?0x392b3d:0x8f4a40)
    }
   }
  }
  for(const b of batches)if(b.count){
   b.instanceMatrix.needsUpdate=true
   b.instanceColor!.needsUpdate=true
  }
 }
 update.dispose=()=>{
  for(const b of batches){b.removeFromParent();b.dispose();b.geometry.dispose()}
  material.dispose()
 }
 return update
}
