import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

import {gateCitadel} from './gateCitadel'
import {gateShip} from './gateShip'
import {gateLand,GateBatch,weatherStone} from './gateLand'
import {gateWater} from './gateWater'
import {gateBridge} from './gateBridge'
import {harbourBirds,seaMist} from './gateAir'

const turn=Math.PI*2
const {sin,cos}=Math
const point=(x:number,y:number,z=0)=>new T.Vector3(x,y,z)

// Silk lanterns hang from a pivot under the eaves. Bake all the metal and
// lacquer into a single batch per fixture, leaving the glowing silk separate.
function lantern(){
 const solid:T.BufferGeometry[]=[]
 const brass=0xefac44,red=0x7b1006,iron=0x300f14
 function join(input:T.BufferGeometry,tint:number){
  const g=input.index?input.toNonIndexed():input
  const rgb=new Float32Array(g.attributes.position.count*3)
  const c=new T.Color(tint)
  for(let i=0;i<rgb.length;i+=3)c.toArray(rgb,i)
  g.setAttribute('color',new T.BufferAttribute(rgb,3))
  solid.push(g)
 }
 function strand(line:T.Vector3[],radius:number,tint:number){
  join(new T.TubeGeometry(new T.CatmullRomCurve3(line),line.length+1,radius,4),tint)
 }
 const ring=(r:number,s:number,y:number,color:number)=>
  join(new T.TorusGeometry(r,s,6,36).rotateX(Math.PI/2).translate(0,y,0),color)
 const vase=(a:number,b:number,y:number,h:number,color:number)=>
  join(new T.CylinderGeometry(a,b,h,16).translate(0,y,0),color)
 vase(.034,.034,-.12,1.6,iron)
 vase(.095,.31,-.87,.25,brass)
 vase(.37,.42,-1.04,.2,red)
 vase(.44,.68,-1.22,.21,iron)
 vase(.66,.38,-2.66,.22,iron)
 vase(.38,.35,-2.84,.22,red)
 vase(.32,.08,-3.01,.15,brass)
 for(const [r,y] of [[.31,-.97],[.42,-1.13],[.69,-1.31],[.68,-2.55],[.42,-2.76],[.36,-2.94]])ring(r,.045,y,brass)
 for(const h of [-1.47,-2.39])ring(.762,.018,h,0xc34911)
 for(let j=0;j<16;j++){
  const a=j*turn/16
  const p=(r:number,y:number,b=0)=>point(r*sin(a+b),y,r*cos(a+b))
  strand([p(.62,-1.28),p(.82,-1.62),p(.85,-1.93),p(.82,-2.24),p(.62,-2.59)],.016,red)
  for(const dy of [1,-1]){
   const y=-1.93+dy*.64
   strand([p(.65,y),p(.76,y-dy*.12,.09),p(.785,y-dy*.15,.20),p(.76,y-dy*.12,.30),p(.65,y,.39)],.024,brass)
  }
  if(j%2===0)join(new T.SphereGeometry(.055,7,5).translate(...p(.6,-2.68).toArray()),brass)
 }
 const base=new T.Group()
 const frame=new T.MeshStandardMaterial({metalness:.59,roughness:.29,vertexColors:true})
 const body=new T.Mesh(mergeGeometries(solid),frame)
 const profile=[.61,.716,.777,.815,.836,.843,.846,.843,.836,.815,.777,.716,.61]
 const geo=new T.LatheGeometry(profile.map((r,i)=>new T.Vector2(r,-2.57+i*1.28/12)),28)
 const v=geo.attributes.position
 const colors=new Float32Array(v.count*3)
 for(let i=0;i<v.count;i++){
  const dy=Math.abs(v.getY(i)+1.93)
  const c=new T.Color(0xfff4a1).lerp(new T.Color(0xff4401),Math.min(1,dy*1.6+Math.abs(v.getX(i))*.27))
  c.toArray(colors,i*3)
 }
 geo.setAttribute('color',new T.BufferAttribute(colors,3))
 const silk=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false})
 base.add(body,new T.Mesh(geo,silk))
 const tassel=new T.Group()
 tassel.position.y=-3
 const strands:T.BufferGeometry[]=[]
 for(let j=0;j<14;j++){
  const a=j*turn/14
  strands.push(new T.CylinderGeometry(.026,.055,1.1+j%3*.06,5).translate(.135,0,0).rotateZ(.09).translate(0,-.84,0).rotateY(a))
 }
 tassel.add(new T.Mesh(mergeGeometries(strands),new T.MeshStandardMaterial({color:0xe4200b,roughness:.5})),
  new T.Mesh(new T.SphereGeometry(.17,16,8).translate(0,-.23,0),new T.MeshStandardMaterial({color:brass,metalness:.5,roughness:.3})))
 base.add(tassel)
 return {base,tassel,silk}
}
function leafGeometry(){
 const blade=new T.Shape()
 blade.moveTo(0,-.75)
 for(const s of [-1,1]){
  const line=[[0,-.75],[.05,-.26],[.53,-.2],[.34,-.06],[.86,.34],[.38,.23],[.6,.8],[.17,.48],[0,1.2]]
  for(const [x,y] of s===-1?line:line.reverse())blade.lineTo(s*x,y)
 }
 const g=new T.ShapeGeometry(blade)
 const pos=g.getAttribute('position')
 for(let i=0;i<pos.count;i++)pos.setZ(i,Math.abs(pos.getX(i))*.37+pos.getY(i)**2*.11)
 g.computeVertexNormals()
 return g
}
function glimmer(){
 const map=document.createElement('canvas')
 map.width=map.height=128
 const ctx=map.getContext('2d')!,g=ctx.createRadialGradient(64,64,0,64,64,64)
 g.addColorStop(0,'white');g.addColorStop(.14,'#fffcd4bf');g.addColorStop(.48,'#ff991932');g.addColorStop(1,'#ff751000')
 ctx.fillStyle=g;ctx.fillRect(0,0,128,128)
 const texture=new T.CanvasTexture(map)
 texture.colorSpace=T.SRGBColorSpace
 return texture
}

// Looking out from under the pavilion eaves. The visitor's balcony only
// appears in the direct view and never in the mirror pass.
function terrace(){
 const root=new T.Group()
 const timber=new GateBatch()
 const gilt=0xd38934,lacquer=0x632518
 for(let i=0;i<16;i++){
  const x=-3+i*.36
  timber.block(lacquer,x,.16,-.22,.26,.26,2.9)
  timber.block(0x893625,x,-.012,.86,.19,.15,.39)
  timber.block(gilt,x,-.012,1.065,.125,.088,.023)
 }
 for(const [y,z,h,d,c] of [[.32,.33,.18,2.5],[-.18,.55,.18,.19],[-.28,.53,.028,.21],[-.26,.58,.045,.23]]){
  timber.block(c??(h<.05?gilt:0x3a1718),-.28,y,z,5.8,h,d)
 }
 for(let i=0;i<3;i++){
  const x=i*1.62-1.74
  for(let j=0;j<4;j++){
   timber.block(j%2?lacquer:0x11323b,x,-.36-j*.114,-.19,.89-j*.17,.116,1.32-j*.23)
   timber.block(gilt,x,-.34-j*.114,.48-j*.115,.74-j*.17,.024,.028)
  }
 }
 const wood=timber.mesh()
 root.add(wood)
 const lamp=lantern()
 const glow=glimmer()
 const aura=new T.Sprite(new T.SpriteMaterial({map:glow,depthWrite:false,toneMapped:false,opacity:.49,blending:T.AdditiveBlending}))
 aura.position.set(0,-1.93,.91);aura.scale.set(4.3,4.3,1)
 lamp.base.add(aura)
 const lanterns=[lamp.base,lamp.base.clone(),lamp.base.clone()]
 for(const [i,l] of lanterns.entries()){
  root.add(l)
  l.scale.setScalar([.46,.34,.28][i])
  l.position.set(1.95-i*1.6,-.2,.17)
 }
 const map=new T.TextureLoader().load(import.meta.env.BASE_URL+'standard.webp')
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 const cloth=new T.PlaneGeometry(1,2,32,46)
 const pos=cloth.attributes.position,uv=cloth.attributes.uv
 const flag=new T.Mesh(cloth,new T.MeshStandardMaterial({map,side:T.DoubleSide,roughness:.83,emissiveMap:map,emissive:0xff8b41,emissiveIntensity:.29}))
 const left=new T.Group()
 left.add(root)
 root.rotation.z=.098
 const spar=new GateBatch()
 spar.post(0x3c1410,.56,-.8,0,.035,3.5)
 spar.span(gilt,point(-.73,0),point(.68,0),.026,.026,true)
 spar.orb(gilt,-.735,0,0,.06)
 for(let i=0;i<6;i++)spar.block(lacquer,i*.19-.48,0,0,.057,.1,.08)
 const banner=new T.Group()
 banner.add(flag,spar.mesh())
 for(const g of [left,banner])g.traverse(o=>o.layers.set(1))
 return {left,banner,glow,update(t:number){
  for(const [i,l] of lanterns.entries()){
   l.rotation.set(.07,.1+.23*sin(t*.6),.095*sin(t*1.5+i)+.045)
   l.children[2].rotation.z=.19*sin(t*1.5+i-.78)
  }
  lamp.silk.color.setScalar(.92+.05*sin(t*6))
  for(let i=0;i<pos.count;i++){
   const u=uv.getX(i),v=1-uv.getY(i),w=u*12-v*5+t*2.5
   const pitch=sin(w)*.08+sin(u*22+v*5-t)*.033
   pos.setXYZ(i,u-.5-v*v*(.2+.12*sin(t*1.65-v*3)),-v*(1.82+.15*Math.abs(2*u-1))+.09*v*sin(w),v*pitch+v*v*.17*sin(t*2-2*v))
  }
  pos.needsUpdate=true
  cloth.computeVertexNormals()
 }}
}

export function gateScene(environment:T.Texture){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(44,1,.1,540)
 camera.rotation.order='YXZ'
 camera.layers.enable(1)
 scene.environment=environment
 scene.environmentIntensity=.25
 scene.fog=new T.FogExp2(0xe3b598,.0049)
 const sun=new T.DirectionalLight(0xffc275,4.8)
 sun.position.set(-27,39,-62)
 sun.target.position.set(9,4,-16)
 sun.castShadow=true
 Object.assign(sun.shadow.camera,{left:-33,right:33,top:28,bottom:-26,near:5,far:126})
 sun.shadow.camera.updateProjectionMatrix()
 sun.shadow.mapSize.set(1536,1536)
 sun.shadow.bias=-.00026
 sun.shadow.normalBias=.029
 sun.shadow.autoUpdate=false
 sun.shadow.needsUpdate=true
 sun.shadow.camera.layers.enable(1)
 const bounce=new T.DirectionalLight(0xffbf83,.83)
 bounce.position.set(-4,2,1.6)
 scene.add(sun,sun.target,bounce,new T.HemisphereLight(0xb8d8ff,0x675079,.89))
 const balcony=terrace()
 const granite=new T.TextureLoader().load(import.meta.env.BASE_URL+'granite.webp')
 granite.anisotropy=4
 granite.wrapS=granite.wrapT=T.MirroredRepeatWrapping
 const citadel=gateCitadel(),land=gateLand(granite),bridge=gateBridge(granite,balcony.glow)
 const walls=citadel.root.getObjectByName('Weathered stone') as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>
 weatherStone(walls,granite,2.1)
 // Fine woodwork cannot be resolved in a low-resolution, rippled reflection.
 for(const name of ['Lacquered balconies','Gilded finials','Windward standards']){
  citadel.root.getObjectByName(name)?.layers.set(1)
 }
 citadel.root.position.set(15,6,-36)
 scene.add(citadel.root,land,bridge)
 // Only the masonry, landscape and eaves cast into the cached sun map.
 for(const g of [citadel.root,land,bridge])g.traverse(node=>{
  if(node instanceof T.Mesh){
   node.castShadow=node.name!=='Windward standards'
   node.receiveShadow=true
  }
 })
 const sea=gateWater(scene)
 const birds=harbourBirds(),mist=seaMist()
 scene.add(birds.flock,mist.group)
 const fleet=gateShip(),ships=[fleet.root,fleet.root.clone(),fleet.root.clone(),fleet.root.clone()]
 const routes=[
  [-.22,-2.5,1.02,-.34,2.12],[-10.4,-22,.76,.16,1.65],[-7.5,-58,.78,.34,1.38],[15,-9,.74,.48,1.55]
 ]
 scene.add(...ships)
 scene.add(balcony.left,balcony.banner)
 const sunHaze=new T.Sprite(new T.SpriteMaterial({map:balcony.glow,color:0xff8d45,blending:T.AdditiveBlending,opacity:.42,depthWrite:false,fog:false,toneMapped:false}))
 const sunOffset=point(-.035,.129,-1).multiplyScalar(81)
 sunHaze.scale.set(38,34,1);sunHaze.layers.set(1)
 scene.add(sunHaze)
 for(const index of [1,2,3])ships[index].traverse(o=>o.layers.set(1))
 const leaves=new T.InstancedMesh(leafGeometry(),new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.59,emissive:0x701508,emissiveIntensity:.27}),36)
 leaves.frustumCulled=false;leaves.layers.set(1)
 scene.add(leaves)
 const mover=new T.Object3D()
 for(let j=0;j<leaves.count;j++)leaves.setColorAt(j,new T.Color([0xac1d0d,0xff540c,0xe78327,0xe33900][j%4]))
 const pointer=new T.Vector2(),offset=new T.Vector2()
 let drag=-1,start=0,shift=0,pan=0
 const grab=(e:PointerEvent)=>{
  if(!e.isPrimary||e.button!==0||!(e.target instanceof Element))return
  if(!e.target.closest('main.home:not([hidden])')||e.target.closest('button'))return
  drag=e.pointerId;start=e.clientX
  e.target.setPointerCapture(e.pointerId)
 }
 const aim=(e:PointerEvent)=>{
  if(drag===e.pointerId)shift=T.MathUtils.clamp((start-e.clientX)/innerWidth*14,-4,4)
  if(e.pointerType==='mouse')pointer.set(e.clientX/innerWidth-.5,.5-e.clientY/innerHeight)
 }
 const release=(e:PointerEvent)=>{if(drag===e.pointerId){drag=-1;shift=0}}
 const reset=()=>{pointer.set(0,0);drag=-1;shift=0}
 window.addEventListener('pointerdown',grab)
 window.addEventListener('pointermove',aim)
 window.addEventListener('pointerup',release)
 window.addEventListener('pointercancel',release)
 window.addEventListener('lostpointercapture',release)
 window.addEventListener('blur',reset)
 let previous=0
 return {
  render(renderer:T.WebGLRenderer,t:number,quiet:boolean,quality:number){
   const aspect=innerWidth/innerHeight,portrait=aspect<1.07
   const dt=Math.min(.1,Math.max(0,t-previous));previous=t
   if(quiet){offset.set(0,0);pan=0}
   else{
    offset.lerp(pointer,1-Math.exp(-dt*4))
    pan=T.MathUtils.lerp(pan,shift,1-Math.exp(-dt*(drag===-1?2.75:9)))
   }
   const orbit=sin(t*.21)*.69+offset.x*2.65+pan
   const lift=.21*sin(t*.37)+offset.y*.92
   camera.position.set(orbit,10+lift,24+.55*sin(t*.18))
   sunHaze.position.copy(camera.position).add(sunOffset)
   const yaw=portrait?.179:Math.max(-.19,.25-.166*aspect)
   const pitch=portrait?.317:.051
   camera.rotation.set(-pitch-lift/46,-yaw+orbit/48,0)
   camera.aspect=aspect
   camera.fov=portrait?Math.min(83,Math.max(65,38/aspect)):Math.max(43,54/aspect)
   camera.updateProjectionMatrix()
   const slope=Math.tan(camera.fov*Math.PI/360)
   // Position the near framing elements at a fixed depth, allowing natural parallax.
   const half=9*slope*aspect
   balcony.left.visible=!portrait
   balcony.left.position.set(-half*.68+9*yaw+orbit*.78,10+9*(slope-pitch)+.32+lift*.7,15)
   balcony.left.scale.setScalar(Math.min(1.15,half/6))
   balcony.banner.visible=aspect>=1.3
   balcony.banner.position.set(half*.905+9*yaw+orbit*.77,10+9*(slope-pitch)+.37+lift*.73,15)
   balcony.banner.rotation.y=-.41
   balcony.banner.scale.setScalar(1.55)
   balcony.update(t)
   citadel.update(t);fleet.update(t);birds.update(t);mist.update(t)
   for(const [i,s] of ships.entries()){
    const [x,z,size,angle,drift]=routes[i]
    const phase=t*1.12+i*2.34
    s.scale.setScalar(size)
    s.visible=!portrait||i!==1
    const depth=portrait&&i===0?z-3.4:z
    s.position.set(x+drift*sin(.095*t+i),.068*sin(phase),depth+.68*sin(.142*t+i))
    s.rotation.set(.025*sin(phase+.48),angle+.091*cos(t*.14+i),.015*cos(phase*1.3))
   }
   for(let i=0;i<leaves.count;i++){
    const phase=i*23.71,z=7+(i*17%19)
    const f=(i*.382+t*(.041+.025*sin(phase)))%1
    const side=(i*.719+t*.025+.027*sin(t*1.34+phase))%1
    mover.position.set((2.3*side-1.15)*slope*aspect*z,10+(1-2.3*f)*slope*z,24-z)
    mover.rotation.set(t*1.5+phase,sin(t+phase)*1.1,t*1.16+phase)
    mover.scale.setScalar(.032+.046*(i%3))
    mover.updateMatrix();leaves.setMatrixAt(i,mover.matrix)
   }
   leaves.instanceMatrix.needsUpdate=true
   const shadows=renderer.shadowMap.enabled
   renderer.shadowMap.enabled=true
   try{
    sea.update(renderer,camera,t,fleet.root,quality)
    renderer.render(scene,camera)
   }finally{renderer.shadowMap.enabled=shadows}
  },
  dispose(){
   window.removeEventListener('pointerdown',grab)
   window.removeEventListener('pointermove',aim)
   window.removeEventListener('pointerup',release)
   window.removeEventListener('pointercancel',release)
   window.removeEventListener('lostpointercapture',release)
   window.removeEventListener('blur',reset)
   const resources=new Set<T.BufferGeometry|T.Material|T.Texture>()
   scene.traverse(m=>{
    if(m instanceof T.Mesh||m instanceof T.Sprite){
     if(m instanceof T.Mesh)resources.add(m.geometry)
     for(const mat of Array.isArray(m.material)?m.material:[m.material]){
      resources.add(mat)
      for(const tex of Object.values(mat))if(tex instanceof T.Texture)resources.add(tex)
     }
    }
   })
   resources.forEach(r=>r.dispose())
   leaves.dispose();sun.shadow.dispose();sea.dispose()
  }
 }
}
