import * as T from 'three'

// The source stays intact for targeting, morph targets and the foreground.
// For distant rigid parts snap the vertices onto a small local grid. Reuse
// the original normals and vertex colours at seams, and omit collapsed faces.
export function simplifyRank(source:T.BufferGeometry,compact=false,small=false){
 const index=source.index
 if(!index||index.count<(small?360:2400)||source.morphAttributes.position)return source
 const pos=source.attributes.position
 if(!source.boundingBox)source.computeBoundingBox()
 const box=source.boundingBox!,extent=box.getSize(new T.Vector3())
 const step=Math.max(extent.x,extent.y,extent.z)/(small?7:compact?14:22)
 if(!(step>0))return source
 const bins=new Uint16Array(pos.count)
 const cells=new Map<number,{x:number,y:number,z:number,n:number}>()
 for(let i=0;i<pos.count;i++){
  const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i)
  const id=Math.round((x-box.min.x)/step)+32*Math.round((y-box.min.y)/step)+1024*Math.round((z-box.min.z)/step)
  bins[i]=id
  const prev=cells.get(id)
  if(prev){prev.x+=x;prev.y+=y;prev.z+=z;prev.n++}
  else cells.set(id,{x,y,z,n:1})
 }
 const faces:number[]=[]
 for(let i=0;i<index.count;i+=3){
  const a=index.getX(i),b=index.getX(i+1),c=index.getX(i+2)
  if(bins[a]!==bins[b]&&bins[a]!==bins[c]&&bins[b]!==bins[c])faces.push(a,b,c)
 }
 if(!faces.length||faces.length>index.count*.72)return source
 const reduced=new T.BufferGeometry()
 const ids=new Int32Array(pos.count).fill(-1),used:number[]=[]
 for(let i=0;i<faces.length;i++){
  const original=faces[i]
  if(ids[original]===-1){ids[original]=used.length;used.push(original)}
  faces[i]=ids[original]
 }
 for(const key of Object.keys(source.attributes)){
  const a=source.attributes[key],stride=a.itemSize
  const b=new T.Float32BufferAttribute(new Float32Array(stride*used.length),stride)
  for(let j=0;j<used.length;j++){
   const i=used[j]
   if(key==='position'){
    const v=cells.get(bins[i])!
    b.setXYZ(j,v.x/v.n,v.y/v.n,v.z/v.n)
   }else for(let k=0;k<stride;k++)b.setComponent(j,k,a.getComponent(i,k))
  }
  reduced.setAttribute(key,b)
 }
 reduced.setIndex(faces)
 return reduced
}

export function rankLod(compact=false,threshold=compact?65:40,small=false){
 const cache=new Map<T.BufferGeometry,T.BufferGeometry>()
 const distant=new WeakSet<T.Mesh>()
 return {
  select(mesh:T.Mesh,pixels:number){
   const geo=mesh.geometry
   if(mesh.name==='weak'||mesh.name==='energy'||mesh.morphTargetInfluences||
     !geo.index||geo.index.count<(small?360:2400))return geo
   if(pixels>threshold*(distant.has(mesh)?1.2:1)){
    distant.delete(mesh)
    return geo
   }
   distant.add(mesh)
   let low=cache.get(geo)
   if(!low){low=simplifyRank(geo,compact,small);cache.set(geo,low)}
   return low
  },
  dispose(alreadyReleased?:Set<T.BufferGeometry>){
   for(const [source,geometry] of cache)if(source!==geometry&&!alreadyReleased?.has(geometry))geometry.dispose()
   cache.clear()
  }
 }
}
