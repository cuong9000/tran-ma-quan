import * as T from 'three'

// Smooth cross-sections along a joint chain. The last component, when present,
// controls depth independently of width (flattened silk, feathers, armour).
type Knot=[number,number,number,number,number?]
type Pattern='plain'|'scale'|'stripe'|'silk'|'plume'|'ring'
const tau=Math.PI*2
const interp=(a:number,b:number,c:number,d:number,t:number)=>
 b+.5*t*((c-a)+t*((2*a-5*b+4*c-d)+t*(3*(b-c)+d-a)))

// One draw for all changing silhouettes of the active guardian. Only the
// written range reaches the GPU. All paths share the original actor frame,
// captured before the effects switch k.space to world coordinates.
export function guardianSculpt(root:T.Group,space:T.Matrix4){
 const cap=10500,geo=new T.BufferGeometry()
 const attr=(n:number)=>new T.BufferAttribute(new Float32Array(cap*n),n).setUsage(T.DynamicDrawUsage)
 const pos=attr(3),normal=attr(3),color=attr(3),patternData=attr(3)
 const indices=new T.BufferAttribute(new Uint16Array(cap*6),1).setUsage(T.DynamicDrawUsage)
 geo.setAttribute('position',pos).setAttribute('normal',normal).setAttribute('color',color).setIndex(indices)
 geo.setAttribute('mantle',patternData)
 const material=new T.MeshStandardMaterial({vertexColors:true,metalness:.15,roughness:.39})
 material.onBeforeCompile=shader=>{
  // Stable surface coordinates follow the backbone as it bends. Mirror the
  // scale rows/stripes around the dorsal ridge, avoiding a UV seam.
  shader.vertexShader='attribute vec3 mantle; varying vec3 vMantle;\n'+shader.vertexShader.replace(
   '#include <begin_vertex>','#include <begin_vertex>\n vMantle=mantle;')
  shader.fragmentShader='varying vec3 vMantle;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   float garment=vMantle.z;
   if(garment>.5){
    float x=vMantle.x;
    float y=acos(clamp(vMantle.y,-1.,1.))*.31831;
    if(garment<1.5){
     float row=y*8.;
     float v=fract(row)-.5;
     float edge=fract(x*43.-v*v*1.54+floor(row)*.5);
     float aa=clamp(fwidth(x)*24.,.015,.29);
     float seam=smoothstep(.013,.092+aa,min(edge,1.-edge));
     float glint=smoothstep(.70-aa,.92,edge)*seam;
     diffuseColor.rgb*=.42+seam*(.34+.39*edge);
     diffuseColor.rgb+=vec3(.32,.36,.22)*glint*(1.-aa*3.);
    }else{
     float h=x*8.+.29*sin(y*7.+x*18.)+.4*y;
     float width=.105+.066*sin(32.*x)-.19*smoothstep(.47,.84,y);
     float stripe=1.-smoothstep(width,width+.042,abs(fract(h)-.5));
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.009,.017,.031),stripe);
    }
   }
  `).replace('#include <opaque_fragment>',`
   float edge=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
   outgoingLight+=diffuseColor.rgb*(.14+edge*edge*.84);
   #include <opaque_fragment>`)
 }
 const mesh=new T.Mesh(geo,material)
 mesh.name='guardian · mantle'
 mesh.frustumCulled=mesh.matrixAutoUpdate=false
 root.add(mesh)
 const here=new T.Vector3(),next=new T.Vector3(),prev=new T.Vector3()
 const dir=new T.Vector3(),side=new T.Vector3(),up=new T.Vector3(),n=new T.Vector3()
 const base=new T.Color(),end=new T.Color(),tint=new T.Color()
 let vertex=0,index=0,low=false
 function begin(){vertex=index=0}
 function detail(reduced:boolean){low=reduced}
 function path(hex:number,knots:Knot[],sides=10,pattern:Pattern='plain',tip=hex,steps=3){
  if(!vertex){mesh.matrix.copy(space);mesh.matrixWorldNeedsUpdate=true}
  if(low){sides=Math.max(4,Math.floor(sides*.7));steps=Math.max(1,steps-1)}
  const last=knots.length-1,count=steps*last
  if(vertex+(count+1)*sides>cap)throw Error('Guardian surface budget exceeded')
  base.setHex(hex);end.setHex(tip)
  const sample=(p:T.Vector3,i:number)=>{
   const j=Math.min(last-1,Math.floor(i/steps)),u=i/steps-j
   const a=knots[Math.max(j-1,0)],b=knots[j],c=knots[j+1],d=knots[Math.min(j+2,last)]
   return p.set(interp(a[0],b[0],c[0],d[0],u),interp(a[1],b[1],c[1],d[1],u),interp(a[2],b[2],c[2],d[2],u))
  }
  sample(prev,0);here.copy(prev)
  for(let i=0;i<=count;i++){
   const j=Math.min(last-1,Math.floor(i/steps)),u=i/steps-j,t=i/count
   const a=knots[Math.max(j-1,0)],b=knots[j],c=knots[j+1],d=knots[Math.min(j+2,last)]
   const r=Math.max(.001,interp(a[3],b[3],c[3],d[3],u))
   const depth=Math.max(.001,interp(a[4]??a[3],b[4]??b[3],c[4]??c[3],d[4]??d[3],u))
   sample(next,Math.min(i+1,count))
   dir.subVectors(next,prev)
   const length=Math.max(.001,dir.length())
   dir.multiplyScalar(1/length)
   if(!i)side.set(0,0,1)
   // Parallel transport avoids sudden twists at vertical bends.
   up.crossVectors(side,dir)
   if(up.lengthSq()<.00001)up.set(1,0,0)
   up.normalize()
   side.crossVectors(dir,up).normalize()
   const slope=(c[3]-b[3])*(i===0||i===count?1:2)/(steps*length)
   for(let l=0;l<sides;l++){
    const theta=l*tau/sides,co=Math.cos(theta),si=Math.sin(theta)
    let scale=1,shade=1
    tint.copy(base).lerp(end,t)
    patternData.setXYZ(vertex,pattern==='scale'?i/92:t,co,low?0:pattern==='scale'?1:pattern==='stripe'?2:0)
    if(pattern==='scale'){
     const offset=(i+Math.floor(l/2))%2
     scale=offset?1.038:.97
     shade=offset?1.19:.75
     if(co<-.46)tint.setHex(co<-.65?0xfce1a0:0xc38a35)
    }else if(pattern==='stripe'){
     const w=t*8+Math.abs(si)*.43+.26*Math.sin(14*t+co*3)
     if(low&&co>-.57&&w%1<.27+.12*co)tint.setHex(0x182439)
     shade=.94-.13*co
    }else if(pattern==='silk'){
     const pleat=Math.cos(6*theta+t*2.6)
     scale+=.086*pleat;shade=.91+.27*pleat
     if(i===count-1)tint.setHex(0xffcd69)
    }else if(pattern==='plume'){
     shade=1-.48*Math.abs(co)
     if(Math.abs(co)<.1)tint.lerp(end,.84)
    }else if(pattern==='ring'&&t*10%1>.53)tint.setHex(0x202b3b)
    const h=r*co*scale,v=depth*si*scale
    pos.setXYZ(vertex,here.x+h*up.x+v*side.x,here.y+h*up.y+v*side.y,here.z+h*up.z+v*side.z)
    n.copy(up).multiplyScalar(co).addScaledVector(side,si*r/depth).addScaledVector(dir,-slope).normalize()
    normal.setXYZ(vertex,n.x,n.y,n.z)
    color.setXYZ(vertex,tint.r*shade,tint.g*shade,tint.b*shade)
    if(i){
     const p=vertex-sides,q=l===sides-1?p-sides+1:p+1
     indices.setXYZ(index,p,q,vertex);indices.setXYZ(index+3,q,q+sides,vertex)
     index+=6
    }
    vertex++
   }
   prev.copy(here);here.copy(next)
  }
 }
 function finish(){
  geo.setDrawRange(0,index)
  mesh.visible=!!index
  if(!index)return
  for(const attr of [pos,normal,color,patternData,indices]){
   attr.clearUpdateRanges()
   attr.addUpdateRange(0,attr===indices?index:vertex*3)
   attr.needsUpdate=true
  }
 }
 function dispose(){mesh.removeFromParent();geo.dispose();material.dispose()}
 return {path,begin,detail,finish,dispose}
}
