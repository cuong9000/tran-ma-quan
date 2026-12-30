import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

export type Point=[number,number,number]
export const {sin,cos,PI}=Math
export const arc=PI*2
export const gold=0xd5913c,edge=0xffdc92,brass=0x864427,ink=0x192438,slate=0x586074,ash=0x888797,jade=0x138d8b
const up=new T.Vector3(0,1,0)

// One draw per articulated part. All cast metal, wood and stone share
// vertex pigments. Luminous insets use a separate unlit batch.
export function stationKit(){
 const root=new T.Group()
 const body=new T.MeshStandardMaterial({vertexColors:true,metalness:.44,roughness:.35})
 const glow=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false})
 let radiance:T.DataTexture|undefined
 const halos:T.SpriteMaterial[]=[]
 function halo(parent:T.Group,color:number,x:number,y:number,z:number,size:number){
  if(!radiance){
   const n=64,bytes=new Uint8Array(n*n*4).fill(255)
   for(let i=0;i<n*n;i++){
    const d=Math.hypot(i%n-31.5,Math.floor(i/n)-31.5)/32
    bytes[i*4+3]=255*Math.pow(Math.max(0,1-d),2.2)
   }
   radiance=new T.DataTexture(bytes,n,n)
   radiance.magFilter=radiance.minFilter=T.LinearFilter
   radiance.needsUpdate=true
  }
  const mat=new T.SpriteMaterial({map:radiance,color,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false})
  const sprite=new T.Sprite(mat)
  sprite.position.set(x,y,z);sprite.scale.set(size,size,1)
  parent.add(sprite);halos.push(mat)
  return sprite
 }
 const groups=new Map<T.Group,Map<T.Material,T.BufferGeometry[]>>()
 function group(name:string,x=0,y=0,z=0,parent=root){
  const o=new T.Group()
  o.name=name;o.position.set(x,y,z);parent.add(o)
  return o
 }
 const ranks=[1,2,3].map(i=>group('rank-'+i))
 function put(parent:T.Group,g:T.BufferGeometry,c:number,luminous=false,angle=0){
  if(angle)g.rotateY(angle)
  if(!g.index)g.setIndex(Array.from({length:g.attributes.position.count},(_,i)=>i))
  g.deleteAttribute('uv')
  const rgb=new T.Color(c),n=g.attributes.position.count
  const colors=new Float32Array(n*3)
  for(let i=0;i<n;i++)rgb.toArray(colors,i*3)
  g.setAttribute('color',new T.BufferAttribute(colors,3))
  if(!groups.has(parent))groups.set(parent,new Map())
  const mat=luminous?glow:body,list=groups.get(parent)!
  if(!list.has(mat))list.set(mat,[])
  list.get(mat)!.push(g)
 }
 function box(p:T.Group,c:number,x:number,y:number,z:number,w:number,h:number,d:number,a=0,roll=0,lit=false){
  put(p,new T.BoxGeometry(w,h,d).rotateZ(roll).translate(x,y,z),c,lit,a)
 }
 function drum(p:T.Group,c:number,y:number,r:number,h:number,t=r,n=16,lit=false){
  put(p,new T.CylinderGeometry(t,r,h,n,1,false,PI/n).translate(0,y,0),c,lit)
 }
 function rim(p:T.Group,c:number,y:number,r:number,w:number,lit=false){
  put(p,new T.TorusGeometry(r,w,5,48).rotateX(PI/2).translate(0,y,0),c,lit)
 }
 function orb(p:T.Group,c:number,x:number,y:number,z:number,r:number,lit=false,a=0){
  put(p,new T.SphereGeometry(r,10,6).translate(x,y,z),c,lit,a)
 }
 function rod(p:T.Group,c:number,from:Point,to:Point,w:number,end=w,lit=false,a=0,n=8){
  const q=new T.Vector3(...from),d=new T.Vector3(...to).sub(q)
  const g=new T.CylinderGeometry(end,w,d.length(),n)
  q.addScaledVector(d,.5)
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(up,d.normalize())).translate(q.x,q.y,q.z)
  put(p,g,c,lit,a)
 }
 function curve(p:T.Group,c:number,pts:Point[],r:number,lit=false,a=0,n=16){
  const line=new T.CatmullRomCurve3(pts.map(pt=>new T.Vector3(...pt)))
  put(p,new T.TubeGeometry(line,n,r,5),c,lit,a)
  return line
 }
 function bake(){
  for(const [node,batches] of groups)for(const [mat,pieces] of batches){
   const mesh=new T.Mesh(mergeGeometries(pieces),mat)
   // The bastion caches its sun map. Only fixed masonry and trim should
   // cast into it, never animated tools, planets, gems or luminous effects.
   mesh.receiveShadow=mat===body
   mesh.castShadow=mat===body&&(node===root||ranks.includes(node)||node.userData.fixed===true)
   node.add(mesh)
   for(const geo of pieces)geo.dispose()
  }
  groups.clear()
 }
 function dispose(){
  root.traverse(o=>{
   if(o instanceof T.Mesh)o.geometry.dispose()
   if(o instanceof T.InstancedMesh)o.dispose()
  })
  for(const mat of halos)mat.dispose()
  radiance?.dispose()
  body.dispose();glow.dispose();root.clear()
 }
 // Bronze courses on every station follow the same profile as the rampart.
 drum(root,ink,.063,2.36,.125,2.34,8)
 drum(root,gold,.143,2.34,.052,2.3,8)
 drum(root,slate,.201,2.3,.074,2.24,8)
 rim(root,brass,.24,2.02,.029)
 rim(root,edge,.246,1.97,.011)
 for(let j=0;j<8;j++){
  const a=arc*j/8
  box(root,gold,0,.142,2.16,.32,.17,.08,a)
  box(root,ink,0,.148,2.21,.11,.11,.04,a,PI/4)
  for(const k of [-1,1])box(root,brass,k*.64,.144,2.16,.078,.18,.052,a)
 }
 return {root,ranks,glow,group,put,box,drum,rim,orb,rod,curve,halo,bake,dispose}
}
export type Kit=ReturnType<typeof stationKit>
export type Motion=(time:number,demo:number,success:number,rank:number)=>void
export const smooth=(x:number,a:number,b:number)=>T.MathUtils.smoothstep(x,a,b)
export function sprinkle(kit:Kit,name:string,n:number){
 const geo=new T.OctahedronGeometry(1),rgb=new Float32Array(geo.attributes.position.count*3)
 geo.setAttribute('color',new T.BufferAttribute(rgb.fill(1),3))
 const sparks=new T.InstancedMesh(geo,kit.glow,n)
 sparks.frustumCulled=false;sparks.name=name
 sparks.instanceMatrix.setUsage(T.DynamicDrawUsage)
 kit.root.add(sparks)
 const matrix=new T.Matrix4(),color=new T.Color()
 return {
  point(i:number,c:number,x:number,y:number,z:number,w:number,h=w){
   sparks.setColorAt(i,color.setHex(c))
   sparks.setMatrixAt(i,matrix.makeScale(w,h,w).setPosition(x,y,z))
  },
  show(count:number){
   sparks.visible=count>0;sparks.count=count
   sparks.instanceMatrix.needsUpdate=true
   if(sparks.instanceColor)sparks.instanceColor.needsUpdate=true
  }
 }
}
