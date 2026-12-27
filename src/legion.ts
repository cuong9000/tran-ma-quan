import * as T from 'three'
import {creature,fieldHeight,maxTroops} from './campaigns'
import type {Enemy,Scar} from './game'
import type {PiercingLine} from './pierce'
import {crawlerParts} from './models'
import {scales} from './spiritSurface'
import {battlefieldScars,horizonCrawler} from './horde'

// Bake a left limb rather than using a negative instance scale. Reverse
// the winding so front faces and normals agree on both sides.
function mirrored(original:T.Mesh){
 const geo=original.geometry.clone().scale(-1,1,1)
 const index=geo.index!
 for(let i=0;i<index.count;i+=3){
  const a=index.getX(i)
  index.setX(i,index.getX(i+1))
  index.setX(i+1,a)
 }
 return new T.Mesh(geo,original.material)
}

function extent(e:Enemy){
 return e.id==='archer'?1.23:e.id==='infantry'?1.18:1
}

// World-space torso, skull and claws. Exclude the air above a crawling
// target, even when another creature stands directly behind it.
const box=new T.Box3(),point=new T.Vector3()
export function crawlerTrace(live:Enemy[],ray:T.Ray,limit:number,line?:PiercingLine){
 let target:Enemy|undefined
 for(const e of live){
  if(!e.hp||e.hidden||Math.abs(ray.origin.z-e.z)>(line?.limit??limit)+1.6)continue
  const s=extent(e)
  const raised=e.climb ? .34 : e.leap ? .14 : 0
  box.min.set(e.x-.89*s,e.y,e.z-1.06*s)
  box.max.set(e.x+.89*s,e.y+(1.43+raised)*s,e.z+1.23*s)
  if(!ray.intersectBox(box,point))continue
  const distance=point.distanceTo(ray.origin)
  if(line){line.add(e,point,distance);continue}
  if(distance<=limit){target=e;limit=distance}
 }
 if(target)return {enemy:target,weak:false,point:ray.at(limit,new T.Vector3())}
}

export function legion(scene:T.Scene){
 const [body,face,arm,leg]=crawlerParts()
 const [rearBody,,rearArm]=crawlerParts(true)
 const make=(model:T.Mesh,material:T.Material=scales)=>{
  const batch=new T.InstancedMesh(model.geometry,material,maxTroops)
  batch.frustumCulled=false
  batch.instanceMatrix.setUsage(T.DynamicDrawUsage)
  batch.count=0
  scene.add(batch)
  return batch
 }
 const silhouette=horizonCrawler()
 const horizon=make(silhouette,silhouette.material as T.Material)
 const torsos=make(body),eyes=make(face,new T.MeshBasicMaterial({toneMapped:false})),rear=make(rearBody)
 const sides=[{sign:-1,front:make(mirrored(arm)),far:make(mirrored(rearArm)),hind:make(mirrored(leg))},
              {sign:1,front:make(arm),far:make(rearArm),hind:make(leg)}]
 const batches=[torsos,eyes,rear,horizon,...sides.flatMap(s=>[s.front,s.far,s.hind])]
 const scarsLayer=battlefieldScars(scene,rearBody,rearArm,leg)
 const frustum=new T.Frustum(),projection=new T.Matrix4(),bounds=new T.Sphere(new T.Vector3(),2.55)
 let detailDistance=45,midDistance=76
 const obj=new T.Object3D(),joint=new T.Object3D(),tint=new T.Color()
 const pending=new Map<number,Enemy>()
 const fallen:{e:Enemy,start:number}[]=[]
 const falling=new Set<number>()
 const live:Enemy[]=[]
 const hide=[0xe4bbca,0xffd6b6,0xcbbfff,0xd19592,0xffffff]
 const fire=[0xff421b,0xff7b36,0xff3627]
 function put(mesh:T.InstancedMesh,o:T.Object3D,color?:number){
  o.updateMatrix()
  if(color!==undefined)mesh.setColorAt(mesh.count,tint.setHex(color))
  mesh.setMatrixAt(mesh.count++,o.matrix)
 }
 function draw(e:Enemy,reduced:boolean,fall=0){
  if(eyes.count>=maxTroops)return
  bounds.center.set(e.x,e.y+.75,e.z)
  if(!frustum.intersectsSphere(bounds))return
  // Keep eyes and ray proxies independent of cosmetic LOD. Above the
  // horizon threshold the entire silhouette needs just one matrix.
  const distant=-e.z>detailDistance
  const phase=e.age*9.7+e.uid*2.41
  const breath=reduced?0:Math.sin(e.age*2.8+e.uid*1.54)
  const vault=e.leap?Math.sin(Math.PI*e.leap):0
  const climb=e.climb?Math.min(1,e.climb*4):0
  const dodge=e.evade??0
  const running=!reduced&&e.age>0&&(climb>0||e.z<-(e.stop??(e.id==='archer'?32:12)))
  const stride=running?Math.sin(phase):0
  const swipe=e.critical&&!reduced?Math.sin(Math.PI*T.MathUtils.smoothstep(e.attack,0,.64)):0
  const turn=Math.atan2(-e.x,-e.z)
  const s=extent(e),bob=running?.061*Math.cos(phase*2):.027*breath
  const venom=e.id==='archer'
  const raider=e.tactic==='raider',climber=e.tactic==='climber'
  const skin=e.frozen?0x65dbff:raider?0xd497ff:climber?0xff9751:venom?0x7cf4c8:hide[e.uid%hide.length]
  const build=.064*Math.sin(4.13*e.uid)
  obj.scale.set(s*(1-build),s*(1+build),s)
  const drop=fall?Math.max(0,e.y-fieldHeight(-e.z))*fall*fall:0
  obj.position.set(e.x,e.y+bob-fall*.91-drop+swipe*.13,e.z+swipe*.31)
  const pitch=-swipe*.24-fall*.83-.04*breath-.59*climb-.36*vault*Math.cos(Math.PI*(e.leap??0))
  obj.rotation.set(pitch,turn+.085*stride+.049*breath-.2*dodge,.069*stride+fall*1.73-.31*dodge,'YXZ')
  const farRank=-e.z>midDistance&&!fall
  put(farRank?horizon:distant?rear:torsos,obj,skin)
  put(eyes,obj,e.frozen?0xbaffff:venom?0x48ff98:e.critical||climber?0xffed70:raider?0xf49bff:fire[e.uid%fire.length])
  if(farRank)return
  for(const {sign,front,far,hind} of sides){
   // Opposite fore and hind limbs reach forward together. The planted
   // claws sweep back while the other pair lifts over the ash.
   const lift=running?Math.max(0,sign*Math.cos(phase)):0
   const reach=sign*stride
   joint.scale.copy(obj.scale)
   joint.position.set(.43*sign,.99,.13).applyMatrix4(obj.matrix)
   const swing=-.28*reach-.31*lift-.72*swipe-.63*vault-climb*(.85+.29*reach)
   // Plant the leading tips on the ground during the backward stroke.
   if(!fall&&!climb&&!vault)joint.position.y=Math.max(joint.position.y,e.y+s*(.98*(1+build)*Math.cos(swing)+1.21*Math.sin(swing)))
   joint.rotation.set(swing,turn-.15*stride,sign*.13*lift+fall*1.73,'YXZ')
   put(distant?far:front,joint,skin)
   joint.position.set(.29*sign,.7,-.47).applyMatrix4(obj.matrix)
   joint.rotation.set(.55*reach+.91*vault-.38*climb,turn+.11*stride,sign*.12*lift+fall*1.73,'YXZ')
   put(hind,joint,skin)
  }
 }
 return {
  update(enemies:Enemy[],t:number,reduced:boolean,clear:boolean,camera:T.PerspectiveCamera,height:number,scars:readonly Scar[]=[]){
   frustum.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
   const resolution=height*camera.projectionMatrix.elements[5]
   const dense=enemies.length>200
   // Reserve articulated claws for the foreground in mass sieges.
   // The horizon mesh retains paired horns, luminous eyes and the hit box.
   detailDistance=dense?Math.min(24,resolution/68):resolution/34
   midDistance=dense?Math.min(50,resolution/35):Math.max(68,detailDistance*1.6)
   for(const b of batches)b.count=0
   live.length=0
   if(clear||reduced){fallen.length=0;falling.clear()}
   if(!clear&&!reduced)for(const [uid,e] of pending){
    if(e.uid===uid&&!e.hp&&fallen.length<48){
     fallen.push({e:{...e},start:t})
     falling.add(uid)
    }
   }
   pending.clear()
   for(const e of enemies)if(creature(e)==='crawler'){
    live.push(e)
    if(!clear&&!reduced)pending.set(e.uid,e)
    draw(e,reduced)
   }
   for(let i=fallen.length-1;i>=0;i--){
    const {start,e}=fallen[i],u=(t-start)/.48
    if(u>=1){fallen.splice(i,1);falling.delete(e.uid)}
    else draw(e,false,u)
   }
   scarsLayer(scars,falling)
   for(const b of batches)if(b.count){
    b.instanceMatrix.needsUpdate=true
    b.instanceColor!.needsUpdate=true
   }
  },
  trace(ray:T.Ray,limit:number,line?:PiercingLine){return crawlerTrace(live,ray,limit,line)}
 }
}
