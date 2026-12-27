import * as T from 'three'
import {rainTimes,rainEnd} from './swordRain'
import type {Enemy} from './game'
import {spellFolds} from './p21SpellFx'

// The point is at the origin. +Y runs up the double edge to the pommel.
// Faceted jade, a white cutting edge and swept brass guards keep the larger
// foreground swords legible without bloom on a low quality device.
function blade(){
 const xyz:number[]=[],rgb:number[]=[]
 const c=new T.Color()
 function tri(a:number[],b:number[],d:number[],hex:number,k=1){
  xyz.push(...a,...b,...d)
  c.setHex(hex).multiplyScalar(k)
  for(let i=0;i<3;i++)rgb.push(c.r,c.g,c.b)
 }
 for(const side of [-1,1])for(const face of [-1,1]){
  const x=.047*side,z=.027*face
  const tip=[0,0,0],edge=[x,.19,0],base=[x*.8,.78,0],ridge=[0,.76,z],point=[0,.22,z]
  tri(tip,edge,point,0xcfffff,2.2)
  tri(point,edge,base,side>0?0x27cedc:0xcfffff,1.7)
  tri(point,base,ridge,side>0?0x1089aa:0x55efff,1.12)
  tri([0,.09,z*.57],[x*.19,.66,z],[0,.75,z*1.05],0xfffbd0,2.4)
  tri([0,.71,z],[x*3,.654,0],[x*2.32,.76,0],0xffd14b,1.8)
  tri([0,.71,z],[x*2.32,.76,0],[0,.82,z],0xb15c13)
  tri([0,.68,z*1.35],[x,.765,z*1.24],[0,.815,z*1.35],0xfff3bb,2.45)
  tri([0,.79,z],[x*.54,.97,0],[0,1.02,0],0xffc13b)
  tri([0,.79,z],[x*.54,.79,0],[x*.54,.97,0],0x64260c)
  tri([0,.96,z],[x*.82,1,0],[0,1.055,0],0x83fffa,2.4)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 return g
}

const maximum=240
const clamp=(n:number)=>Math.max(0,Math.min(1,n))
const smooth=(n:number)=>{const u=clamp(n);return u*u*(3-2*u)}
const fract=(n:number)=>n-Math.floor(n)
function anchor(out:T.Vector3,e:Enemy){
 const h=e.launch||e.id==='abyss_ward'?0:e.def.isBoss?5.5:e.id==='bull_demon'?5.1:
  e.id==='catapult'||e.def.lane==='sea'?2.7:e.id==='vanguard'?.86:1.5
 out.set(e.x,e.y+h,e.z)
}

export function swordRainFx(root:T.Object3D){
 const transform=new T.Object3D(),tint=new T.Color(),up=new T.Vector3(0,1,0)
 const right=new T.Vector3(),vertical=new T.Vector3(),forward=new T.Vector3()
 const dir=new T.Vector3(),axis=new T.Vector3(),p=new T.Vector3(),q=new T.Vector3(),r=new T.Vector3()
 function pool(g:T.BufferGeometry,n:number,glow:boolean){
  const m=new T.MeshBasicMaterial({
   toneMapped:false,vertexColors:!glow,transparent:true,depthWrite:false,
   blending:glow?T.AdditiveBlending:T.NormalBlending,side:glow?T.FrontSide:T.DoubleSide
  })
  m.forceSinglePass=true
  const mesh=new T.InstancedMesh(g,m,n)
  mesh.count=0
  mesh.frustumCulled=mesh.visible=false
  mesh.setColorAt(0,tint)
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.instanceColor!.setUsage(T.DynamicDrawUsage)
  mesh.renderOrder=glow?7:8
  root.add(mesh)
  return mesh
 }
 const blades=pool(blade(),maximum,false),light=pool(new T.OctahedronGeometry(1),maximum*6,true)
 const batches=[blades,light]
 const silk=spellFolds(root,'tassel')
 function draw(mesh:typeof blades,color:number,k:number){
  if(mesh.count>=mesh.instanceMatrix.count)return
  transform.updateMatrix()
  mesh.setMatrixAt(mesh.count,transform.matrix)
  mesh.setColorAt(mesh.count++,tint.setHex(color).multiplyScalar(k))
 }
 function ray(a:T.Vector3,b:T.Vector3,width:number,color:number,k:number){
  axis.subVectors(b,a)
  const len=axis.length()
  if(len<.0001||width<.0001||k<=0)return
  transform.position.lerpVectors(a,b,.5)
  transform.quaternion.setFromUnitVectors(up,axis.multiplyScalar(1/len))
  transform.scale.set(width,len*.55,width)
  draw(light,color,k)
 }
 const flock=Array.from({length:maximum},(_,j)=>({
  start:new T.Vector3(),to:new T.Vector3(),bend:new T.Vector3(),tilt:new T.Vector3(),
  enemy:undefined as Enemy|undefined,uid:0,lead:false,major:false,width:0,delay:0,launch:0,land:0,size:0,
  angle:j*2.399963,seed:fract((j+1)*.618034)
 }))
 let count=0
 function cast(targets:Enemy[],camera:T.PerspectiveCamera,low:boolean){
  if(!targets.length){count=0;return}
  const portrait=camera.aspect<.85
  count=low||portrait?120:maximum
  const half=Math.tan(camera.fov*Math.PI/360)
  const columns=count/15
  right.set(1,0,0).applyQuaternion(camera.quaternion)
  vertical.set(0,1,0).applyQuaternion(camera.quaternion)
  camera.getWorldDirection(forward)
  for(let j=0;j<count;j++){
   const waves=rainTimes.length
   const s=flock[j],wave=j%waves,n=Math.floor(j/waves),row=Math.floor(n/columns)
   const locks=Math.ceil((targets.length-wave)/waves)
   const index=locks?wave+waves*(n%locks):j%targets.length
   const e=targets[index]
   s.enemy=e;s.uid=e.uid
   s.lead=n<locks
   s.major=row===0
   const a=s.angle,sign=n%2?-1:1
   // Paired wings with staggered inner ranks and a deeper shower of small blades.
   const u=(n%columns+.5)/columns
   const x=s.major?(u*2-1)*.91+(wave-1)*.022:(fract(n*.618034+wave*.157)*2-1)*.98
   const y=s.major?.075+wave*.217+.345*Math.abs(x)**1.55:
    .1+fract(n*.414214+wave*.25)*.61+.19*Math.abs(x)
   const depth=s.major?18+wave*6+4*Math.abs(x):31+row*5+7*Math.sin(a)
   const span=half*depth
   s.start.copy(camera.position).addScaledVector(forward,depth)
    .addScaledVector(right,x*span*camera.aspect).addScaledVector(vertical,span*y)
   s.start.y=Math.max(3.5,s.start.y)
   s.size=span*(s.major?.297-wave*.05:.071+s.seed*.054)*(portrait?.66:1)
   s.width=s.size*(s.major?1:1.18)
   s.tilt.copy(vertical).addScaledVector(right,x*.44).addScaledVector(forward,-.12).normalize()
   anchor(s.to,e)
   s.bend.copy(vertical).multiplyScalar(span*(.065+.1*s.seed))
    .addScaledVector(right,span*(sign*.13-x*.05))
   s.delay=.026+Math.abs(x)*.12+wave*.029+row*.013
   s.land=rainTimes[wave]+(s.lead?0:.17*s.seed-.06)
   s.launch=s.land-.43-(s.major?0:s.seed*.075)
  }
 }
 type Sword=typeof flock[number]
 function path(out:T.Vector3,s:Sword,t:number){
  const u=t*t
  out.lerpVectors(s.start,s.to,u).addScaledVector(s.bend,4*t*(1-t))
 }
 function impact(s:Sword,age:number){
  if(age>=.64||!s.lead)return
  const k=age/.64,fade=(1-k)**2,size=T.MathUtils.clamp(-s.to.z*.05,1,4.5)
  const sky=s.enemy?.uid===s.uid&&s.enemy.def.lane==='sky'
  p.copy(s.to);q.copy(p);q.y+=size*4*fade
  ray(p,q,size*.133*fade,0xffce5c,3*fade)
  for(let n=0;n<12;n++){
   const a=n*2.4+s.angle,radius=size*(.5+(n%5)*.15),u=1-(1-k)**3
   const x=radius*Math.sin(a),z=radius*Math.cos(a),y=radius*(.5+n%3)
   p.set(s.to.x+x*u,s.to.y+y*u-size*k*k*2,s.to.z+z*u)
   q.set(x,y-4*k*size,z).multiplyScalar(.045+.23*fade).add(p)
   ray(p,q,size*.046*fade,n%2?0xffbd43:0x36ffed,3*fade)
   if(!sky&&n%2===0){
    p.set(s.to.x+x*u,s.to.y+.04,s.to.z+z*u)
    q.set(s.to.x+x*1.71*u,s.to.y+.12,s.to.z+z*1.71*u)
    ray(p,q,size*.055*fade,0xffcd73,2*fade)
   }
  }
 }
 function update(age=rainEnd){
  silk.reset(age)
  for(const m of batches)m.count=0
  if(age>=rainEnd)count=0
  for(let j=0;j<count;j++){
   const s=flock[j]
   if(age<s.delay)continue
   const time=age-s.land
   if(time>=0){impact(s,time);continue}
   if(s.enemy&&s.enemy.uid===s.uid&&s.enemy.hp&&!s.enemy.hidden)anchor(s.to,s.enemy)
   const appear=smooth((age-s.delay)/.15)
   const t=clamp((age-s.launch)/(s.land-s.launch))
   const flying=smooth((t-.12)*3.1)
   // Shorten blades that dive back toward the wall to keep the camera clear.
   const scale=appear*clamp(-time/.055)*T.MathUtils.lerp(1,clamp(-s.to.z/19),t*t)
   const length=s.size*scale*(1-.34*t)
   const width=s.width*scale
   if(length<.001)continue
   path(p,s,t)
   p.addScaledVector(s.tilt,(1-appear)*s.size*.63)
   path(q,s,t+.008)
   dir.subVectors(p,q).normalize().lerp(s.tilt,1-flying).normalize()
   transform.position.copy(p)
   transform.quaternion.setFromUnitVectors(up,dir)
   transform.rotateY(.26*Math.sin(s.angle+t*3))
   transform.scale.set(width,length,width)
   draw(blades,s.major?0xffffff:0x9affff,s.major?1:.91)
   // The first rank has braided silk tied at the pommel. Wind pulls the
   // two sides apart as the formation opens, then into the diving wake.
   if(s.major&&t<.72){
    const knot=silk.pose
    knot.position.copy(p).addScaledVector(dir,length*1.017)
    knot.quaternion.copy(transform.quaternion)
    knot.rotateZ((j%2?1:-1)*(.68-.53*flying))
    knot.scale.set(width*.075,length*(.61+.29*s.seed+.48*flying),width*.072)
    silk.add(appear*(1-smooth((t-.22)/.5)),flying,s.angle)
   }
   q.copy(p).addScaledVector(dir,length*.9)
   ray(p,q,width*.088,s.major?0x30e6ff:0x63ffec,.46+.24*flying)
   if(!t){
    if(s.major){
     r.copy(q).addScaledVector(dir,length*(.34+.31*s.seed))
     ray(q,r,width*.028,0xffcb51,1.5)
    }
    continue
   }
   // The tail follows the past trajectory rather than a camera-space streak.
   q.copy(p)
   for(let k=1;k<=4;k++){
    path(r,s,Math.max(0,t-.052*k))
    ray(q,r,width*(5-k)*.016,s.major?0xffb336:0x35ffeb,(5-k)*.33*flying)
    q.copy(r)
   }
  }
  for(const m of batches){
   m.visible=m.count>0
   if(m.visible)m.instanceMatrix.needsUpdate=m.instanceColor!.needsUpdate=true
  }
 }
 function dispose(){
  silk.dispose()
  for(const m of batches){
   m.removeFromParent();m.dispose();m.geometry.dispose();m.material.dispose()
  }
 }
 return {cast,update,dispose,get blades(){return blades.count},get trails(){return light.count}}
}
