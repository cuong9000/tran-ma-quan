import * as T from 'three'
import {Forge,type Point,ember,cyan} from './meshForge'

// All surfaces keep the index, normals and UV layout expected by Forge.
// A cross-section specifies x, y, z, half-width and depth.
export type Rib = [number,number,number,number,number]
type Path = [number,number,number,number][]

function shell(f:Forge,points:number[],n:number,color:number,layer?:number){
 const mesh=new T.BufferGeometry(),indices:number[]=[],uv:number[]=[]
 const rows=points.length/(3*n)
 for(let j=0;j<rows;j++)for(let i=0;i<n;i++){
  uv.push(i/n,j/(rows-1))
  if(j===0)continue
  const a=(j-1)*n+i,b=(j-1)*n+(i+1)%n
  indices.push(a,b,b+n,a,b+n,a+n)
 }
 // Close both ends, including the hem of the tunic.
 const end=(rows-1)*n
 for(let i=2;i<n;i++)indices.push(0,i,i-1,end,end+i-1,end+i)
 mesh.setIndex(indices)
 mesh.setAttribute('position',new T.Float32BufferAttribute(points,3))
 mesh.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 mesh.computeVertexNormals()
 f.add(mesh,color,layer)
 // Store cavity shadows and worn ridges on the opaque plates. Leave the
 // independent emissive mask and exposed weak point at their authored tint.
 if(layer||(layer===undefined&&(color===ember||color===cyan)))return
 const dye=mesh.getAttribute('color')
 for(let i=0;i<dye.count;i++){
  const t=Math.floor(i/n)/(rows-1),column=i%n
  const light=n===4?(column===1?1.36:column===3?.47:.76):
   (.7+.32*t+.13*Math.cos(column*Math.PI*2/n))
  dye.setXYZ(i,dye.getX(i)*light,dye.getY(i)*light,dye.getZ(i)*light)
 }
}

// Sculpt an asymmetric limb/garment in horizontal sections from bottom to top.
export function loft(f:Forge,color:number,ribs:Rib[],n=10){
 const points:number[]=[]
 for(const [x,y,z,w,d] of ribs)for(let i=0;i<n;i++){
  const a=i*Math.PI*2/n
  points.push(x+w*Math.sin(a),y,z+d*Math.cos(a))
 }
 shell(f,points,n,color)
}

// A swept blade has a central raised ridge, a rolled edge and a closed back.
// XY tangents keep edges perpendicular even on hooked crowns and curved axes.
export function blade(f:Forge,c:number,depth:number,path:Path,layer?:number){
 const points:number[]=[]
 for(let i=0;i<path.length;i++){
  const l=path[Math.max(0,i-1)],r=path[Math.min(path.length-1,i+1)]
  const [x,y,z,w]=path[i],dx=r[0]-l[0],dy=r[1]-l[1]
  const k=w/Math.max(.001,Math.hypot(dx,dy))
  const d=Math.min(w*1.4,depth)
  points.push(x-k*dy,y+k*dx,z, x,y,z+d, x+k*dy,y-k*dx,z, x,y,z-d*.64)
 }
 shell(f,points,4,c,layer)
}

// Sigils and gems with a chiseled perimeter and an inset, faceted apex.
export function stone(f:Forge,p:Point,w:number,h:number,d:number,c:number,layer?:number,n=6){
 const g=new T.SphereGeometry(1,n,4).rotateX(Math.PI*.5).scale(w,h,d)
 f.add(g.translate(...p),c,layer)
}
