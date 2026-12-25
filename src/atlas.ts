import * as T from 'three'
import {sites,relief} from './atlasLand'

const pi=Math.PI,turn=pi*2
const gold=0xffbd4a,red=0xbe301b,ink=0x17203b,rock=0x95867b,ivory=0xffe8ac
const jade=0x008c98,purple=0x5738a1,amber=0xffbb21
const {sin,cos,hypot,max,min}=Math

// A curved tile roof with upturned corners and a profiled gilded ridge.
function eaves(){
 const g=new T.PlaneGeometry(2,2,12,10).rotateX(-pi/2)
 const p=g.getAttribute('position')
 for(let i=0;i<p.count;i++){
  const a=p.getX(i),b=Math.abs(p.getZ(i))
  p.setY(i,(1-b)**2+.49*a**6*(.42+.7*b))
  p.setX(i,a*(.72+b*.28))
 }
 g.computeVertexNormals()
 return g
}

export function createAtlas(environment:T.Texture){
 let seed=586
 function rand(){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  return seed/4294967296
 }
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-20,20,12,-12,.1,130)
 scene.environment=environment
 scene.environmentIntensity=.31
 const sun=new T.DirectionalLight(0xffe4bc,1.89),rim=new T.DirectionalLight(0xb3edff,.92)
 sun.position.set(-7,10,5);rim.position.set(2,3,-4)
 scene.add(new T.HemisphereLight(0xffedce,0x84769a,.67),sun,rim)
 const {ground,clock,sample,map,shade}=relief(rand)
 const island=new T.Group()
 scene.add(island);island.add(ground)
 const tile=eaves(),box=new T.BoxGeometry(),crag=new T.DodecahedronGeometry(1),
       pillar=new T.CylinderGeometry(1,1,1,9),arrow=new T.ConeGeometry(1,1,6),gem=new T.OctahedronGeometry(1),
       bough=new T.IcosahedronGeometry(1),arch=new T.TorusGeometry(1,.085,6,32)
 const stone=new T.MeshStandardMaterial({roughness:.79}),
       metal=new T.MeshStandardMaterial({metalness:.52,roughness:.29}),
       light=new T.MeshBasicMaterial({toneMapped:false}),
       bark=new T.MeshLambertMaterial()
 const shapes:T.BufferGeometry[]=[tile,box,crag,pillar,arrow,gem,bough,arch]
 const materials:T.Material[]=[stone,metal,light,bark]
 // Hold one batch per shape and material. Transform the whole local assembly
 // when fitting the chart rather than stretching the monuments with the coast.
 const batches=new Map<number,{geo:T.BufferGeometry,mat:T.Material,items:[T.Matrix4,number][]}>()
 const local=new T.Object3D(),color=new T.Color()
 function put(geo:T.BufferGeometry,c:number,x:number,y:number,z:number,w:number,h:number,d:number,ry=0,rz=0,mat:T.Material=stone,rx=0){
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
  put(bough,a,x,y+s*.54,z,s*.51,s*.35,s*.45,s,0,bark)
  put(bough,b,x-s*.15,y+s*.81,z,s*.37,s*.27,s*.35,0,0,bark)
  if(s>.55)put(bough,b,x+s*.25,y+s*.62,z+.05,s*.32,s*.23,s*.25,0,0,bark)
 }
 for(let i=0;i<3250;i++){
  const x=rand()*42-21,z=rand()*36-18,h=sample(x,z)
  if(h<-.28||sites.some(([a,b])=>hypot(a-x,b-z)<2.13))continue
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
   const a=spirits?0x311c60:0x103a38,b=spirits?0x9120da:rand()<.11?0xe97215:rand()<.3?0x76962c:0x1a7762
   pine(x,h-.11,z,s,a,b)
  }
 }
 // Small red-sailed junks give the sea scale.
 for(const [x,z,s] of [[1.6,5,.8],[2.8,6.5,.49],[-.4,9,.61],[-13,10.6,.82],[6.8,-2,.53]]){
  const y=.21*s
  shade(x,z,s*1.32,s*.56,.98)
  put(bough,0x6c3218,x,y,z,s,s*.32,s*.46)
  put(box,0xa16329,x,y*1.76,z,s*1.53,.07,s*.67)
  put(box,0x412325,x,y*1.06,z+s*.42,s*1.62,.24*s,.14)
  for(const side of [-1,1])put(box,0x482725,x+side*s*.79,y*1.48,z,.51*s,.26*s,s*.56,0,side*.43)
  put(box,ink,x,y+s*.91,z,.074,s*1.75,.074)
  put(gem,red,x+.28*s,y+s*1.93,z,.35*s,.09*s,.07*s)
  for(let k=0;k<4;k++){
   put(box,0xbc2415,x,y+s*(.48+k*.31),z+.07,s*(1.09-.12*k),.32*s,.08,-.18)
   put(box,0x502118,x,y+s*(.34+k*.31),z+.07,s*(1.09-.12*k),.05,.11,-.18)
  }
 }
 // The route passes through the central anchorage and around each headland.
 for(const coords of [
  [[-4,5],[-5,.1],[-4,-3],[-7,-5],[-12,-6]],
  [[-4,5],[.7,2.3],[3.4,-2],[3.9,-5.3],[2,-9]],
  [[3.9,-5.3],[6,-4.9],[8,-3.6],[13,-4]],
  [[3.4,-2],[6,.4],[10,2.1],[12.3,5.9],[10,10]],
  [[-4,5],[.68,8.58],[4.6,10],[9,10]]
 ]){
  const line=new T.CatmullRomCurve3(coords.map(([x,z])=>new T.Vector3(x,0,z)))
  for(const {x,z} of line.getSpacedPoints(Math.ceil(line.getLength()/.43))){
   if(sample(x,z)<-.13)put(gem,ivory,x,.048,z,.084,.055,.11,0,0,light)
  }
 }
 bake(island)

 function pagoda(x:number,y:number,z:number,size:number,levels:number,roof:number){
  const w=size
  for(let i=0;i<levels;i++){
   const r=w*(1-i*.135)
   put(box,ink,x,y+r*.32,z,r*1.22,r*.72,r*.85)
   put(box,0x60170f,x,y+r*.31,z,r*1.2,r*.47,r*.91)
   for(let j=-2;j<=2;j++)put(box,j===0?ivory:amber,x+j*.23*r,y+.29*r,z+.464*r,r*.145,r*.30,.04,0,0,light)
   put(box,gold,x,y+.03,z,1.55*r,r*.08,1.08*r,0,0,metal)
   put(box,ink,x,y+.05,z+.59*r,1.44*r,.057*r,.085*r)
   put(box,0x421a14,x,y+.53*r,z,1.43*r,.12*r,r*1.03)
   for(let j=-3;j<=3;j++)put(box,red,x+j*.215*r,y+.14*r,z+.59*r,.049*r,.22*r,.048*r)
   for(const sign of [-1,1]){
    put(box,red,x+sign*.62*r,y+.30*r,z+.42*r,.095*r,.61*r,.115*r)
    put(box,gold,x+sign*.62*r,y+.13*r,z+.42*r,.12*r,.15*r,.14*r)
   }
   put(tile,gold,x,y+.57*r,z,r*1.055,.50*r,r*.79,0,0,metal)
   put(tile,roof,x,y+.615*r,z,r,.53*r,r*.73,0,0,metal)
   for(let j=-4;j<=4;j++){
    const a=j/4,b=.45*(a**6)
    put(box,j%4===0?gold:0x152038,x+.91*r*a,y+(.695+b)*r,z+.539*r,.039*r,.035*r,.46*r,0,0,metal,.32)
    put(box,j%4===0?gold:0x152038,x+.79*r*a,y+(.93+b*.67)*r,z+.17*r,.038*r,.032*r,.55*r,0,0,metal,.92)
   }
   put(box,gold,x,y+1.16*r,z,r*1.47,r*.09,r*.11,0,0,metal)
   for(const sign of [-1,1]){
    put(gem,gold,x+sign*.81*r,y+1.245*r,z,.085*r,.22*r,.10*r,0,-sign*.8,metal)
    put(gem,amber,x+sign*.80*r,y+.55*r,z+.52*r,.10*r,.17*r,.10*r,0,0,light)
   }
   y+=r
  }
  put(gem,gold,x,y+w*.32,z,.115*w,.41*w,.115*w,0,0,metal)
 }
 function flag(x:number,y:number,z:number,s:number){
  put(pillar,gold,x,y+s*.9,z,.037*s,s*1.85,.037*s)
  put(gem,gold,x,y+s*1.93,z,.105*s,s*.23,.105*s)
  put(box,red,x+s*.29,y+s*1.29,z,.61*s,.86*s,.08,-.22)
  put(gem,amber,x+s*.29,y+s*1.29,z+.061,.13*s,.3*s,.05,0,0,light)
 }
 const markers: T.Group[]=[]
 for(let i=0;i<5;i++){
  const [sx,sz]=sites[i]
  shade(sx+.62,sz-.39,3.33,2.19,1)
  shade(sx+1.02,sz-.41,2.64,1.83,.85)
  const mount=new T.Group()
  markers.push(mount);scene.add(mount)
  if(i===0||i===1){
   const w=i===1?2.2:1.84
   put(box,ink,0,.14,0,w*2,.60,1.51)
   put(box,rock,0,.41,0,w*2,.43,1.47)
   put(box,ivory,0,.68,0,w*2.08,.093,1.56)
   for(let j=-6;j<=6;j++)put(box,rock,j*w/7,.79,.67,.2,.23,.22)
   for(let j=0;j<5;j++)put(box,0xd5b281,0,.25-j*.08,.86+.12*j,1.22,.14,.35)
   put(box,ink,0,.41,.78,.74,.76,.10)
   put(box,red,0,.39,.86,.49,.59,.04)
   put(box,amber,0,.61,.89,.22,.19,.04,0,0,light)
   for(const d of [-1,1])for(let k=0;k<3;k++)put(box,ink,d*(.57+k*.29),.43,.75,.095,.15,.05)
   for(const d of [-1,1]){
    put(box,rock,d*w*.83,.30,0,.77,1.11,1.73)
    put(box,ivory,d*w*.83,.81,0,.85,.12,1.8)
    pagoda(d*w*.83,.86,.01,i===0?.90:.70,i===0?2:1,i===0?red:jade)
    flag(d*w*1.08,.48,.71,.86)
   }
   pagoda(0,.76,0,i===1?1.42:1,i===1?3:1,i===1?0x115786:0x176953)
   if(i===1)for(const d of [-1,1])pagoda(d*1.31,.45,-1.12,.76,2,jade)
  }
  if(i===2){
   // Spreading plum canopy framing a luminous, broken spirit gate.
   for(let j=0;j<9;j++){
    const a=turn*j/9,r=1.38+.57*rand(),x=r*cos(a),z=-.97+sin(a)*r*.64
    const y=.98+rand()*1.64
    put(pillar,0x39203f,x*.68,y*.44,z,.157,y*1.33,.15,0,-.25*x)
    for(let k=0;k<14;k++){
     const c=k<5?0x511760:k<12?0x982ed5:0xff99f5
     put(crag,c,x+(rand()-.5)*1.47,y+k*.077,z+(rand()-.5)*1.25,.49,.33,.48,rand()*turn)
    }
   }
   for(const r of [1.17,1.01])put(arch,r>1.1?gold:0x91faff,0,1.22,.95,r,r,r,0,0,r>1.1?metal:light)
   put(gem,0xb2ffff,0,1.22,.68,.30,.8,.32,0,0,light)
   for(const d of [-1,1])pagoda(d*1.35,.08,.79,.62,1,purple)
  }
  if(i===3){
   // Three floating terraces. The polished stone tapers below the court.
   for(const d of [-1,0,1]){
    const r=d?.76:1.27,x=d*1.86,y=d===0?1.55:d===1?2.36:1.16
    put(arrow,0x366473,x,y-.72*r,0,r,1.58*r,r,0,pi)
    put(pillar,ivory,x,y,0,r,.22,r)
    put(pillar,gold,x,y+.14,0,r*1.02,.095,r*1.02)
    pagoda(x,y+.20,0,r*.83,d?1:2,jade)
    for(let j=-3;j<=3;j++){
     const drop=y*.86-rand()*.39
     put(box,j%2?0x64bfc9:0xb6faff,x+j*.095*r,y-.5*drop,r*.987,.084*r,drop,.06,0,0,light)
     put(gem,0x72c8d9,x+j*.095*r,y-drop-.08,r*.987,.036,.11,.048,0,0,light)
    }
   }
  }
  if(i===4){
   for(let j=0;j<20;j++){
    const a=j/20*turn,x=1.82*cos(a),z=1.08*sin(a),h=1.88-z+rand()*.93
    put(gem,0x35202e,x,.29,z,.65,h,.61,a,-x*.18)
    put(gem,0xff450b,x,.29,z+.46,.13,h*.78,.11,a,-x*.18,light)
   }
   pagoda(0,.40,0,1.38,3,0x521527)
   for(let j=-1;j<=1;j++)put(gem,0xff8013,j*.48,1.1,1.18,.22,1.19,.18,0,-j*.29,light)
  }
  bake(mount)
 }

 const aura=new T.Group()
 scene.add(aura)
 const runes=new T.MeshBasicMaterial({color:0xffdd74,toneMapped:false,transparent:true,opacity:.94,depthWrite:false})
 for(const [inner,outer] of [[2.61,2.72],[3.09,3.14]]){
  const edge=new T.Mesh(new T.RingGeometry(inner,outer,72),runes)
  edge.rotation.x=-pi/2
  aura.add(edge)
 }
 for(let i=0;i<12;i++){
  const a=i*turn/12
  put(gem,ivory,2.89*cos(a),0,2.89*sin(a),.34,.10,.17,-a,0,light)
 }
 bake(aura)
 // Semi-transparent gold light well, feathered upwards to silhouette the
 // current destination. Use the same on-screen size as the compass below.
 const well=new T.CylinderGeometry(3.12,2.7,2.64,48,1,true)
 const wash=new T.ShaderMaterial({
  side:T.DoubleSide,depthWrite:false,transparent:true,blending:T.AdditiveBlending,
  uniforms:{clock},
  vertexShader:`
   varying vec2 v;
   void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
  `,
  fragmentShader:`
   uniform float clock;
   varying vec2 v;
   void main(){
    float bands=.5+.5*cos(v.x*201.06193+clock*1.5);
    float glow=pow(1.-v.y,2.)*(.19+.23*pow(bands,15.));
    gl_FragColor=vec4(1.,.64,.18,glow);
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
 for(const m of markers){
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
 const pins=sites.map(()=>({x:0,y:0}))
 const pin=new T.Vector3()
 return {
  pins,
  render(renderer:T.WebGLRenderer,width:number,height:number,selected:number,time:number){
   const aspect=width/height,span=40/aspect
   // For taller screens expand the distance between islands along the view.
   const depth=min(.75,max(.54,1/aspect))
   const stretch=span/(depth*32)
   island.scale.z=stretch
   camera.top=span*.5;camera.bottom=-camera.top
   camera.position.set(.64*sin(time*.18),depth*64,64*Math.sqrt(1-depth*depth))
   camera.lookAt(0,0,0);camera.updateProjectionMatrix();camera.updateMatrixWorld()
   for(const [i,[x,z]] of sites.entries()){
    const m=markers[i]
    m.position.set(x,.56,z*stretch)
    m.rotation.y=(i===1?-.32:.31)+sin(.32*time)*.025
    const k=min(1.23,max(.74,1.84/aspect))
    m.scale.setScalar(i===2?k*min(1,1.58/aspect):k)
    if(i===3)m.position.y+=.16*sin(time*1.25)
    pin.set(x,.56,z*stretch).project(camera)
    pins[i].x=(pin.x+1)/2
    pins[i].y=min(1-23/height,(1-pin.y)/2+max(.077,24/height))
   }
   aura.position.copy(markers[selected].position)
   aura.position.y=.81
   aura.scale.copy(markers[selected].scale)
   aura.rotation.y=time*.23
   clouds.position.x=sin(time*.087)*1.16
   clouds.position.z=cos(time*.113)*.54
   runes.opacity=.84+.16*sin(time*2)
   clock.value=time
   renderer.render(scene,camera)
  },
  dispose(){
   scene.traverse(obj=>{if(obj instanceof T.InstancedMesh)obj.dispose()})
   for(const shape of [...shapes,pad,well,ground.geometry])shape.dispose()
   for(const child of aura.children)if(child instanceof T.Mesh&&child.geometry instanceof T.RingGeometry)child.geometry.dispose()
   shadow.map?.dispose();map.dispose()
   for(const m of [...materials,runes,shadow,mist,wash,ground.material])m.dispose()
  }
 }
}
