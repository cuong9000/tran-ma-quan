import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import {displayDetails,finishPreview} from './forgeDetails'
import {celestialDais} from './celestialDais'

type Point = [number,number,number]
const gold=0xe79e32, pale=0xffdc82, bronze=0x834010, ink=0x121c2c
const enamels=[0x007a75,0xc44013,0x5b36a7], cores=[0x25ffea,0xff9638,0xc58cff]
const up=new T.Vector3(0,1,0)

// All ornaments use millimetres. Bake each upgrade once, in two material
// batches, so the rig can show the same fittings in battle and in the forge.
const metal=new T.MeshStandardMaterial({vertexColors:true,metalness:.63,roughness:.27})
const radiance=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false})
function fittings(weapon:number,rank:number){
 const groups:T.BufferGeometry[][]=[[],[]]
 const jade=enamels[weapon], light=cores[weapon]
 const vector=(p:Point)=>new T.Vector3(...p)
 function add(g:T.BufferGeometry,color:number){
  const tint=new T.Color(color)
  if(!g.index)g.setIndex(Array.from({length:g.attributes.position.count},(_,i)=>i))
  const rgb=new Float32Array(g.attributes.position.count*3)
  for(let i=0;i<rgb.length;i+=3)tint.toArray(rgb,i)
  g.setAttribute('color',new T.BufferAttribute(rgb,3))
  groups[Number(color===light||color===0xfffbdf)].push(g)
 }
 function rod(a:Point,b:Point,r:number,c:number,end=r){
  const x=vector(a),y=vector(b),d=y.clone().sub(x)
  const g=new T.CylinderGeometry(end,r,d.length(),8)
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(up,d.normalize()))
  add(g.translate(...x.lerp(y,.5).toArray()),c)
 }
 // Oval bezels and raised stones, inclined towards the player.
 function seal(p:Point,r:number,tilt=0){
  function place(geo:T.BufferGeometry,c:number,d:number){
   add(geo.translate(0,0,d).rotateX(tilt).translate(...p),c)
  }
  place(new T.SphereGeometry(r,16,8).scale(1,1,.55),bronze,0)
  place(new T.TorusGeometry(.83*r,.14*r,6,22),gold,r*.25)
  place(new T.TorusGeometry(.69*r,.054*r,5,22),pale,r*.36)
  place(new T.SphereGeometry(.67*r,10,5).scale(1,1,.65),jade,.33*r)
  place(new T.TorusGeometry(.51*r,.045*r,5,18),light,r*.61)
  place(new T.OctahedronGeometry(r*.49).scale(.62,1,.88),light,.62*r)
  place(new T.OctahedronGeometry(r*.15),0xfffbdf,r)
 }
 function line(points:Point[],r:number,c:number){
  const arc=new T.CatmullRomCurve3(points.map(vector))
  add(new T.TubeGeometry(arc,points.length*4,r,5),c)
 }
 // Each feather has two ridges of enamel, a gold spine and a luminous edge.
 function feather(a:Point,b:Point,c:Point,r:number,fire=false){
  const arc=new T.QuadraticBezierCurve3(vector(a),vector(b),vector(c))
  const flank=new T.Vector3().crossVectors(arc.getTangent(.5),new T.Vector3(0,0,1)).normalize()
  const path=(t:number,s:number,h:number):Point=>{
   const p=arc.getPoint(t),width=Math.sin((.15+.85*t)*Math.PI)*r
   p.addScaledVector(flank,width*s)
   p.z+=h*width
   return p.toArray()
  }
  const positions:number[]=[],indices:number[]=[]
  for(let i=0;i<=10;i++){
   const t=i*.1
   positions.push(...path(t,-1,0),...path(t,0,.58),...path(t,1,0),...path(t,0,-.53))
   if(!i)continue
   for(let j=0;j<4;j++){
    const n=(i-1)*4+j,m=(i-1)*4+(j+1)%4
    indices.push(n,m,n+4,m,m+4,n+4)
   }
  }
  const surface=new T.BufferGeometry()
  surface.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  surface.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(positions.length/3*2),2))
  surface.setIndex(indices)
  surface.computeVertexNormals()
  add(surface,fire?jade:gold)
  for(const [s,h,thickness,tint] of [[-1,0,.12,bronze],[1,0,.1,pale],[0,.59,.085,fire?light:pale]]){
   line([0,.23,.47,.73,1].map(t=>path(t,s,h)),r*thickness,tint)
  }
 }

 // Close the flat backs of the first-person models where they were cropped
 // outside the combat camera. These fittings belong only to the display rig.
 if(rank===1){
  const size=146,y=-295,z=-276,n=18
  for(let j=0;j<n;j++){
   const a=(j+.5)*2*Math.PI/n
   const tip=(r:number,d:number):Point=>[Math.sin(a)*r*size,y+Math.cos(a)*r*size,z+d]
   rod(tip(.73,0),tip(1.14,-12),size*.125,gold,size*.045)
  }
  for(const d of [-117,-51,-18])add(new T.TorusGeometry(160,10,6,40).translate(0,y,z+d),gold)
  for(const d of [-108,-59,-25])add(new T.TorusGeometry(159,5,6,40).translate(0,y,z+d),bronze)
  add(new T.TorusGeometry(126,5,6,40).translate(0,y,z),pale)
  seal([0,y,z],size*.82)
 }else for(const side of [-1,1]){
  const p=(x:number,y:number,z:number):Point=>[side*x,y,-z]
  if(weapon===0){
   if(rank===2){
    line([p(39,-122,330),p(40,-117,563),p(39,-118,956)],3,light)
    line([p(149,-159,802),p(247,-188,784),p(360,-173,763),p(487,-187,742)],5,gold)
    seal(p(223,-174,787),34,-.7)
   }else if(rank===3){
    feather(p(201,-205,791),p(260,-120,805),p(396,-112,856),32)
    feather(p(242,-184,782),p(330,-141,797),p(452,-151,809),21,true)
    seal(p(320,-166,771),26,-.6)
   }else if(rank===4){
    for(let i=0;i<3;i++){
     feather(p(372+i*43,-189,800),p(431+i*49,-78+i*8,845),p(544+i*46,-57+i*18,911),29,i===1)
    }
    line([p(288,-182,766),p(385,-222,738),p(457,-204,729),p(448,-178,732),p(421,-193,734)],6,gold)
    seal(p(386,-183,741),32,-.36)
   }else{
    feather(p(107,-174,883),p(169,-62,952),p(385,-59,1021),28,true)
    feather(p(132,-176,866),p(186,-80,936),p(292,-93,982),20)
    line([p(71,-161,514),p(85,-117,724),p(139,-96,942),p(268,-57,988),p(416,-66,960)],4,light)
    seal(p(125,-101,893),39,-.49)
    line([p(152,-167,787),p(201,-176,745),p(292,-205,718),p(363,-197,709),p(500,-169,704)],3,light)
   }
  }else if(weapon===1){
   if(rank===2){
    seal(p(154,-266,353),45,-.16)
    for(let j=0;j<4;j++){
     const a=(j+.5)*Math.PI/4
     const at=(r:number,d:number):Point=>p(r*Math.sin(a),r*Math.cos(a)-295,d)
     rod(at(156,421),at(161,282),17,gold,10)
     rod(at(171,409),at(172,297),6,light,4)
    }
    line([p(116,-217,302),p(150,-193,454),p(138,-175,640),p(121,-161,829)],13,gold)
    line([p(120,-214,302),p(153,-184,454),p(141,-166,640),p(124,-151,829)],5,light)
    seal(p(144,-188,461),37,-.68)
   }else if(rank===3){
    for(let j=0;j<3;j++){
     feather(p(133,-251,615+72*j),p(264,-195,528+72*j),p(261+32*j,-120,422+72*j),38,j===1)
    }
    seal(p(207,-183,527),34,-.37)
   }else if(rank===4){
    add(new T.TorusGeometry(206,12,8,40).translate(0,-295,-921-side*33),gold)
    add(new T.TorusGeometry(209,5,6,48).translate(0,-295,-928-side*33),light)
    for(let j=0;j<4;j++){
     const a=(j+.5)*Math.PI/4
     const at=(r:number,d:number)=>p(r*Math.sin(a),r*Math.cos(a)-295,d)
     rod(at(175,920),at(224,937),32,bronze,25)
     seal(at(209,869),25)
    }
    feather(p(180,-256,911),p(336,-185,946),p(305,-68,1067),38,true)
   }else{
    for(let i=0;i<4;i++){
     const a=(i+.5)*Math.PI/4
     const at=(r:number,d:number)=>p(r*Math.sin(a),r*Math.cos(a)-295,d)
     rod(at(146,1090),at(156,1304),31,gold,1)
     rod(at(172,1090),at(159,1295),10,light,1)
    }
    feather(p(98,-193,357),p(144,-74,476),p(246,-52,764),27,true)
    line([p(113,-191,326),p(144,-109,458),p(188,-77,644),p(276,-71,778)],5,light)
    seal(p(149,-114,516),28,-.69)
   }
  }else{
   // Local coordinates along the limb, then outwards away from the sight.
   const at=(u:number,v:number,z:number):Point=>[-184-side*(u*.615+v*.788),-202+side*(u*.788-v*.615),-z]
   if(rank===2){
    line([at(86,24,798),at(210,31,789),at(322,38,749),at(504,8,646)],5,light)
    seal(at(128,8,784),37)
   }else if(rank===3){
    feather(at(137,8,807),at(208,131,851),at(399,124,800),35,true)
    feather(at(129,4,779),at(179,98,812),at(301,97,805),25)
    seal(at(253,76,798),27)
   }else if(rank===4){
    for(let j=0;j<3;j++){
     feather(at(275+j*49,13,747),at(395+j*37,53,701),at(445+j*49,174-j*48,683),32,j===1)
    }
    seal(at(376,53,714),40)
   }else{
    feather(at(24,30,821),at(127,193,904),at(388,227,955),36,true)
    feather(at(89,57,846),at(158,169,879),at(358,179,910),24)
    line([at(95,59,802),at(202,174,848),at(374,174,798),at(516,95,728)],5,light)
    seal(at(171,140,840),33)
   }
  }
 }
 const result=new T.Group()
 if(weapon!==0)result.scale.setScalar(.001)
 groups.forEach((list,i)=>{
  if(!list.length)return
  result.add(new T.Mesh(mergeGeometries(list),i?radiance:metal))
  list.forEach(g=>g.dispose())
 })
 return result
}

// Gloves and arm guards are part of the first-person batches. Give only the
// showroom copies a separate index, leaving the original geometry untouched.
function showroom(model:T.Group,i:number){
 const copy=model.clone()
 copy.position.set(0,0,0)
 copy.rotation.set(0,0,0)
 copy.visible=true
 for(const mesh of copy.children){
  if(!(mesh instanceof T.Mesh)||i===1)continue
  if(i===0&&mesh.name==='grips'){mesh.visible=false;continue}
  if(i===0&&mesh.name!=='gilt')continue
  if(i===2&&!['body','metal'].includes(mesh.name))continue
  const geo=mesh.geometry as T.BufferGeometry
  const pos=geo.attributes.position
  const index=geo.index
  const vertex=(j:number)=>index?index.getX(j):j
  const keep:number[]=[]
  let lastTip=0
  if(i===2){
   // Both bow limbs end with a dragon finial before the arm batch starts.
   for(let j=0;j<pos.count;j++)if(pos.getY(j)>.135)lastTip=j
  }
  for(let j=0;j<(index?.count??pos.count);j+=3){
   const k=vertex(j),x=pos.getX(k),z=pos.getZ(k)
   if(i===0?(Math.abs(x)>77&&z>-510)||(Math.abs(x)>65&&z>-435):k>lastTip&&pos.getY(k)<.06)continue
   keep.push(k,vertex(j+1),vertex(j+2))
  }
  const cut=new T.BufferGeometry()
  for(const [key,value] of Object.entries(geo.attributes))cut.setAttribute(key,value)
  cut.setIndex(keep)
  mesh.geometry=cut
 }
 if(i===1)copy.add(fittings(i,1))
 finishPreview(copy,i)
 copy.add(displayDetails(i))
 if(i!==1){
  for(const s of [-1,1]){
   const base=i===0?new T.Vector3(0,-137,-309):new T.Vector3(-.134,-.158,-.375)
   const tip=i===0?new T.Vector3(s*521,-218,-687):new T.Vector3(-.184-.348*s,-.202+.446*s,-.66)
   const radius=i===0?4.2:.0026
   const line=new T.Mesh(new T.CylinderGeometry(radius,radius,base.distanceTo(tip),6),new T.MeshStandardMaterial(i===0?{color:0xd4a267,metalness:.38,roughness:.45}:{color:0xd6b5ff,emissive:0x873bfe}))
   line.position.lerpVectors(base,tip,.5)
   line.quaternion.setFromUnitVectors(up,tip.sub(base).normalize())
   copy.add(line)
  }
 }
 return copy
}

export type ForgeView={yaw:number,pitch:number,zoom:number,flash:number,dialTime?:number,region?:string}

// Keep a compact sample from the actual visible, indexed surface. The shared
// source buffers contain discarded vertices from the first-person gloves.
function silhouette(model:T.Group){
 model.updateWorldMatrix(false,true)
 const point=new T.Vector3(),occupied=new Set<number>(),out:number[]=[]
 model.traverseVisible(node=>{
  if(!(node instanceof T.Mesh))return
  const g=node.geometry as T.BufferGeometry
  const position=g.attributes.position
  for(let j=0;j<(g.index?.count??position.count);j++){
   point.fromBufferAttribute(position,g.index?g.index.getX(j):j).applyMatrix4(node.matrixWorld)
   const key=Math.round(point.x*125)+256*Math.round(point.y*125)+65536*Math.round(point.z*125)
   if(occupied.has(key))continue
   occupied.add(key)
   out.push(point.x,point.y,point.z)
  }
 })
 return new Float32Array(out)
}

function frame(camera:T.PerspectiveCamera,rotation:T.Matrix4,points:Float32Array,aspect:number,zoom:number,raised:boolean){
 let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity
 const m=rotation.elements
 for(let j=0;j<points.length;j+=3){
  const x=points[j],y=points[j+1],z=points[j+2]
  const d=camera.position.z-(x*m[2]+y*m[6]+z*m[10])
  const u=(x*m[0]+y*m[4]+z*m[8])/d,v=(x*m[1]+y*m[5]+z*m[9])/d
  x0=Math.min(x0,u);x1=Math.max(x1,u)
  y0=Math.min(y0,v);y1=Math.max(y1,v)
 }
 // Leave a consistent strip for the altar, including when a tall bow is rotated.
 // Tier thumbnails still fill their entire render target.
 const height=raised?Math.max((x1-x0)/(.87*aspect),(y1-y0)/.608)/zoom:
  Math.max((x1-x0)/aspect,y1-y0)*1.075/zoom
 const midX=(x0+x1)*.5,midY=(y0+y1)*.5-(raised?.166*height:0)
 // An off-axis frustum keeps the silhouette centered while rotating around
 // the true mechanical pivot. Framing remains stable on narrow phone screens.
 camera.projectionMatrix.makePerspective(
  (midX-height*aspect*.5)*camera.near,(midX+height*aspect*.5)*camera.near,
  (midY+height*.5)*camera.near,(midY-height*.5)*camera.near,camera.near,camera.far
 )
 camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
}

export function createForge(guns:T.Group[],environment:T.Texture){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(32,1,.05,12)
 camera.position.z=2.15
 scene.environment=environment
 scene.environmentIntensity=.39
 scene.environmentRotation.set(.13,-.36,.31)
 const rig=new T.Group()
 const plinthCamera=new T.OrthographicCamera(-1,1,1,-1,.1,30)
 plinthCamera.position.z=10
 let dais:ReturnType<typeof celestialDais>|undefined
 scene.add(rig,new T.HemisphereLight(0xfff2e2,0x6c91c3,.5))
 function light(c:number,k:number,x:number,y:number,z:number){
  const lamp=new T.DirectionalLight(c,k)
  lamp.position.set(x,y,z)
  scene.add(lamp)
  return lamp
 }
 const key=light(0xffe1b7,3.5,-3,5,2)
 light(0x5feaff,5,-1,1,-2.4)
 const bounce=light(0xff9d46,1.1,2,-1,1)
 // Snapshot the original hierarchy before combat adds animated drawstrings
 // or tier parts. Material detailing and buffers remain lazy until opened.
 const originals=guns.map(g=>g.clone())
 const previews:T.Group[]=[],outlines=new Map<number,Float32Array>()
 const base=new T.Euler(),orbit=new T.Quaternion()
 const views=[[.285,2.01,-.09],[.36,2.31,.05],[.68,.37,-2.25]]
 const parts=guns.map(()=>[] as {battle:T.Group,preview:T.Group}[])
 function prepare(i:number){
  if(previews[i])return
  const model=showroom(originals[i],i)
  const center=[[0,-.168,-.651],[0,-.295,-.745],[-.184,-.202,-.772]][i]
  model.position.set(-center[0],-center[1],-center[2])
  rig.add(model)
  previews[i]=model
 }
 function set(i:number,tier:number,mode:'battle'|'preview'){
  if(mode==='preview')prepare(i)
  for(let rank=2;rank<=5;rank++){
   let pair=parts[i][rank]
   if(!pair&&rank<=tier){
    const battle=fittings(i,rank)
    const preview=battle.clone()
    finishPreview(preview,i)
    battle.visible=preview.visible=false
    pair=parts[i][rank]={battle,preview}
   }
   if(!pair)continue
   const fitting=pair[mode]
   fitting.visible=rank<=tier
   if(fitting.visible&&!fitting.parent){
    const parent=mode==='preview'?previews[i]:guns[i]
    parent.add(fitting)
   }
  }
 }
 return {
  sync(tiers:number[]){tiers.forEach((tier,i)=>set(i,tier,'battle'))},
  dispose(){dais?.dispose()},
  render(renderer:T.WebGLRenderer,i:number,tier:number,time:number,aspect:number,view?:ForgeView){
   if(!Number.isFinite(aspect)||aspect<=0)return
   set(i,tier,'preview')
   previews.forEach((model,j)=>{model.visible=i===j})
   const id=i*10+tier
   let points=outlines.get(id)
   if(!points){
    rig.rotation.set(0,0,0)
    rig.updateMatrixWorld()
    points=silhouette(previews[i])
    outlines.set(id,points)
   }
   const [angle,yaw,roll]=views[i]
   const flash=T.MathUtils.clamp(view?.flash??0,0,1)
   const phase=Math.sin(time*.64)
   key.intensity=3.5+flash*2
   bounce.intensity=1.1+flash*8
   base.set(angle,yaw,roll,'XYZ')
   rig.quaternion.setFromEuler(base)
   const pitch=T.MathUtils.clamp(view?.pitch??0,-1.4,1.4)
   orbit.setFromEuler(base.set(pitch+.015*phase,(view?.yaw??0)+.09*phase,0,'XYZ'))
   rig.quaternion.premultiply(orbit)
   rig.updateMatrix()
   frame(camera,rig.matrix,points,aspect,T.MathUtils.clamp(view?.zoom??1,.6,2.2),!!view)
   if(!view){renderer.render(scene,camera);return}
   if(!dais){
    dais=celestialDais()
    dais.scene.environment=environment
    dais.scene.environmentIntensity=.48
   }
   // Orthographic altar and perspective weapon share a single transparent viewport.
   // The base stays level as the user rotates the weapon.
   const halfWidth=Math.max(1.19,aspect/1.19)
   const h=2*halfWidth/aspect
   plinthCamera.left=-halfWidth;plinthCamera.right=halfWidth
   plinthCamera.top=h*.79;plinthCamera.bottom=-h*.21
   plinthCamera.updateProjectionMatrix()
   dais.pose(view.dialTime??time,i,view.region??'coast',flash)
   const auto=renderer.autoClear
   try{
    renderer.autoClear=false
    renderer.clear()
    renderer.render(dais.scene,plinthCamera)
    renderer.clearDepth()
    renderer.render(scene,camera)
   }finally{renderer.autoClear=auto}
  }
 }
}
