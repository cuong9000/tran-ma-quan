import * as T from 'three'
import {attackRelic} from './relicAttack'
import {supportRelic} from './relicSupport'

const {sin,cos,PI}=Math,tau=PI*2
export const aspectColours=[0x32edcc,0xc58aff,0xff7339,0x71f688,0xffc62e,0x5abfff]
export const gradeColours=[0,0x5bf5ce,0xcb91ff,0xffb735]
function paint(size:number,draw:(c:CanvasRenderingContext2D)=>void){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=size
 const c=canvas.getContext('2d')!
 c.scale(size/512,size/512)
 draw(c)
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace
 map.anisotropy=4
 return map
}

// Silhouettes behind the model sit on the enamel inlay of the frame.
function valley(tint:string){
 return paint(512,c=>{
  const sky=c.createLinearGradient(0,0,0,512)
  sky.addColorStop(0,'#050c1e');sky.addColorStop(.58,'#102035');sky.addColorStop(1,'#030913')
  c.fillStyle=sky;c.fillRect(0,0,512,512)
  const aura=c.createRadialGradient(256,282,11,256,282,302)
  aura.addColorStop(0,'#fff5dc');aura.addColorStop(.26,tint+'ad');aura.addColorStop(.63,tint+'55');aura.addColorStop(1,tint+'00')
  c.fillStyle=aura;c.fillRect(0,0,512,512)
  c.save()
  c.translate(256,287)
  for(let i=0;i<86;i++){
   c.rotate(.342)
   c.beginPath();c.moveTo(0,0);c.lineTo(362,0);c.lineTo(343,16+13*cos(i*9))
   c.fillStyle=i%4?'#ffefdc04':tint+'0a';c.fill()
  }
  c.restore()
  for(let i=0;i<235;i++){
   const u=(i*161.25)%511,v=i*i*17.412%511,s=i%11===0?1.8:.88
   c.fillStyle=i%7?tint+'90':'#fff9d0c7'
   c.fillRect(u,v,s,s)
  }
  for(let layer=0;layer<4;layer++){
   c.beginPath();c.moveTo(0,512)
   for(let i=0;i<=256;i++){
    const x=i*2,d=Math.abs(i-128)/128,p=i+layer*71
    const crags=sin(p*.074)+.31*sin(.245*p)+.16*cos(.51*p)+.077*sin(p*1.78)
    c.lineTo(x,386+38*layer-(127+crags*56)*d+crags*12)
   }
   c.lineTo(512,512);c.closePath()
   c.strokeStyle=tint+'82';c.lineWidth=1.7;c.stroke()
   c.fillStyle=['#06102286','#0a1422ac','#040a19cc','#060817'][layer];c.fill()
  }
  for(let i=0;i<9;i++){
   const haze=c.createRadialGradient(0,0,0,0,0,1)
   haze.addColorStop(0,tint+'38');haze.addColorStop(1,tint+'00')
   c.save();c.translate((i*209)%510,383+sin(i*2.7)*108);c.scale(188,15)
   c.fillStyle=haze;c.fillRect(-1,-1,2,2);c.restore()
  }
 })
}

function invocation(){
 return paint(512,c=>{
  c.translate(256,256)
  c.strokeStyle='#ffe6bb'
  const arc=(r:number,w:number,u=0,v=tau)=>{
   c.beginPath();c.lineWidth=w;c.arc(0,0,r,u,v);c.stroke()
  }
  for(const r of [172,181,203,222,229])arc(r,r===181?2.5:1)
  for(let i=0;i<12;i++){
   c.rotate(tau/12)
   arc(211,3,.045,.414)
   c.beginPath();c.moveTo(168,0);c.lineTo(210,13);c.lineTo(245,0);c.lineTo(210,-13);c.closePath()
   c.lineWidth=2.3;c.stroke()
   c.fillStyle='#fff1d7'
   for(let k=0;k<7;k++){
    c.rotate(tau/84);c.fillRect(186,-1,5+(k%3)*4,2.3)
   }
   c.rotate(-tau/12)
  }
 })
}

function altar(){
 const group=new T.Group()
 group.rotation.x=.29
 const metal=new T.MeshStandardMaterial({color:0xd99536,metalness:.64,roughness:.35,flatShading:true})
 const edge=new T.MeshBasicMaterial({toneMapped:false})
 const stone=new T.MeshStandardMaterial({color:0x0a1e32,roughness:.69,metalness:.14})
 const block=(top:number,bottom:number,h:number,y:number,material:T.Material)=>{
  const m=new T.Mesh(new T.CylinderGeometry(top,bottom,h,12),material)
  m.position.y=y
  group.add(m)
 }
 block(.65,.72,.078,-.11,metal)
 block(.91,.63,.17,.012,stone)
 block(.94,.88,.044,.096,metal)
 // A dark lacquer face stops specular highlights from drowning the filigree.
 const inlay=paint(256,c=>{
  const g=c.createRadialGradient(256,256,0,256,256,256)
  g.addColorStop(0,'#29818a');g.addColorStop(.48,'#052137');g.addColorStop(1,'#07152a')
  c.fillStyle=g;c.fillRect(0,0,512,512)
  c.strokeStyle='#edbe67'
  c.translate(256,256)
  for(const r of [69,82,157,180,220]){
   c.beginPath();c.arc(0,0,r,0,tau);c.lineWidth=r===180?10:4;c.stroke()
  }
  for(let i=0;i<12;i++){
   c.rotate(tau/12)
   c.beginPath();c.moveTo(12,0);c.lineTo(94,-27);c.lineTo(166,0);c.lineTo(94,27)
   c.closePath();c.stroke()
  }
 })
 block(.9,.92,.038,.13,new T.MeshBasicMaterial({map:inlay,toneMapped:false}))
 const light=new T.Mesh(new T.TorusGeometry(.757,.017,5,48),edge)
 light.rotation.x=Math.PI/2;light.position.y=.153
 const jewels=new T.InstancedMesh(new T.OctahedronGeometry(.067),edge,12)
 const m=new T.Matrix4()
 for(let i=0;i<12;i++){
  const a=tau*i/12
  jewels.setMatrixAt(i,m.makeScale(.91,.95,.91).setPosition(.85*sin(a),.012,.85*cos(a)))
 }
 group.add(light,jewels)
 return {group,edge}
}

// Fixed GPU buffers for drifting embers, impact flares and inward spirals.
function embers(){
 const mat=new T.MeshBasicMaterial({toneMapped:false,transparent:true,depthWrite:false,blending:T.AdditiveBlending})
 const mesh=new T.InstancedMesh(new T.OctahedronGeometry(1),mat,36)
 const matrix=new T.Matrix4()
 mesh.frustumCulled=false
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
 return {mesh,update(t:number,tier:number,colour:number,boost:number,draw:number){
  mat.color.setHex(colour).multiplyScalar(1.8)
  mesh.count=draw>0?36:10+7*tier
  for(let i=0;i<mesh.count;i++){
   const u=(i*.618+t*(.12+.013*(i%5)))%1
   const a=i*2.4+t*.54+draw*3.52
   const r=(.68+.49*sin(.415*i)**2)*(1-.87*draw)
   const s=(.009+.016*sin(i*47)**2)*sin(PI*u)*(1+boost+draw)
   matrix.makeScale(s,s*(1.56+draw*3),s)
   matrix.setPosition(r*cos(a),(u*2-1)*(.98-draw*.82),r*sin(a)*.55)
   mesh.setMatrixAt(i,matrix)
  }
  mesh.instanceMatrix.needsUpdate=true
 }}
}

export function relicStage(){
 const root=new T.Group(),crown=new T.Group()
 const rune=new T.MeshBasicMaterial({map:invocation(),transparent:true,depthWrite:false,toneMapped:false,blending:T.AdditiveBlending})
 const seal=new T.Mesh(new T.PlaneGeometry(2.66,2.66),rune)
 seal.position.z=-.79
 const dais=altar()
 dais.group.position.set(0,-1.067,0)
 dais.group.scale.set(.88,.77,.78)
 const flecks=embers()
 root.add(seal,dais.group,crown,flecks.mesh)
 return {root,crown,update(t:number,id:number,tier:number,selected:number,boost:number,draw:number){
  const grade=gradeColours[tier]
  seal.rotation.z=t*(.058+.026*tier)
  rune.color.setHex(grade)
  rune.opacity=.28+.11*tier+.08*selected+.17*boost
  dais.edge.color.setHex(grade)
  dais.group.rotation.y=.2*t
  flecks.update(t,tier,aspectColours[id],boost,draw)
 }}
}

export function relicPool(){
 const pool=new Map<number,ReturnType<typeof supportRelic>>()
 const skies=new Map<number,T.Texture>()
 function get(id:number){
  if(!pool.has(id))pool.set(id,id<3?attackRelic(id):supportRelic(id))
  return pool.get(id)!
 }
 return {get,sky(id:number){
  if(!skies.has(id))skies.set(id,valley('#'+new T.Color(aspectColours[id]).getHexString()))
  return skies.get(id)!
 },dispose(){
  for(const model of pool.values())disposeProps(model.root)
  for(const sky of skies.values())sky.dispose()
  pool.clear();skies.clear()
 }}
}

export function disposeProps(root:T.Object3D){
 const all=new Set<T.Material|T.Texture|T.BufferGeometry>()
 root.traverse(obj=>{
  if(obj instanceof T.InstancedMesh)obj.dispose()
  if(obj instanceof T.Mesh||obj instanceof T.Sprite||obj instanceof T.Points){
   if(!(obj instanceof T.Sprite))all.add(obj.geometry)
   for(const m of Array.isArray(obj.material)?obj.material:[obj.material]){
    all.add(m)
    if(m.map)all.add(m.map)
   }
  }
 })
 all.forEach(a=>a.dispose())
}

export type Absorption={id:number,index:number,rank:number}

// Move a snapshot of the claimed model. The new hand can already be dealt and
// can even include the same item at a higher rank during this short flight.
export function absorption(){
 const root=new T.Group(),trail=new T.Group()
 const material=new T.MeshBasicMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false})
 const sparks=new T.InstancedMesh(new T.OctahedronGeometry(1),material,56)
 sparks.frustumCulled=false
 sparks.instanceMatrix.setUsage(T.DynamicDrawUsage)
 const flare=new T.Sprite(new T.SpriteMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,map:paint(128,c=>{
  const g=c.createRadialGradient(256,256,0,256,256,256)
  g.addColorStop(0,'#ffffff');g.addColorStop(.17,'#ffefccaa');g.addColorStop(1,'#ffffee00')
  c.fillStyle=g;c.fillRect(0,0,512,512)
 })}))
 const m=new T.Matrix4(),destination=new T.Vector3()
 root.add(sparks,trail,flare)
 root.visible=false
 const smooth=T.MathUtils.smoothstep
 let age=2,slot=0
 function stop(){
  root.visible=false
  trail.clear()
  age=2
 }
 return {root,stop,start(item:Absorption,model:T.Group){
  stop()
  trail.add(model.clone(true))
  material.color.setHex(aspectColours[item.id]).multiplyScalar(1.8)
  flare.material.color.setHex(gradeColours[item.rank])
  slot=item.index
  age=0;root.visible=true
 },get index(){return slot},get progress(){return age},
 update(dt:number,still:boolean,rect:DOMRect,end:DOMRect,horizontal:boolean){
  if(!root.visible)return
  age+=dt
  if(still||age>=1.03){stop();return}
  const size=horizontal?rect.height*.39:rect.height*.21
  const x=rect.left+(horizontal?rect.height:rect.width)*.5,y=innerHeight-rect.top-rect.height*(horizontal?.5:.33)
  function path(t:number){
   const u=smooth(t,.17,.79)
   destination.set(x+(end.x+end.width*.5-x)*u,
    y+(innerHeight-end.y-y)*u+size*(.22*smooth(t,0,.22)*(1-u)+.55*sin(PI*u)),253)
  }
  path(age)
  const u=smooth(age,.12,.77),burst=smooth(age,.72,1.02)
  trail.position.copy(destination)
  trail.rotation.set(-u*.46,u*PI*2,.38*sin(PI*u))
  trail.scale.setScalar(size*(1+.19*sin(PI*Math.min(1,age/.27)))*(1-u))
  flare.position.copy(destination);flare.position.z-=size
  flare.scale.setScalar(size*(2.6+1.7*burst))
  flare.material.opacity=(.36+.64*u)*(1-burst)
  material.opacity=1-burst
  for(let i=0;i<sparks.count;i++){
   const tail=i/sparks.count,t=Math.max(0,age-tail*.21)
   path(t)
   const a=i*2.4+age*8,r=size*((.45+tail*.67)*(1-smooth(t,.03,.61))+.086+burst*(.34+tail))
   const s=size*(.012+.031*tail)*(1-.73*burst)
   m.makeScale(s,s*(1.7+tail*2),s)
   m.setPosition(destination.x+r*cos(a),destination.y+r*sin(a),269+size*tail)
   sparks.setMatrixAt(i,m)
  }
  sparks.instanceMatrix.needsUpdate=true
 },dispose(){stop();disposeProps(root)}}
}
