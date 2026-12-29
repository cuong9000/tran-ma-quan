import * as T from 'three'
import type {watchtower} from './watchtower'
import type {sentry} from './sentry'

type Post={tower?:ReturnType<typeof watchtower>,guard:ReturnType<typeof sentry>,active:boolean,pavilion:boolean}
type Update=(attrs:Record<string,T.BufferAttribute>)=>void

// One draw in low quality. Crews retain separate animated skeletons.
// Fixed timber, pennants and lanterns use one rigid bone per foundation.
export function compactPosts(posts:Post[]){
 const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.68,metalness:.15,side:T.DoubleSide})
 const mesh=new T.SkinnedMesh(new T.BufferGeometry(),material)
 mesh.name='compact-watchtowers'
 mesh.visible=mesh.frustumCulled=false
 const joints:T.Bone[]=[]
 const bindings=posts.map(post=>{
  const {tower,guard}=post
  const anchor=new T.Bone()
  tower?.root.add(anchor)
  const fixed=tower?joints.push(anchor)-1:-1,crew=joints.length
  joints.push(...guard.mesh.skeleton.bones)
  const guide=joints.indexOf(guard.inlay.parent as T.Bone)
  return {post,fixed,crew,guide,active:false,source:undefined as T.BufferGeometry|undefined}
 })
 mesh.bind(new T.Skeleton(joints,joints.map(()=>new T.Matrix4())),new T.Matrix4())

 const animate:Update[]=[]
 function rebuild(){
  animate.length=0
  const xyz:number[]=[],normals:number[]=[],rgb:number[]=[],ids:number[]=[],weights:number[]=[],faces:number[]=[]
  function append(geometry:T.BufferGeometry,bone:number,tint?:T.Color,indices?:number[]){
   const {position,normal,color,skinIndex}=geometry.attributes
   const base=xyz.length/3
   for(let i=0;i<position.count;i++){
    xyz.push(position.getX(i),position.getY(i),position.getZ(i))
    normals.push(normal.getX(i),normal.getY(i),normal.getZ(i))
    if(tint)rgb.push(tint.r,tint.g,tint.b)
    else rgb.push(color.getX(i),color.getY(i),color.getZ(i))
    ids.push(bone+(skinIndex?.getX(i)??0),0,0,0)
    weights.push(1,0,0,0)
   }
   if(indices)for(const i of indices)faces.push(base+i)
   else if(geometry.index)for(const i of geometry.index.array)faces.push(base+i)
   else for(let i=0;i<position.count;i++)faces.push(base+i)
   return base*3
  }
  for(const {post,fixed,crew,guide} of bindings){
   const {guard,tower}=post
   if(!post.active)continue
   if(tower&&post.pavilion){
    for(const part of tower.parts)append(part.geometry,fixed)
    const cloth=tower.flag.geometry
    const offset=append(cloth,fixed,tower.flag.material.color)
    animate.push(attrs=>{
     for(const name of ['position','normal']){
      const src=cloth.attributes[name].array,attr=attrs[name]
      attr.array.set(src,offset)
      attr.addUpdateRange(offset,src.length)
      attr.needsUpdate=true
     }
    })
   }
   append(guard.mesh.geometry,crew,undefined,guard.compact)
   if(guard.inlay.visible){
    const gem=guard.inlay
    const from=append(gem.geometry,guide,gem.material.color)
    const length=gem.geometry.attributes.position.count*3
    animate.push(({color})=>{
     for(let i=0;i<length;i+=3)gem.material.color.toArray(color.array,from+i)
     color.addUpdateRange(from,length)
     color.needsUpdate=true
    })
   }
  }
  const geo=new T.BufferGeometry()
  for(const [key,values] of Object.entries({position:xyz,normal:normals,color:rgb}))
   geo.setAttribute(key,new T.Float32BufferAttribute(values,3).setUsage(T.DynamicDrawUsage))
  geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(ids,4))
  geo.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
  geo.setIndex(faces)
  mesh.geometry.dispose()
  mesh.geometry=geo
 }

 return {mesh,
  update(low:boolean){
   mesh.visible=low
   let dirty=false
   for(const binding of bindings){
    const {active,pavilion,tower,guard}=binding.post
    guard.root.visible=active&&!low
    if(tower)tower.root.visible=pavilion&&!low
    // A single site can change tier or become a shrine independently.
    const source=pavilion?tower?.parts[0].geometry:undefined
    if(low&&(source!==binding.source||active!==binding.active)){
     binding.source=source
     binding.active=active
     dirty=true
    }
   }
   if(!low)return
   if(dirty)rebuild()
   const attrs=mesh.geometry.attributes as Record<string,T.BufferAttribute>
   attrs.position.clearUpdateRanges()
   attrs.normal.clearUpdateRanges()
   attrs.color.clearUpdateRanges()
   for(const draw of animate)draw(attrs)
  },
  dispose(){
   mesh.removeFromParent()
   mesh.geometry.dispose();mesh.skeleton.dispose();material.dispose()
  }
 }
}
