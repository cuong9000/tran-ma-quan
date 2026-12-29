import * as T from 'three'

export type Pt=[number,number,number]
export type Section=[number,number,number,number,number?]
export const {sin,cos,PI}=Math,tau=2*PI
export const gold=0xffc15e, pale=0xffe9aa, copper=0xb15b25, bronze=0x78361a, wood=0x66321c, ebony=0x291c2c
export function local(p:Pt,angle:number,x=0,y=0,z=0):Pt{
 const a=cos(angle),b=sin(angle)
 return [x+p[0]*a+p[2]*b,y+p[1],z-p[0]*b+p[2]*a]
}
export function polar(rad:number,y:number,a:number):Pt{return [rad*sin(a),y,rad*cos(a)]}
export function attach(parent:T.Object3D,name:string,x=0,y=0,z=0){
 const obj=new T.Group()
 obj.name=name
 obj.position.set(x,y,z)
 parent.add(obj)
 return obj
}

// A single indexed surface per rigid part. Small relief ridges, inlays and painted
// highlights use the same vertex stream as their supports, even on the firing rig.
export class Finish{
 private xyz:number[]=[]
 private rgb:number[]=[]
 private indices:number[]=[]
 private color=new T.Color()
 private add(p:Pt,color:number,light:number){
  this.xyz.push(...p)
  const c=this.color.setHex(color)
  this.rgb.push(c.r*light,c.g*light,c.b*light)
 }
 tri(a:Pt,b:Pt,c:Pt,color:number,k=1,l=k,m=k){
  const j=this.xyz.length/3
  this.add(a,color,k);this.add(b,color,l);this.add(c,color,m)
  this.indices.push(j,j+1,j+2)
 }
 quad(a:Pt,b:Pt,c:Pt,d:Pt,color:number,k=1,l=k){
  const j=this.xyz.length/3
  this.add(a,color,k);this.add(b,color,k);this.add(c,color,l);this.add(d,color,l)
  this.indices.push(j,j+1,j+2,j,j+2,j+3)
 }
 // Hand-cut facets, with a warm edge at the upper rim of cast metal.
 drum(y:number,r:number,h:number,color:number,top=r,n=24,x=0,z=0){
  for(let i=0;i<n;i++){
   const a=tau*(i+.5)/n,b=tau*(i+1.5)/n
   const A=local([0,y, r],a,x,0,z),B=local([0,y,r],b,x,0,z)
   const C=local([0,y+h,top],b,x,0,z),D=local([0,y+h,top],a,x,0,z)
   this.quad(A,B,C,D,color,.66,1.14)
   this.tri([x,y+h,z],D,C,color,.97)
   this.tri([x,y,z],B,A,color,.5)
  }
 }
 rod(a:Pt,b:Pt,r:number,color:number,end=r,n=6){
  const u=new T.Vector3(...b).sub(new T.Vector3(...a)).normalize()
  const v=(Math.abs(u.y)>.95?new T.Vector3(1,0,0):new T.Vector3(0,1,0)).cross(u).normalize()
  const w=u.clone().cross(v)
  const at=(p:Pt,j:number,size:number):Pt=>{
   const a=j*tau/n,s=sin(a)*size,c=cos(a)*size
   return [p[0]+v.x*c+w.x*s,p[1]+v.y*c+w.y*s,p[2]+v.z*c+w.z*s]
  }
  for(let i=0;i<n;i++)this.quad(at(a,i,r),at(a,i+1,r),at(b,i+1,end),at(b,i,end),color)
 }
 line(pts:Pt[],r:number,color:number,n=5){
  for(let i=1;i<pts.length;i++)this.rod(pts[i-1],pts[i],r,color,r,n)
 }
 // Swept octagonal fillet. The first axis runs across the fluted face,
 // the second along the raised spine. Keep bevels visible at tactical scale.
 sweep(points:Section[],axis:Pt,color:number,bevel=color,flute=color){
  const dir=new T.Vector3(...axis).normalize()
  let last:Pt[]=[]
  for(let i=0;i<points.length;i++){
   const p=points[i],a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)]
   if(i===points.length-1&&p[3]<=.001){
    for(let j=0;j<8;j++)this.tri(last[j],last[(j+1)%8],[p[0],p[1],p[2]],j===1||j===5?bevel:color,1,1,1.36)
    break
   }
   const tangent=new T.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize()
   const depth=tangent.clone().cross(dir).normalize(),span=depth.clone().cross(tangent)
   const u=Math.max(.001,p[3]),v=Math.max(.001,p[4]??p[3]*.59)
   const ring:Pt[]=[]
   for(let j=0;j<8;j++){
    const c=cos(tau*j/8)*u,s=sin(tau*j/8)*v
    ring.push([p[0]+c*span.x+s*depth.x,p[1]+c*span.y+s*depth.y,p[2]+c*span.z+s*depth.z])
   }
   if(i)for(let j=0;j<8;j++){
    const k=(j+1)%8,light=.66+.57*i/(points.length-1)
    this.quad(last[j],last[k],ring[k],ring[j],j===1||j===5?bevel:j===0||j===4?flute:color,light*.86,light)
   }
   if(i===0||i===points.length-1){
    for(let j=0;j<8;j++)this.tri([p[0],p[1],p[2]],ring[j],ring[(j+1)%8],color)
   }
   last=ring
  }
 }
 arc(r:number,y:number,start:number,end:number,size:number,color:number,n=32){
  for(let i=0;i<n;i++){
   const a=start+(end-start)*i/n,b=start+(end-start)*(i+1)/n
   this.rod(polar(r,y,a),polar(r,y,b),size,color,size,5)
  }
 }
 // Double-ended garnet. Facets keep their color contrast in the unlit pass.
 jewel(x:number,y:number,z:number,r:number,h:number,color:number,n=6){
  for(let j=0;j<n;j++){
   const a=local([0,0,r],tau*j/n,x,y,z),b=local([0,0,r],tau*(j+1)/n,x,y,z)
   this.tri([x,y+h,z],a,b,color,1.62,j%2?.74:1,j%2?.61:1.22)
   this.tri([x,y-h,z],b,a,color,.23,.83,.43)
  }
 }
 mesh(parent:T.Object3D,name:string,lit=false,metal=.42){
  const g=new T.BufferGeometry()
  g.setIndex(this.indices)
  g.setAttribute('position',new T.Float32BufferAttribute(this.xyz,3))
  g.setAttribute('color',new T.Float32BufferAttribute(this.rgb,3))
  g.computeVertexNormals()
  const m=lit?new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false}):
    new T.MeshStandardMaterial({vertexColors:true,metalness:metal,roughness:.37,side:T.DoubleSide})
  const mesh=new T.Mesh(g,m)
  mesh.name=name;mesh.castShadow=mesh.receiveShadow=!lit
  parent.add(mesh)
  return mesh
 }
}
