import * as T from 'three'
import {sites,relief,onApproach} from './atlasLand'

import {atlasCamera} from './atlasCamera'
import {atlasMonument} from './atlasMonuments'
import {atlasWeather} from './atlasWeather'
import {atlasFleet} from './atlasFleet'
import {disposeBastionScene,pineBough} from './bastionWorld'

const pi=Math.PI,turn=pi*2
const ivory=0xffe8ac
const {sin,cos,hypot,max}=Math

export function createAtlas(environment:T.Texture){
 let seed=586
 function rand(){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  return seed/4294967296
 }
 const scene=new T.Scene(),flight=atlasCamera()
 const {camera,pose,focus}=flight
 const fog=new T.Fog(0x92c1d9,60,100)
 const sky=[0x9fbbcb,0x71abca,0x64568f,0xebd5ae,0x9f5063].map(c=>new T.Color(c))
 const horizon=fog.color.clone()
 scene.fog=fog;scene.background=fog.color
 scene.environment=environment
 scene.environmentIntensity=.43
 const sun=new T.DirectionalLight(0xffe4bc,2.35),rim=new T.DirectionalLight(0xb3edff,1.25)
 sun.position.set(-7,10,5);rim.position.set(2,3,-4)
 scene.add(new T.HemisphereLight(0xffedce,0x84769a,.78),sun,rim)
 const {ground,clock,sample,map,shade,haze,fogRange}=relief(rand)
 const island=new T.Group()
 scene.add(island);island.add(ground)
 const spray=new T.PlaneGeometry(),arrow=new T.ConeGeometry(1,1,6),gem=new T.OctahedronGeometry(1),
       bough=new T.IcosahedronGeometry(1)
 const leaf=new T.MeshLambertMaterial({map:pineBough(),alphaTest:.24,side:T.DoubleSide}),
       light=new T.MeshBasicMaterial({toneMapped:false}),
       bark=new T.MeshLambertMaterial()
 const shapes:T.BufferGeometry[]=[spray,arrow,gem,bough]
 const materials:T.Material[]=[leaf,light,bark]
 // Hold one batch per shape and material. Transform the whole local assembly
 // when fitting the chart rather than stretching the monuments with the coast.
 const batches=new Map<number,{geo:T.BufferGeometry,mat:T.Material,items:[T.Matrix4,number][]}>()
 const local=new T.Object3D(),color=new T.Color()
 function put(geo:T.BufferGeometry,c:number,x:number,y:number,z:number,w:number,h:number,d:number,ry=0,rz=0,mat:T.Material=bark,rx=0){
  const key=shapes.indexOf(geo)*10+materials.indexOf(mat)
  let bin=batches.get(key)
  if(!bin){bin={geo,mat,items:[]};batches.set(key,bin)}
  local.position.set(x,y,z);local.scale.set(w,h,d)
  local.rotation.set(rx,ry,rz);local.updateMatrix()
  bin.items.push([local.matrix.clone(),c])
 }
 function bake(parent:T.Group){
  for(const {geo,mat,items} of batches.values()){
   const m=new T.InstancedMesh(geo,mat,items.length)
   items.forEach(([matrix,c],i)=>{m.setMatrixAt(i,matrix);m.setColorAt(i,color.setHex(c))})
   parent.add(m)
  }
  batches.clear()
 }
 function pine(x:number,y:number,z:number,s:number,a:number,b:number){
  shade(x+s*.21,z-s*.08,s*.93,s*.66,.92)
  put(arrow,0x492c27,x,y+s*.32,z,s*.11,s*.98,s*.11,0,0,bark)
  // Overlapping textured sprays tilted towards both camera elevations.
  const tall=s>.42&&rand()<.58
  const layers=tall?4:3
  for(let j=0;j<layers;j++){
   const w=s*(tall?1.38-j*.245:1.2-j*.15)
   const dx=tall?0:sin(5*j)*s*.21
   const cy=y+s*(.49+j*(tall?.235:.143))
   put(spray,j===0?a:b,x+dx,cy,z,w,.76*w,1,.27*sin(j+s),.13*sin(j*23+s),leaf,-.58)
   put(spray,j===0?a:b,x+dx,cy,z,.91*w,.67*w,1,1.53+.8*sin(j*27),0,leaf,-.66)
  }
 }
 for(let i=0;i<3250;i++){
  const x=rand()*42-21,z=rand()*36-18,h=sample(x,z)
  if(h<-.28||onApproach(x,z)||sites.some(([a,b])=>hypot(a-x,b-z)<2.35))continue
  const ash=hypot(x-11,z-12)<8
  const spirits=hypot(x,z+10)<6
  if(h<.18||h>1.5||ash||rand()<.13){
   const r=.05+rand()**2*(h>1.2?.67:.39)
   const g=ash?0x352436:spirits?0x51375e:h>2.05?0x9db0c1:0x595766
   const k=ash?.56+rand()*2:.84+rand()*.5
   put(bough,g,x,h-r*.19,z,r*.89,r*k,r,rand(),rand()*.4,bark)
   shade(x+r*.2,z-r*.2,r*1.8,r*1.62,.67)
   if(ash&&rand()<.3)put(gem,0xff5822,x,h+.2,z,.095,.56,.09,1,.15,light)
  }else{
   const s=.17+rand()**2*.72
   const a=spirits?0x4d356c:0x205a50,b=spirits?0x9963bf:rand()<.11?0xf59437:rand()<.3?0x98b055:0x48a888
   pine(x,h-.11,z,s,a,b)
  }
 }
 const ships=atlasFleet(shade)
 island.add(ships.fleet)
 // The routes follow the surface, crossing water and mountain passes.
 const roads=[
  [sites[0],[-8.1,-4.2],[-5.2,-1.9],[-5,.1],sites[1]],
  [sites[1],[.7,2.3],[3.4,-2],[3.9,-5.3],sites[2]],
  [sites[2],[5.9,-7.4],[8.4,-4.7],sites[3]],
  [sites[3],[10,.8],[10.9,3.2],[12.3,5.9],sites[4]],
  [sites[1],[.68,8.58],[4.6,10],sites[4]]
 ].map(points=>{
  const path=new T.CatmullRomCurve3(points.map(([x,z])=>new T.Vector3(x,0,z)))
  const length=path.getLength()
  const stones=path.getSpacedPoints(Math.ceil(length/.52)).filter(({x,z})=>
   sites.every(([a,b])=>hypot(a-x,b-z)>2.45))
  for(const p of stones){
   p.y=max(0,sample(p.x,p.z))+.14
   put(gem,ivory,p.x,p.y,p.z,.11,.085,.115,0,0,light)
  }
  return new T.CatmullRomCurve3(stones)
 })
 // Carved ridges in the distance, behind the northern sea.
 for(let i=0;i<125;i++){
  const x=rand()*92-46,z=-21-rand()*21,h=2+rand()**2*9
  for(let j=0;j<4;j++){
   const w=.6+rand()*1.9
   put(bough,0x425571,x+j*.64,-1,z+rand(),w,h*(1-.19*j),w,rand(),rand()*.22,bark)
  }
 }
 bake(island)
 const markers=sites.map(([x,z],i)=>{
  const mount=new T.Group(),monument=atlasMonument(i),weather=atlasWeather(i)
  shade(x+.45,z-.23,3.3,2.7,1)
  mount.add(monument.root,weather.root)
  mount.position.set(x,.56,z)
  monument.root.rotation.y=[.17,-.22,.13,-.22,.12][i]
  scene.add(mount)
  return {mount,monument,weather}
 })

 const aura=new T.Group()
 scene.add(aura)
 const runes=new T.MeshBasicMaterial({color:0xffdd74,toneMapped:false,transparent:true,opacity:.94,depthWrite:false})
 for(const [inner,outer] of [[2.41,2.48],[2.81,2.85]]){
  const edge=new T.Mesh(new T.RingGeometry(inner,outer,72),runes)
  edge.rotation.x=-pi/2
  aura.add(edge)
 }
 for(let i=0;i<12;i++){
  const a=i*turn/12
  put(gem,ivory,2.66*cos(a),0,2.66*sin(a),.19,.09,.13,-a,0,light)
 }
 bake(aura)
 // Semi-transparent gold light well, feathered upwards to silhouette the
 // current destination. Use the same on-screen size as the compass below.
 const well=new T.CylinderGeometry(2.86,2.46,2.64,48,1,true)
 const wash=new T.ShaderMaterial({
  side:T.DoubleSide,depthWrite:false,transparent:true,blending:T.AdditiveBlending,
  uniforms:{clock,opacity:{value:1}},
  vertexShader:`
   varying vec2 v;
   void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
  `,
  fragmentShader:`
   uniform float clock,opacity;
   varying vec2 v;
   void main(){
    float bands=.5+.5*cos(v.x*201.06193+clock*1.5);
    float glow=pow(1.-v.y,2.)*(.19+.23*pow(bands,15.));
    gl_FragColor=vec4(1.,.64,.18,glow*opacity);
   }
  `
 })
 const halo=new T.Mesh(well,wash)
 halo.position.y=1.32
 aura.add(halo)
 const point=new T.PointLight(0xffac43,4.8,4.9)
 point.position.set(-1.78,2,1.65);aura.add(point)
 const tint=0x031328
 const shadow=new T.MeshBasicMaterial({color:tint,transparent:true,opacity:.27,depthWrite:false})
 const canvas=document.createElement('canvas');canvas.width=canvas.height=128
 const c=canvas.getContext('2d')!,gradient=c.createRadialGradient(64,64,0,64,64,64)
 gradient.addColorStop(0,'white');gradient.addColorStop(.42,'#ffffffb0');gradient.addColorStop(1,'#ffffff00')
 c.fillStyle=gradient;c.fillRect(0,0,128,128)
 shadow.map=new T.CanvasTexture(canvas)
 const pad=new T.PlaneGeometry(7.4,5.6).rotateX(-pi/2)
 for(const {mount:m} of markers){
  const contact=new T.Mesh(pad,shadow)
  contact.position.set(.42,.014,-.14);m.add(contact)
 }
 // Soft silver cloudbanks over the outer mountain ranges.
 const mist=new T.MeshBasicMaterial({map:shadow.map,color:0xc3e7f4,transparent:true,depthWrite:false,opacity:.25})
 const clouds=new T.InstancedMesh(pad,mist,72)
 const ranges=[[-19,-4],[-6,-14],[16,-12],[20,5],[-17,15],[-3,16]]
 for(let j=0;j<clouds.count;j++){
  const [x,z]=ranges[j%ranges.length],s=.32+rand()
  local.position.set(x+(rand()-.5)*8,4.05,z+(rand()-.5)*5)
  local.scale.set(1.16*s,1,.59*s);local.rotation.set(0,-.24,0)
  local.updateMatrix();clouds.setMatrixAt(j,local.matrix)
 }
 island.add(clouds)
 const beacons=roads.map(()=>{
  const material=new T.SpriteMaterial({map:shadow.map,color:0xffbc54,transparent:true,depthWrite:false,
   blending:T.AdditiveBlending,toneMapped:false})
  const sprite=new T.Sprite(material)
  sprite.scale.setScalar(1.18)
  island.add(sprite)
  return sprite
 })
 const pins=sites.map(()=>({x:0,y:0}))
 const pin=new T.Vector3()
 return {
  pins,reset:flight.reset,
  render(renderer:T.WebGLRenderer,width:number,height:number,frame:DOMRect,selected:number,close:boolean,
   time:number,dt:number,quiet:boolean,low:boolean,departure?:number){
   const arrived=flight.update(width,height,frame,selected,close,dt,quiet,departure)
   const {stretch,distance}=pose
   island.scale.z=stretch
   fog.near=distance-(1-pose.close)*2
   fog.far=distance+T.MathUtils.lerp(38,18,pose.close)
   fog.color.copy(horizon)
   for(let i=0;i<sites.length;i++){
    const [x,z]=sites[i],{mount,monument,weather}=markers[i]
    mount.position.z=z*stretch
    // Hide distant sprites behind the haze during the final approach.
    mount.visible=pose.close<.92||camera.position.distanceTo(mount.position)<fog.far
    if(mount.visible){
     monument.update(time,focus[i])
     weather.update(time,focus[i],low)
    }
    fog.color.lerp(sky[i],focus[i])
    pin.set(x,.56,z*stretch+2).project(camera)
    pins[i].x=(pin.x+1)*width/2-frame.left
    pins[i].y=(1-pin.y)*height/2-frame.top
   }
   fogRange.value.set(fog.near,fog.far)
   haze.value.copy(fog.color).convertLinearToSRGB()
   aura.position.copy(markers[selected].mount.position)
   aura.position.y=.78
   aura.rotation.y=time*.23
   aura.visible=pose.close<.98
   point.intensity=4.8*(1-pose.close)
   clouds.position.x=sin(time*.087)*1.16
   clouds.position.z=cos(time*.113)*.54
   runes.opacity=(.84+.16*sin(time*2))*(1-pose.close)
   wash.uniforms.opacity.value=1-pose.close
   clock.value=time
   ships.update(time)
   for(let i=0;i<roads.length;i++){
    const beacon=beacons[i],t=(time*.095+i*.39)%1
    roads[i].getPoint(t,beacon.position)
    beacon.material.opacity=sin(t*pi)*(1-pose.close)
   }
   renderer.render(scene,camera)
   return arrived
  },
  dispose(){disposeBastionScene(scene,environment);map.dispose()}
 }
}
