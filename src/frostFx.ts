import * as T from 'three'
import {frostDuration,type Enemy,type FrostArray} from './game'
import {creature,maxTroops} from './campaigns'
import type {DepthUniforms} from './post'
import {iceMaterial,icePrism,frostSeal,snowMaterial} from './frostMaterials'
import {spellFolds} from './p21SpellFx'

const {cos,sin,PI}=Math
const smooth=T.MathUtils.smoothstep
const fract=(v:number)=>v-Math.floor(v)
const maxBreaks=24,flakes=410,pieces=14
function height(e:Enemy){
 if(e.launch)return 1.9
 if(e.def.isBoss)return e.id==='demon_emperor'?13:10
 if(e.id==='bull_demon')return 11
 if(e.id==='catapult')return 7.5
 if(e.id==='siege_ram')return 5.4
 if(e.def.lane==='sea')return e.id==='sea_drake'?5:9.5
 if(e.def.lane==='sky')return e.id==='sword_circle'?6.9:5.2
 if(e.id==='venom_bloom')return 5.6
 if(e.id==='dread_guard'||e.id==='shade')return 4.15
 if(e.id==='cavalry'||e.id==='dread_rider')return 4.55
 return creature(e)==='crawler'?1.99:3.2
}
function floor(e:Enemy,h:number){
 if(e.launch||e.id==='abyss_ward')return e.y-h*.44
 if(e.def.lane==='sky')return e.y-h*(e.id==='sword_circle'?.27:.17)
 return e.def.lane==='sea'?-.14:e.y-.1
}

export function frostFx(root:T.Group,depth:DepthUniforms,atlas:T.Texture){
 const obj=new T.Object3D(),color=new T.Color()
 const view=new T.Vector3(),world=new T.Vector3(),projection=new T.Matrix4()
 const frustum=new T.Frustum(),bounds=new T.Sphere()
 const seal=frostSeal()
 root.add(seal)
 const lotus=spellFolds(root,'lotus',depth)
 function batch(name:string,g:T.BufferGeometry,m:T.ShaderMaterial,capacity:number,order:number){
  const mesh=new T.InstancedMesh(g,m,capacity)
  mesh.name=name
  mesh.frustumCulled=mesh.visible=false
  mesh.renderOrder=order
  mesh.count=0
  mesh.setColorAt(0,color)
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.instanceColor!.setUsage(T.DynamicDrawUsage)
  root.add(mesh)
  return mesh
 }
 const shells=batch('frost-shells',icePrism(),iceMaterial(depth),maxTroops,5)
 const chips=batch('frost-shards',new T.OctahedronGeometry(1),iceMaterial(depth),maxBreaks*pieces,7)
 const snow=batch('frost-flakes',new T.PlaneGeometry(2,2),snowMaterial(depth,atlas),flakes+maxBreaks,8)
 const batches=[shells,chips,snow]
 function put(m:typeof shells,x:number,y:number,z:number){
  obj.updateMatrix()
  m.setMatrixAt(m.count,obj.matrix)
  m.setColorAt(m.count++,color.setRGB(x,y,z))
 }
 const breaks=Array.from({length:maxBreaks},()=>({age:Infinity,x:0,y:0,z:0,uid:0,h:0}))
 let cursor=0,falling=0
 let current:FrostArray|undefined
 const anchor=new T.Vector3(),orientation=new T.Quaternion()
 let radius=0

 function shatter(e:Enemy){
  const b=breaks[cursor++%maxBreaks]
  b.age=0;b.uid=e.uid
  b.h=height(e);b.x=e.x;b.y=floor(e,b.h);b.z=e.z
 }

 function encase(enemies:Enemy[],time:number,life:number){
  for(const e of enemies){
   if(e.hidden||!e.hp||!e.frozen||shells.count>=maxTroops)continue
   const h=height(e),y=floor(e,h),ship=e.def.lane==='sea'
   bounds.center.set(e.x,y+.5*h,e.z)
   bounds.radius=h*1.3
   if(!frustum.intersectsSphere(bounds))continue
   const seed=fract(e.uid*.618034)
   const rise=smooth(time,.12*seed,.21+.19*seed)
   const front=1-smooth(-e.z,38,95)
   const scale=1-.4*(1-life)
   const width=h*(ship?.5:e.def.lane==='sky'?.77:e.launch?.48:creature(e)==='crawler'?.63:.47)
   obj.position.set(e.x,y,e.z)
   obj.rotation.set(0,Math.atan2(-e.x,-e.z)+.33*(seed-.5),0)
   obj.scale.set(width*scale,h*scale*(.06+.94*rise),width*(ship?1.48:1.15)*scale)
   const power=life*(.34+.66*rise)*(e.reserve||e.id==='vanguard'?.22+.52*front:.78)
   put(shells,power,fract(time*.64+seed*.34)*1.6-.2,seed)
  }
 }

 function blizzard(t:number,life:number,cam:T.PerspectiveCamera,low:boolean){
  const rise=smooth(t,0,.29),pulse=1-smooth(t,.33,.72)
  seal.visible=life>0&&t>0
  seal.position.copy(anchor)
  seal.quaternion.copy(orientation)
  seal.rotateX(-.28)
  seal.rotateZ(.18*t+.75*rise)
  seal.scale.setScalar(radius*(.09+.89*rise+.12*pulse))
  seal.material.uniforms.opacity.value=rise*life
  seal.material.uniforms.power.value=pulse
  seal.material.uniforms.phase.value=t*.49
  // Unfold crystal petals around the outer edge. The back rank is a
  // shorter, alternating crown so the centre of the seal stays readable.
  const flower=lotus.mesh,petal=lotus.pose
  flower.position.copy(anchor)
  flower.quaternion.copy(seal.quaternion)
  flower.scale.copy(seal.scale)
  for(let i=0;i<(low?8:16);i++){
   const row=i>>3,a=(i+row*.5)*PI/4
   const open=smooth(t,.08+.08*row,.43+.13*row)*life
   const span=(.49-.16*row)*open
   petal.position.set(-.73*sin(a),.73*cos(a),-.045-.06*row)
   petal.rotation.set((.84-.54*open+.08*cos(2.1*t+i))*(row?-1:1),0,a,'ZXY')
   petal.scale.set(.169*open,span,.118*open)
   lotus.add(.86*open,pulse,i*.78)
  }
  const span=Math.tan(cam.fov*PI/360)
  const n=low?175:flakes
  // A wind gust bends the falling snow across the battle. Keep streaks
  // at different depths so the opaque army masks flakes behind it.
  for(let i=0;i<n;i++){
   const seed=fract(i*.6180339),depth=5+71*seed
   const speed=(.145+.19*fract(i*.3817))*(1.8-.78*seed)
   const a=t*speed+i*1.13
   const u=fract(i*.7548777+t*.13+.13*rise+.058*sin(a*3.3))
   const v=fract(i*.317674+t*speed+.2*rise+.054*cos(a*2.7))
   const z=depth*(1+.071*cos(i+t*1.9))
   view.set((u-.5)*2.16*span*cam.aspect*z,(.5-v)*2.16*span*z,-z)
   world.copy(view).applyQuaternion(cam.quaternion).add(cam.position)
   const flake=i%7===0
   const size=z*span*(flake?.014+.015*(1-seed):.004+.005*(1-seed))
   obj.position.copy(world)
   obj.rotation.set(0,0,flake?a*5:.43+.2*cos(a))
   obj.scale.set(size,size*(flake?1:1.4+.95*pulse),1)
   put(snow,life*rise*(.44+.5*fract(i*.4142)),-1,flake?1:0)
  }
  falling=snow.count
 }

 function burst(dt:number,low:boolean){
  // Fade coincident flashes during cannon and meteor kills so the
  // additive snow bursts do not wash out the next target.
  let active=0
  for(const b of breaks)if(b.age<.5)active++
  const brightness=1/Math.sqrt(Math.max(1,active*.5))
  for(const b of breaks){
   if(b.age>=.86)continue
   const t=b.age+=dt
   if(t>=.86)continue
   const life=1-smooth(t,.32,.86)
   const s=Math.min(2.9,.38+b.h*.39)
   const y=b.y+b.h*.55
   const scale=(2.44+1.07*t)*s
   obj.position.set(b.x,y,b.z+.44*s)
   obj.rotation.set(0,0,b.uid*.69)
   obj.scale.set(scale,scale,1)
   put(snow,life*brightness,Math.min(15,Math.floor(t*19)),0)
   for(let i=0;i<(low?8:pieces);i++){
    const k=b.uid+i*.63,a=k*2.4,j=fract(k*.81)
    const dist=s*(.32+(2.2+4.3*j)*t)
    const h=y+s*((i%3-1)*.63+(2.1+4.5*fract(k*.47))*t-9*t*t)
    if(h<b.y-.1)continue
    const w=s*life*(.11+.23*j)
    obj.position.set(b.x+dist*cos(a),h,b.z+dist*sin(a))
    obj.rotation.set(4*t+k,a+6*t,(i%2?1:-1)*(t*7.7+j))
    obj.scale.set(w,w*(1.96+1.3*j),w*.71)
    put(chips,1,1.2*t,j)
   }
  }
 }

 function update(dt:number,frost:FrostArray|undefined,army:Enemy[],cam:T.PerspectiveCamera,low:boolean,clear:boolean){
  lotus.reset(frost?.age??0)
  for(const m of batches){m.visible=false;m.count=0}
  seal.visible=false;falling=0
  if(clear){
   current=undefined
   if(cursor)for(const b of breaks)b.age=Infinity
   cursor=0
   return
  }
  if(frost){
   if(current!==frost){
    // World-space lock: rotating the view leaves the seal over the army.
    const span=68*Math.tan(cam.fov*PI/360)
    anchor.set(-.39*span*cam.aspect,.47*span,-68).applyQuaternion(cam.quaternion).add(cam.position)
    radius=span*Math.min(.375,cam.aspect*.47)
    orientation.copy(cam.quaternion)
   }
   frustum.setFromProjectionMatrix(projection.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
   const life=1-smooth(frost.age,frostDuration-.42,frostDuration)
   encase(army,frost.age,life)
   blizzard(frost.age,life,cam,low)
  }
  current=frost
  if(cursor)burst(dt,low)
  for(const m of batches){
   m.visible=m.count>0
   if(m.visible)m.instanceMatrix.needsUpdate=m.instanceColor!.needsUpdate=true
  }
 }
 function dispose(){
  lotus.dispose()
  for(const m of batches){
   m.removeFromParent()
   m.material.dispose();m.geometry.dispose();m.dispose()
  }
  seal.removeFromParent();seal.geometry.dispose();seal.material.dispose()
  atlas.dispose()
 }
 return {shatter,update,dispose,get flakes(){return falling},get shells(){return shells.count},get fragments(){return chips.count}}
}
