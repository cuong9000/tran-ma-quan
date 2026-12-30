import * as T from 'three'
import type {Campaign} from './campaigns'
import {bastionWall} from './bastionWall'
import {trainingCrests} from './trainingCrests'
import type {Training} from './training'
import {GateBatch,weatherStone,dice} from './gateLand'
import {gateShip} from './gateShip'
import {seaMist} from './gateAir'
import {bastionSea} from './bastionSea'

const {sin,cos}=Math
const seaLevel=-8.6
// The view looks down onto the battlefield. Keep a distinct ground material,
// prevailing light and silhouette for the campaign that the player is in.
const regions={
 coast:   {sun:0xffd199,sky:0xa5cbff,fog:0xbfcde0,roof:0xc6fff4,rock:0xefeee2,tree:0xccdb8a,light:4.55},
 mountain:{sun:0xffac69,sky:0xc4d8ff,fog:0xf4bf88,roof:0xe4bdc2,rock:0xcbb39a,tree:0xf8aa55,light:4.43},
 grove:   {sun:0xd1feb2,sky:0x8edcd1,fog:0x91ccae,roof:0x77e9aa,rock:0x99b7b1,tree:0x8dcc92,light:3.16},
 heaven:  {sun:0xffedca,sky:0xbeedff,fog:0xe6dbfa,roof:0x72ffff,rock:0xf2f1ff,tree:0xffd6e4,light:5.06},
 abyss:   {sun:0xff8252,sky:0xbd8fdb,fog:0x7c4b70,roof:0xf09687,rock:0x995977,tree:0xff7130,light:3.84}
}

// Fine, overlapping needle clusters. Bake the leaf highlights once; only
// two triangles are needed to carry each whole spray across the hillside.
export function pineBough(){
 const n=128,r=dice(409),bytes=new Uint8Array(n*n*4)
 for(let i=0;i<n*n;i++)bytes.fill(132,i*4,i*4+3)
 for(let i=0;i<90;i++){
  const a=i*2.4,d=Math.sqrt(r()),x=64+cos(a)*d*50,y=60+sin(a)*d*41
  const shade=.27+.75*(y/116)+.39*r()
  for(let j=0;j<47;j++){
   const angle=j*2.4,u=x+cos(angle)*Math.sqrt(r())*13,v=y+sin(angle)*Math.sqrt(r())*13
   const light=shade*(.57+r()*.46+(v-y)*.016)
   for(let k=0;k<5;k++){
    const ix=Math.floor(u+k*.27*cos(angle)),iy=Math.floor(v+k*.74)
    if(ix<0||iy<0||ix>=n||iy>=n)continue
    const index=(ix+n*iy)*4,b=Math.min(255,Math.floor(191*light)+k*4)
    bytes[index]=b
    bytes[index+1]=b
    bytes[index+2]=b
    bytes[index+3]=255
   }
  }
 }
 const map=new T.DataTexture(bytes,n,n)
 map.colorSpace=T.SRGBColorSpace
 map.magFilter=T.LinearFilter
 map.minFilter=T.LinearMipmapLinearFilter
 map.generateMipmaps=true;map.needsUpdate=true
 return map
}

function karsts(texture:T.Texture){
 const random=dice(637)
 const cliff=new GateBatch(),foliage=new GateBatch()
 const stone=new T.IcosahedronGeometry(1,1),pos=stone.attributes.position
 for(let i=0;i<pos.count;i++){
  const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i)
  const r=1+.19*sin(9*x+7*z+y)+.12*cos(6*z+7*x-3*y)
  pos.setXYZ(i,x*r+.19*y,Math.sign(y)*Math.pow(Math.abs(y),.69)*(.91+r*.09),z*r)
 }
 stone.computeVertexNormals()
 const q=new T.Quaternion(),up=new T.Vector3(0,1,0)
 const leafPlane=new T.PlaneGeometry(),turn=new T.Euler(),rng=dice(131)
 const bough=(color:number,x:number,y:number,z:number,r:number,glade=false)=>{
  for(let i=0;i<(glade?3:2);i++){
   q.setFromEuler(turn.set(-.42-rng()*.52,(i-1)*.57+rng()*.44-.22,rng()*.55-.27,'YXZ'))
   foliage.put(leafPlane,color,x,y,z,r*3.21,r*2.08,r,q,1.2+rng()*.85)
  }
 }
 function crag(x:number,z:number,h:number,w:number,trees=true){
  const angle=random()*6.28
  cliff.put(stone,0x696a6c,x,seaLevel+h*.19,z,w,h*.821,w*.78,q.setFromAxisAngle(up,angle),.61+random()*.5)
  if(!trees||h<1.2)return
  const top=seaLevel+.91*h
  for(let i=0;i<6;i++){
   const a=i*2.4,d=Math.min(.52*i,.57*w),r=w*(.22+random()*.24)
   const u=x+d*cos(a),v=z+d*sin(a),y=top-d*.53
   const leaf=i%3?0x4c7552:0x768454
   bough(leaf,u,y,v,r*1.12,true)
   if(i>2||w<1.3)continue
   const stem=new T.Vector3(u,y,v),tip=new T.Vector3(u+r*.23,y+r*1.79,v)
   cliff.span(0x29201d,stem,tip,.048,.048)
   for(let j=0;j<6;j++){
    const t=j/5,b=j*2.4+a,l=(1-t)*r*.63
    bough(j%2?0x537852:0x738358,tip.x+l*cos(b),tip.y-l,tip.z+l*sin(b),.193*r+l*.77)
   }
  }
 }
 for(const s of [-1,1]){
  // Stagger the outcrops along the abutments and leave both approaches
  // unobstructed. Low clumps of pines soften the outer corners.
  for(let i=0;i<10;i++){
   const x=s*(12.64+i*.91),z=4.73+random()*2.02
   crag(x,z,2.66+random()*3.24,1.32+random()*.8)
   crag(x,z+2.56,1.77+random()*1.95,1.52+random()*.95)
   crag(x,-z,3.12+random()*1.9,1.49+random()*.92)
  }
  for(let i=0;i<12;i++)crag(s*(21+random()*1.81),i-5,3+random()*3.1,1.57+random()*1.18)
 }
 const islands=[[-20,-19,13,5],[-12,-14,5,1.76],[-8,-34,9,3],[23,-21,14,6],[30,-8,13,6],[51,-24,18,12],[17,-52,16,9],[-40,-52,25,13],[-41,-16,19,10],[-26,13,9,5],[32,11,9,4]]
 for(const [x,z,h,w] of islands){
  for(let i=0;i<8;i++){
   const a=i*2.4,d=Math.sqrt(i/8)
   crag(x+w*cos(a)*d,z+w*sin(a)*d,h*(1-d*.79)*(.63+random()*.44),w*(.24+random()*.3))
  }
 }
 const rocks=cliff.mesh(new T.MeshStandardMaterial({vertexColors:true})) as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>
 weatherStone(rocks,texture,3.49)
 rocks.material.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 rock;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n rock=position;')
  s.fragmentShader='varying vec3 rock;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec2 uvRock=vec2(rock.x+rock.z*.78-rock.y*.41,rock.y+rock.z*.16);
   float bands=texture2D(map,uvRock*vec2(.26,.14)).g+texture2D(map,uvRock*vec2(1.1,.23)).r;
   float moss=smoothstep(1.13,1.49,bands);
   diffuseColor.rgb*=mix(vec3(.63),vec3(.47,.83,.27),moss)*pow(max(.09,bands),1.83);
   diffuseColor.rgb*=.31+.69*smoothstep(-8.61,-6.7,rock.y);
   diffuseColor.rgb+=.17*(1.-smoothstep(.0,.24,abs(rock.y+8.51)));
  `)
 }
 const trees=foliage.mesh(new T.MeshLambertMaterial({vertexColors:true,map:pineBough(),alphaTest:.31,side:T.DoubleSide})) as T.Mesh<T.BufferGeometry,T.MeshLambertMaterial>
 rocks.name='Limestone abutments'
 trees.name='Hillside pines'
 rocks.receiveShadow=trees.receiveShadow=true
 return {rocks,trees}
}

export function bastionWorld(scene:T.Scene,dusk=false){
 const granite=new T.TextureLoader().load(import.meta.env.BASE_URL+'granite.webp')
 granite.anisotropy=4
 granite.wrapS=granite.wrapT=T.MirroredRepeatWrapping
 const wall=bastionWall(granite,dusk?1:2),land=karsts(granite)
 const crests=trainingCrests()
 crests.root.position.set(0,1.57,4.19)
 crests.root.scale.setScalar(1.86)
 wall.root.add(crests.root)
 if(dusk){
  wall.root.position.z=11.75
  wall.root.scale.set(.66,.58,.43)
 }
 const fog=new T.Fog(0xbfcde0,48,139)
 scene.fog=fog
 const horizon=new T.Color(0xbfcde0)
 scene.background=horizon
 scene.environmentIntensity=.29
 const sun=new T.DirectionalLight(0xffd199,4.55)
 sun.position.set(-27,42,-24)
 sun.castShadow=true
 sun.name='Pass sunset'
 Object.assign(sun.shadow.camera,{left:-23,right:23,top:23,bottom:-23,near:10,far:94})
 sun.shadow.camera.updateProjectionMatrix()
 const resolution=typeof window!=='undefined'&&Math.min(window.innerWidth,window.innerHeight)<540?1024:2048
 sun.shadow.mapSize.set(resolution,resolution)
 sun.shadow.bias=-.00032
 sun.shadow.normalBias=.034
 sun.shadow.autoUpdate=false
 const warm=new T.DirectionalLight(0xffc076,.85)
 warm.position.set(-.56,.32,1)
 const sky=new T.HemisphereLight(0xbbd3ff,0x63575c,.93)
 scene.add(sun,sun.target,sky,warm,wall.root,land.rocks,land.trees)
 const mist=seaMist()
 mist.group.position.y=seaLevel+1.61
 mist.group.scale.set(.87,.62,1)
 mist.group.traverse(o=>o.layers.set(0))
 const sea=bastionSea(granite)
 sea.mesh.position.y=seaLevel
 scene.add(mist.group,sea.mesh)
 const fleet=gateShip(),boats=[fleet.root,fleet.root.clone(),fleet.root.clone()]
 // Only the nearest ship needs its fine brass railings and lamps at this distance.
 for(const far of boats.slice(1))for(const part of far.children){
  if(part.name==='Brass railings'||part.name==='Gallery and lamps')part.visible=false
 }
 // Negative X leads towards the closer wing in the elevated camp view.
 const routes=[[-5.47,-17.34,.552,-.41],[5.38,-31.56,.482,.37],[1.86,-41.31,.461,-.35]]
 scene.add(...boats)
 let region:Campaign|undefined
 const refresh=()=>{sun.shadow.needsUpdate=true}
 return {refresh,wall:wall.root,granite,update(t:number,quiet:boolean,zone:Campaign='coast',ranks?:Training){
  crests.update(ranks)
  if(zone!==region){
   region=zone
   refresh()
   const style=regions[zone]
   sky.color.setHex(style.sky)
   sun.color.setHex(style.sun)
   sun.intensity=style.light
   fog.color.setHex(style.fog)
   fog.near=zone==='heaven'?39:48
   fog.far=zone==='abyss'?120:zone==='heaven'?86:139
   if(dusk){
    sky.color.lerp(new T.Color(0x93baff),.45)
    sun.color.lerp(new T.Color(0xaabbff),.64)
    sun.intensity*=.76
    warm.intensity=.83
    land.rocks.material.roughness=.81
    scene.environmentIntensity=.22
    fog.color.lerp(new T.Color(0x435283),.81)
    fog.near=40;fog.far=124
   }
   horizon.copy(fog.color)
   wall.roof.color.setHex(style.roof)
   land.rocks.material.color.setHex(style.rock)
   land.trees.material.color.setHex(style.tree)
   land.trees.visible=zone!=='abyss'
   mist.group.visible=zone!=='abyss'
   for(const boat of boats)boat.visible=zone==='coast'
  }
  const time=quiet?0:t
  wall.update(time)
  mist.update(time)
  if(zone==='coast'){
   fleet.update(time)
   for(let i=0;i<boats.length;i++){
    const [x,z,size,yaw]=routes[i],boat=boats[i],phase=time*.86+i*2.25
    boat.position.set(x+2.1*sin(time*.091+i),seaLevel+.061*sin(phase),z+.56*cos(.12*time+i))
    boat.rotation.set(.028*sin(phase+.44),yaw+.068*cos(time*.129+i),.025*cos(phase*1.12))
    boat.scale.setScalar(size)
   }
  }
  sea.update(time,zone,boats,horizon)
 }}
}

export function disposeBastionScene(scene:T.Scene,environment:T.Texture){
 const resources=new Set<T.Material|T.BufferGeometry|T.Texture>()
 scene.traverse(m=>{
  if(m instanceof T.DirectionalLight)m.shadow.dispose()
  if(m instanceof T.InstancedMesh)m.dispose()
  if(m instanceof T.Mesh||m instanceof T.Sprite||m instanceof T.Points){
   if(!(m instanceof T.Sprite))resources.add(m.geometry)
   for(const mat of Array.isArray(m.material)?m.material:[m.material]){
    resources.add(mat)
    for(const v of Object.values(mat))if(v instanceof T.Texture&&v!==environment)resources.add(v)
   }
  }
 })
 resources.forEach(r=>r.dispose())
}
