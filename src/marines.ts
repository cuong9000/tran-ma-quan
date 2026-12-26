import * as T from 'three'
import {Forge,brass,black,cloth,gold,wood,cache,type Point} from './meshForge'
import type {Enemy} from './game'
import {cargoSize} from './landing'
import {gangway,bowAim,bowRest,bowLift,bowTension,aimingFromShore} from './shore'
import {deckRider} from './rider'

// Dark lamellar armour and the same red horsehair crest on deck and on shore.
const mail=0x28303c,trim=0x876049,red=0x8e1b19,jade=0x138987,ivory=0xffe6ac
function archerKit(f:Forge,aim:boolean,pull:boolean){
 // The jade collar and three pale flights read above the ranks on deck.
 f.rod([0,1.28,0],[0,1.39,0],.289,jade,.21,8)
 f.rod([.14,.7,-.265],[-.373,1.54,-.304],.084,wood,.138,7)
 f.rod([-.34,1.482,-.3],[-.384,1.56,-.306],.142,gold,.142,7)
 for(const i of [-1,0,1]){
  const x=-.61+i*.075,y=1.94+.083*i
  f.rod([-.363,1.52,-.3],[x,y,-.34],.017,wood,.014,4)
  f.rod([x+.073,y-.115,-.33],[x,y,-.34],.042,ivory,.024,4)
 }
 const hand:Point=aim?[...bowAim]:[...bowRest]
 const angle=aim?.685:.08
 const c=Math.cos(angle),s=Math.sin(angle)
 const at=(up:number,back:number,side=0):Point=>[
  hand[0]+side,hand[1]+up*c-back*s,hand[2]-up*s-back*c
 ]
 const depth=pull?.265:.18
 const nock=at(0,pull?.59:depth,pull?-.088:0)
 const stringHand:Point=pull?nock:aim?[-.22,1.38,.13]:[-.335,1.072,.264]
 for(const k of [-1,1]){
  const elbow:Point=aim?(k>0?[.338,1.446,.276]:[-.464,1.31,.114]):[k*.409,.916,.127]
  const palm=k>0?hand:stringHand
  f.rod([k*.29,1.234,0],elbow,.12,mail,.092,7)
  f.rod(elbow,palm,.104,jade,.074,7)
  f.rod(palm,[palm[0],palm[1]+.098,palm[2]],.082,black,.066,6)
  // Carved recurved limbs with distinct ivory tips and a taut string.
  const a=at(k*.14,0),b=at(k*.39,-.039,.106)
  const d=at(k*.682,depth+.046,.186),tip=at(k*.84,depth)
  f.rod(hand,a,.043,wood,.039,6)
  f.rod(a,b,.057,gold,.052,6)
  f.rod(b,d,.053,jade,.033,6)
  f.rod(d,tip,.039,ivory,.021,6)
  f.rod(tip,nock,.012,ivory,.009,4)
 }
}
function armour(f:Forge,archer:boolean,aim=false,pull=false){
 f.rod([0,.51,0],[0,.99,0],.329,archer?0x263644:red,.214,8)
 f.rod([0,.87,0],[0,1.29,0],.218,mail,.315,9)
 for(let j=0;j<4;j++){
  const y=.77+j*.128,r=j?.24+j*.019:.266
  f.rod([0,y,0],[0,y+.092,0],r,j===1?trim:0x343642,r-.018,9)
 }
 f.rod([0,1.26,0],[0,1.37,0],.264,cloth,.189)
 f.box([0,1.484,.035],[.286,.31,.271],black)
 f.box([0,1.515,.179],[.206,.031,.04],0xe78137)
 f.rod([0,1.38,0],[0,1.613,0],.231,mail,.215,9)
 f.rod([0,1.56,0],[0,1.79,0],archer?.39:.244,mail,.071,10)
 f.rod([0,1.553,0],[0,1.581,0],archer?.4:.25,archer?gold:brass,archer?.38:.25,10)
 f.rod([0,1.72,0],[0,1.921,-.058],.048,cloth,.092,6)
 f.rod([0,1.921,-.058],[.038,1.784,-.404],.092,red,.012,6)
 for(const s of [-1,1]){
  if(!archer){
   f.rod([s*.29,1.238,0],[s*.416,.924,.087],.139,mail,.087)
   f.rod([s*.416,.924,.087],[s*.407,1.075,.261],.09,black,.069)
  }
  f.rod([s*.33,1.15,0],[s*.338,1.332,.02],.178,mail,.1,7)
  f.rod([s*.33,1.156,0],[s*.33,1.18,0],.189,trim,.18,7)
  f.rod([s*.139,1.169,-.197],[s*.363,.459,-.644],.143,red,.038,4)
 }
 if(archer){
  archerKit(f,aim,pull)
 }else{
  f.rod([.36,.11,.2],[.49,2.08,.309],.027,wood,.024,5)
  f.rod([.49,2.04,.31],[.51,2.36,.325],.079,0xe7d1a3,.001,4)
  f.rod([.49,2.028,.31],[.678,1.83,.25],.051,cloth,.007,5)
  f.rod([-.394,1,.228],[-.394,1,.334],.38,brass,.367,10)
  f.rod([-.394,1,.339],[-.394,1,.407],.328,0x26232a,.287,10)
  f.box([-.394,1,.401],[.307,.307,.05],red,0,.7854)
  f.box([-.394,1,.431],[.157,.157,.045],gold,0,.7854)
 }
}
function boot(f:Forge,x:number,y:number){
 f.rod([x,y,0],[x,y-.57,.029],.136,black,.081,6)
 f.rod([x,y-.32,.02],[x,y-.41,.024],.111,mail,.109,7)
 f.box([x,y-.603,.082],[.166,.143,.255],black)
}
// Pre-bake the same topology at full draw and release. Instanced archers
// share these vertices while each keeps its own attack and freeze timers.
let stowed:T.BufferGeometry
function rigBow(body:T.Mesh){
 const geo=body.geometry
 stowed=geo.clone()
 for(const pull of [true,false]){
  const f=new Forge()
  armour(f,true,true,pull)
  const sample=(f.finish().children[0] as T.Mesh).geometry
  for(const attr of ['position','normal'] as const)
   (geo.morphAttributes[attr]??=[]).push(sample.attributes[attr])
  sample.dispose()
 }
 body.updateMorphTargets()
}
export function drawBow(m:T.Group,e:Enemy,reduced:boolean){
 const weights=(m.getObjectByName('body') as T.Mesh).morphTargetInfluences!
 const lift=aimingFromShore(e)?(reduced?1:bowLift(e.attack)):0
 const tension=reduced?1:bowTension(e.attack)
 weights[0]=lift*tension
 weights[1]=lift*(1-tension)
}
export function marine(archer:boolean){
 const key=archer?'shore-archer':'shore-guard'
 let m=cache.get(key)
 if(!m){
  const f=new Forge()
  armour(f,archer)
  m=f.finish(key)
  if(archer)rigBow(m.children[0] as T.Mesh)
  let bootModel=cache.get('shore-boot')
  if(!bootModel){
   const leg=new Forge()
   boot(leg,0,0)
   bootModel=leg.finish('shore-boot')
  }
  for(const s of [-1,1]){
   const part=bootModel.clone()
   part.name=s<0?'legL':'legR'
   part.position.set(s*.133,.681,0)
   m.add(part)
  }
 }
 return m.clone()
}

export function boardingParty(){
 const crew=marine(false)
 const group=new T.Group()
 function batch(mesh:T.Mesh,name:string,count:number){
  const instances=new T.InstancedMesh(mesh.geometry,mesh.material,count)
  instances.name=name
  instances.boundingSphere=new T.Sphere(new T.Vector3(0,3,1.5),5)
  instances.count=0
  instances.instanceMatrix.setUsage(T.DynamicDrawUsage)
  group.add(instances)
 }
 batch(crew.getObjectByName('body') as T.Mesh,'deck',cargoSize)
 const archer=marine(true).getObjectByName('body') as T.Mesh
 batch(new T.Mesh(stowed,archer.material),'deck-bows',cargoSize/2)
 batch(crew.getObjectByName('legL')!.children[0] as T.Mesh,'deck-legs',cargoSize*2)
 return group
}
const queue=new T.Object3D()
const leg=new T.Object3D()
const lowered=Math.atan2(gangway.deck+gangway.wade,gangway.run)
const seats=['deck-horse-left','deck-horse-right']
function mount(m:T.Group,seat:number,occupied:boolean,step:number){
 let horse=m.getObjectByName(seats[seat]) as T.Mesh|undefined
 if(!occupied){
  if(horse){
   horse.visible=false
   horse.layers.disableAll() // Raycaster also traverses invisible children.
  }
  return
 }
 if(!horse){
  horse=deckRider()
  horse.name=seats[seat]
  const hull=m.getObjectByName('hull') as T.Mesh
  horse.material=hull.material
  m.add(horse)
 }
 horse.visible=true
 horse.layers.set(0)
 horse.position.copy(queue.position)
 horse.rotation.copy(queue.rotation)
 horse.scale.copy(queue.scale)
 // Point both riders' lances outboard.
 if(seat===1)horse.scale.x*=-1
 const weights=horse.morphTargetInfluences!
 const phase=step*(weights.length+1)
 for(let i=0;i<weights.length;i++)weights[i]=Math.max(0,1-Math.abs(phase-i-1))
}

export function lowerRamp(m:T.Group,load:NonNullable<Enemy['landing']>,reduced=false){
 const r=load.ramp
 const hinge=m.getObjectByName('gangway')!
 // The two planked spans fold together before the ship reverses.
 hinge.rotation.x=T.MathUtils.lerp(-1.28,lowered,r)
 hinge.children[1].rotation.x=Math.PI*(1-T.MathUtils.smoothstep(r,.08,.95))
 const deck=m.getObjectByName('deck') as T.InstancedMesh
 const bows=m.getObjectByName('deck-bows') as T.InstancedMesh
 const feet=m.getObjectByName('deck-legs') as T.InstancedMesh
 deck.count=bows.count=feet.count=0
 const first=cargoSize-load.remaining
 for(let seat=0;seat<2;seat++)if(load.passengers[first+seat]!=='cavalry')mount(m,seat,false,0)
 if(!load.remaining)return
 // Interpolate between the actual two queue layouts. The first guard
 // behind a horse leaves room for its tail until it has cleared the bow.
 const step=T.MathUtils.smoothstep(load.step,0,1)
 const stride=reduced?0:.5*Math.sin(2*Math.PI*step)
 for(let i=0;i<load.remaining;i++){
  const row=i>>1
  const file=i%2,side=file===0?-1:1
  const id=load.passengers[first+i]
  const mounted=load.passengers[first+file]==='cavalry'
  const behind=load.passengers[first+file-2]==='cavalry'
  const gap=mounted?2.32:1.22
  const from=mounted?(row?4.42+(row-1)*1.22:2.1):(behind?2.32:1.22)+1.22*row
  const to=row?gap+(row-1)*1.22:0
  const z=gangway.bow-T.MathUtils.lerp(from,to,step)
  const flare=T.MathUtils.smoothstep(gangway.bow-z,0,3)
  const y=1.83+(gangway.deck-1.83)*T.MathUtils.smoothstep(z,2.84,gangway.bow)
  const spread=flare*(.76-.31*T.MathUtils.smoothstep(-z,0,1.3))
  queue.position.set(side*(gangway.file+spread)/m.scale.x,y+.09*Math.abs(stride),z)
  queue.rotation.y=-side*.17*flare
  queue.scale.set(1/m.scale.x,1,1)
  if(id==='cavalry'){
   mount(m,file,true,reduced?0:step)
   continue
  }
  queue.updateMatrix()
  const body=id==='archer'?bows:deck
  body.setMatrixAt(body.count++,queue.matrix)
  for(let j=0;j<2;j++){
   const sign=2*j-1
   leg.position.set(sign*.133,.681,0)
   leg.rotation.x=sign*side*stride
   leg.updateMatrix()
   feet.setMatrixAt(feet.count++,leg.matrix.premultiply(queue.matrix))
  }
 }
 feet.instanceMatrix.needsUpdate=true
 deck.instanceMatrix.needsUpdate=true
 if(bows.count)bows.instanceMatrix.needsUpdate=true
}

// Raycasts and death animations retain the articulated model. Draw the living
// ranks as a batch per shared mesh rather than a call per soldier and limb.
const uniforms=[0xe1d9d2,0xc2cfda,0xffe0bc,0xffffff]
export function marineRanks(scene:T.Scene){
 const parts=new Map<T.BufferGeometry,T.InstancedMesh>()
 const right=new Map<T.BufferGeometry,T.InstancedMesh>()
 const mirror=new T.Matrix4().makeScale(-1,1,1),matrix=new T.Matrix4()
 const tint=new T.Color()
 return {
  clear(){
   for(const batch of parts.values())batch.count=0
   for(const batch of right.values())batch.count=0
  },
  add(m:T.Group,e:Enemy){
   // Keep instance transforms right-handed. Mirror the whole right file
   // so face winding and the original raycast model still agree.
   const flipped=m.scale.x<0,batches=flipped?right:parts
   tint.setHex(e.frozen?0x94f1ff:e.id==='cavalry'?0xffffff:uniforms[e.uid%4])
   m.traverse(node=>{
    if(!(node instanceof T.Mesh))return
    let batch=batches.get(node.geometry)
    if(!batch){
     // Both feet of up to 48 infantry share a single draw, as do the
     // left and right limbs of each mount.
     batch=new T.InstancedMesh(node.geometry,node.material,96)
     if(flipped)batch.scale.x=-1
     batch.frustumCulled=false
     batch.castShadow=batch.receiveShadow=true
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
    batch.setColorAt(batch.count++,tint)
    if(batch.count===1)batch.instanceMatrix.needsUpdate=batch.instanceColor!.needsUpdate=true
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
