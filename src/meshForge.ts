import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export type Point = [number, number, number]
export const iron=0x242338, edge=0x54536b, cloth=0xa61c31, gold=0xe2a74b, brass=0x91511d
export const wood=0x56252a, black=0x191321, jade=0x14717b, cyan=0x4bfaff, ember=0xff533e
const surface = new T.MeshStandardMaterial({vertexColors:true, roughness:.57, metalness:.19})
const metal = new T.MeshStandardMaterial({vertexColors:true, roughness:.31, metalness:.41})
export const gilt=0xffde8e, enamel=0x0c3040, teak=0x812f1a
const luminous = new T.MeshBasicMaterial({vertexColors:true})
export const cache = new Map<string,T.Group>()
const up = new T.Vector3(0,1,0)

// Bake each rigid model once. Only the vulnerable core needs an independent hit mesh.
export class Forge {
  // Repeated troop ornaments occupy only a few pixels. Keep the full
  // tessellation on weak points, weapons, bosses and broad silhouettes.
  constructor(private readonly troop=false){}
  parts: T.BufferGeometry[][] = [[],[],[],[]]
  weapon=false
  add(geo:T.BufferGeometry,color:number,layer=color===cyan||color===ember?1:0){
    if(this.weapon&&[gold,brass,gilt,iron,edge].includes(color))layer=3
    const rgb = new T.Color(color)
    const data = new Float32Array(geo.attributes.position.count*3)
    for(let i=0;i<data.length;i+=3) rgb.toArray(data,i)
    geo.setAttribute('color',new T.BufferAttribute(data,3))
    this.parts[layer].push(geo)
  }
  box(p:Point,size:Point,c:number,tilt=0,roll=0){
    this.add(new T.BoxGeometry(...size).rotateX(tilt).rotateZ(roll).translate(...p),c)
  }
  oval(p:Point,size:Point,c:number,layer?:number){
    const small=this.troop&&layer!==2&&Math.max(...size)<1.1
    this.add(new T.SphereGeometry(1,small?8:10,small?5:7).scale(...size).translate(...p),c,layer)
  }
  rod(a:Point,b:Point,r:number,c:number,end=r,n=8){
    const v = new T.Vector3(...b).sub(new T.Vector3(...a))
    const mid = new T.Vector3(...a).addScaledVector(v,.5)
    if(this.troop&&Math.max(r,end)<=.22)n=Math.min(n,6)
    const geo = new T.CylinderGeometry(end,r,v.length(),n)
    geo.applyQuaternion(new T.Quaternion().setFromUnitVectors(up,v.normalize()))
    this.add(geo.translate(mid.x,mid.y,mid.z),c)
  }
  curve(points:Point[],r:number,c:number,n=14){
    if(this.troop&&r<=.09)n=Math.min(n,Math.max(points.length*2,Math.ceil(n*.7)))
    this.add(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),n,r,5),c)
  }
  finish(key?:string){
    const model = new T.Group()
    this.parts.forEach((pieces,i)=>{
      if(!pieces.length)return
      const mesh=new T.Mesh(mergeGeometries(pieces),i===3?metal:i?luminous:surface)
      mesh.name=['body','energy','weak','metal'][i]
      model.add(mesh)
      pieces.forEach(g=>g.dispose())
    })
    if(key)cache.set(key,model)
    return model
  }
}

export function plume(f:Forge,root:Point,tip:Point,width:number,color:number){
  const a=new T.Vector3(...root),d=new T.Vector3(...tip).sub(a)
  const across=new T.Vector3(-d.z,0,d.x).normalize()
  const g=new T.SphereGeometry(1,8,8),pos=g.attributes.position
  for(let i=0;i<pos.count;i++){
    const t=(1-pos.getY(i))/2
    const v=a.clone().addScaledVector(d,t).addScaledVector(across,width*pos.getX(i)*(1.4-t))
    v.y+=width*(.3*pos.getZ(i)+.54*Math.sin(Math.PI*t))
    pos.setXYZ(i,v.x,v.y,v.z)
  }
  g.computeVertexNormals()
  f.add(g,color)
}
