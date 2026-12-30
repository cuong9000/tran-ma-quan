import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// Bake trim and stone courses together. No canvas or per-part materials.
function relief(){
 const pieces:T.BufferGeometry[]=[]
 function put(g:T.BufferGeometry,tint:number,y:number,angle=0,r=0,tilt=0){
  const geo=g.index?g.toNonIndexed():g
  geo.deleteAttribute('uv')
  geo.rotateX(tilt).translate(0,y,r).rotateY(angle)
  const c=new T.Color(tint),colors=new Float32Array(geo.attributes.position.count*3)
  for(let i=0;i<colors.length;i+=3)c.toArray(colors,i)
  geo.setAttribute('color',new T.BufferAttribute(colors,3))
  pieces.push(geo)
  if(geo!==g)g.dispose()
 }
 function drum(radius:number,h:number,y:number,color:number,top=radius,n=8){
  put(new T.CylinderGeometry(top,radius,h,n,1,false,Math.PI/n),color,y)
 }
 function finish(metal=.3){
  const geometry=mergeGeometries(pieces)
  for(const p of pieces)p.dispose()
  pieces.length=0
  const mesh=new T.Mesh(geometry,new T.MeshStandardMaterial({vertexColors:true,metalness:metal,roughness:.49}))
  mesh.receiveShadow=mesh.castShadow=true
  return mesh
 }
 return {put,drum,finish}
}

const gold=0xeeb455,brass=0x8e4717,slate=0x616374

export function postFoundation(){
 const kit=relief()
 kit.drum(3,.16,.08,0x282733,2.99)
 kit.drum(2.99,.1,.21,brass,2.94)
 kit.drum(2.94,.044,.282,gold)
 kit.drum(2.86,.085,.331,0x624120,2.78)
 kit.drum(2.76,.075,.364,gold)
 kit.drum(2.58,.075,.368,slate)
 for(let i=0;i<8;i++){
  const a=i*Math.PI/4
  for(let j=-2;j<=2;j++)kit.put(new T.BoxGeometry(.395,.05,.062).translate(j*.408,0,0),j%2?gold:brass,.299,a,2.697)
  kit.put(new T.OctahedronGeometry(1).scale(.125,.069,.141),0xffce73,.404,a+Math.PI/8,2.69)
  kit.put(new T.BoxGeometry(1.71,.012,.025),0xe7c687,.413,a,2.14)
  kit.put(new T.BoxGeometry(.018,.008,2.28),0x383438,.406,a+Math.PI/8,1.16)
 }
 return kit.finish()
}
