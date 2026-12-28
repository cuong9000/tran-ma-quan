import * as T from 'three'

// Smooth cross-sections along a joint chain. The last component, when present,
// controls depth independently of width (flattened silk, feathers, armour).
type Knot=[number,number,number,number,number?]
type Pattern='plain'|'scale'|'stripe'|'leg'|'silk'|'plume'|'ring'|'feather'|'hide'|'scute'|'mane'|'gilt'|'ruff'|'vein'
const surfaceId:Record<Pattern,number>={
 plain:0,scale:1,stripe:2,feather:3,hide:4,scute:5,mane:6,leg:7,silk:8,gilt:9,ruff:10,ring:11,vein:12,plume:0
}
const tau=Math.PI*2
const interp=(a:number,b:number,c:number,d:number,t:number)=>
 b+.5*t*((c-a)+t*((2*a-5*b+4*c-d)+t*(3*(b-c)+d-a)))

// One draw for all changing silhouettes of the active guardian. Only the
// written range reaches the GPU. All paths share the original actor frame,
// captured before the effects switch k.space to world coordinates.
export function guardianSculpt(root:T.Group,space:T.Matrix4){
 const cap=18400,geo=new T.BufferGeometry()
 const attr=(n:number)=>new T.BufferAttribute(new Float32Array(cap*n),n).setUsage(T.DynamicDrawUsage)
 const pos=attr(3),normal=attr(3),color=attr(3),patternData=attr(3)
 const indices=new T.BufferAttribute(new Uint16Array(cap*6),1).setUsage(T.DynamicDrawUsage)
 geo.setAttribute('position',pos).setAttribute('normal',normal).setAttribute('color',color).setIndex(indices)
 geo.setAttribute('mantle',patternData)
 const material=new T.MeshStandardMaterial({vertexColors:true,metalness:.15,roughness:.49})
 const fur={value:null as T.Texture|null},ready={value:false}
 const awake={value:0},element={value:new T.Color()}
 const wounds={value:new T.Vector2()}
 let coat:T.Texture|undefined
 material.onBeforeCompile=shader=>{
  shader.uniforms.tigerCoat=fur
  shader.uniforms.coatReady=ready
  shader.uniforms.awake=awake
  shader.uniforms.wounds=wounds
  shader.uniforms.element=element
  // Stable surface coordinates follow the backbone as it bends. Mirror the
  // scale rows/stripes around the dorsal ridge, avoiding a UV seam.
  shader.vertexShader='attribute vec3 mantle; varying vec3 vMantle;\n'+shader.vertexShader.replace(
   '#include <begin_vertex>','#include <begin_vertex>\n vMantle=mantle;')
  shader.fragmentShader='uniform sampler2D tigerCoat; uniform bool coatReady; uniform float awake; uniform vec3 element; uniform vec2 wounds; varying vec3 vMantle;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   float garment=vMantle.z;
   float emission=0.,metal=0.,velvet=0.;
   if(garment>.5){
    float x=vMantle.x;
    float y=acos(clamp(vMantle.y,-1.,1.))*.31831;
    if(garment<1.5 || garment>3.5&&garment<4.5){
     float row=y*(garment<1.5?11.:8.);
     float v=fract(row)-.5;
     float period=garment<1.5?76.:47.;
     float edge=fract(x*period-v*v*1.66+floor(row)*.5);
     float aa=clamp(fwidth(x)*period,.02,.92);
     float seam=smoothstep(.014,.105+aa*.38,min(edge,1.-edge));
     float glint=smoothstep(.58-aa*.17,.91,edge)*seam;
     float cell=fract((floor(row)+floor(x*period-v*v*1.66+floor(row)*.5)*.754)*.318);
     float bevel=seam*(.14+.41*edge+.31*cell-.27*v*v);
     diffuseColor.rgb*=mix(.28+bevel,.69,aa);
     diffuseColor.rgb+=vec3(.046,.051,.056)*glint*(1.-aa);
     emission=glint*.39*(1.-aa)*(1.-smoothstep(.12,.54,aa));
     metal=.23;
    }else if(garment<2.5||garment>6.5&&garment<7.5){
     vec2 st=garment<2.5?vec2(x,1.-y):vec2(.17+x*.56,.62-.23*y);
     vec3 hair=coatReady?texture2D(tigerCoat,st).rgb:vec3(.79);
     if(garment>6.5)hair=mix(hair,vec3(.83),smoothstep(.62,.96,x));
     emission=smoothstep(.05,.28,hair.r)*(1.-smoothstep(.27,.48,hair.r));
     diffuseColor.rgb*=hair*1.17;
     velvet=1.;
    }else if(garment>11.5){
     emission=1.65;
     metal=.35;
    }else if(garment>9.5){
     float f=17.*y+.51*sin(6.*x+5.*y);
     float comb=1.-smoothstep(.21,.84,fwidth(f));
     diffuseColor.rgb*=(.85+.16*comb*sin(6.283*f)+.08*comb*sin(38.*f))*(.78+.29*x);
     emission=.29*smoothstep(.62,.94,x);
     velvet=1.;
    }else if(garment>8.5){
     // Raised double gold bevel and a recessed enamel bed, on both faces.
     float v=abs(vMantle.y);
     float ridge=smoothstep(.67,.74,v)+.91*(1.-smoothstep(.009,.05,abs(v-.51)));
     float grain=sin(139.*x+3.*cos(y*57.))*sin(y*95.+4.*cos(x*46.));
     metal=.6+.34*ridge;
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.99,.54,.117),ridge)*(.81+.056*grain+.27*v);
     diffuseColor.rgb*=1.-.53*(1.-smoothstep(.02,.1,abs(v-.62)));
     emission=.87*ridge;
    }else if(garment>7.5){
     float border=abs(x-.91+.012*sin(y*81.));
     float silk=sin(y*32.+x*2.)*.135+sin(y*84.+x*4.)*.044;
     diffuseColor.rgb*=.9+silk;
     if(border<.014||abs(x-.95)<.011)diffuseColor.rgb=vec3(.72,.36,.081);
     metal=border<.02?.73:0.;
     emission=metal+smoothstep(.91,.98,x)*.24;
    }else if(garment<3.5 || garment>5.5){
     // Barbs angle out from each quill. On a mane, comb the hair lengthwise.
     float v=abs(vMantle.y);
     float fibre=garment<3.5?31.*x-3.7*v:6.*v+.24*sin(8.*x+6.*v);
     float detail=1.-smoothstep(.12,.65,fwidth(fibre));
     float comb=sin(6.283*fibre)*.15+.09*cos(14.35*fibre);
     diffuseColor.rgb*=.87+detail*comb-.32*v*v;
     emission=smoothstep(.58,.99,x)*.72;
     velvet=.54;
     if(garment<3.5){
      float shaft=1.-smoothstep(.014,.048+fwidth(v),v);
      diffuseColor.rgb+=vec3(.34,.14,.014)*shaft;
      diffuseColor.rgb+=vec3(.25,.075,.003)*smoothstep(.69,.99,x);
     }
    }else{
     float c=sin(143.*x+sin(y*24.)*.88)*sin(69.*y+sin(34.*x));
     diffuseColor.rgb*=.93+c*.108;
     emission=.58*smoothstep(.84,.98,x);
    }
   }
  `).replace('#include <roughnessmap_fragment>',`
   #include <roughnessmap_fragment>
   roughnessFactor=clamp(.5+.31*velvet-.29*metal,.19,.93);
  `).replace('#include <metalnessmap_fragment>',`
   #include <metalnessmap_fragment>
   metalnessFactor=.055+metal*.84;
  `).replace('#include <normal_fragment_maps>',`
   #include <normal_fragment_maps>
   // Small ridges break up broad specular reflections on scales and quills.
   float relief=dot(diffuseColor.rgb,vec3(.25,.65,.10));
   vec2 slope=clamp(vec2(dFdx(relief),dFdy(relief)),-.18,.18);
   if(garment>.5){
    normal=normalize(normal-vec3(slope,0.)*mix(1.26,.42,velvet));
   }
  `).replace('#include <opaque_fragment>',`
   float edge=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
   outgoingLight+=diffuseColor.rgb*(.025+edge*edge*(.38+.3*velvet));
   outgoingLight+=element*awake*(emission+edge*edge*.39);
   outgoingLight+=vec3(1.,.74,.43)*velvet*pow(edge,4.)*.24;
   if(wounds.x>0.&&metal>.25){
    float chip=abs(fract(vMantle.x*4.7+vMantle.y*.86+.057*sin(vMantle.y*32.))-.5);
    float split=(1.-smoothstep(.008,.019+min(.04,fwidth(chip)),chip))*wounds.x;
    outgoingLight=mix(outgoingLight,vec3(.12,.026,.008),split);
   }
   outgoingLight+=vec3(1.65,.18,.04)*wounds.y*(.3+edge);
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
 function begin(intensity:number,hue:number){vertex=index=0;awake.value=intensity;element.value.setHex(hue)}
 function wound(cracks:number,flash:number){wounds.value.set(cracks,flash)}
 function detail(reduced:boolean){low=reduced}
 function path(hex:number,knots:Knot[],sides=10,pattern:Pattern='plain',tip=hex,steps=3,axis?:[number,number,number]){
  if(!vertex){mesh.matrix.copy(space);mesh.matrixWorldNeedsUpdate=true}
  if(low&&pattern!=='scute'){sides=Math.max(4,Math.floor(sides*.7));steps=Math.max(1,steps-1)}
  const last=knots.length-1,count=steps*last
  const surface=surfaceId[pattern]
  if((pattern==='stripe'||pattern==='leg')&&!coat&&typeof document!=='undefined'){
   coat=new T.TextureLoader().load('/guardian-coat.webp',texture=>{
    texture.colorSpace=T.SRGBColorSpace
    fur.value=texture;ready.value=true
    root.userData.loaded=true
   })
  }
  const start=vertex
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
   if(!i)axis?side.fromArray(axis):side.set(0,0,1)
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
    patternData.setXYZ(vertex,pattern==='scale'||pattern==='hide'?i/92:t,co,surface)
    if(pattern==='scale'){
     const offset=(i+Math.floor(l/2))%2
     scale=offset?1.018:.985
     shade=offset?1.06:.88
     if(co<-.58)tint.setHex(co<-.73?0xb9a87f:0xa67528)
    }else if(pattern==='scute'){
     // Narrow, worn bronze ridge around the bevel of each basalt plate.
     if(i===1||i===2)tint.setHex(i===1?0x735333:0xb89054)
     shade=.81+.19*co
    }else if(pattern==='feather'){
     shade=(.86-.26*Math.abs(co))*(.64+.42*t)
     tint.copy(base).lerp(end,t*t*t)
    }else if(pattern==='stripe'||pattern==='leg'){
     shade=.94+.08*co
    }else if(pattern==='silk'){
     const pleat=Math.cos(6*theta+t*2.6)
     scale+=.086*pleat;shade=.91+.27*pleat
     if(i===count-1)tint.setHex(0xffcd69)
    }else if(pattern==='plume'){
     shade=1-.48*Math.abs(co)
     if(Math.abs(co)<.1)tint.lerp(end,.84)
    }else if(pattern==='ring'&&(t*9+.11*co)%1>.52)tint.setHex(0x202735)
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
  if(!low&&(pattern==='stripe'||pattern==='leg'||pattern==='ruff'||pattern==='ring'))
   fringe(start,sides,count,pattern==='stripe'?-1:1,pattern==='ruff'?.035:pattern==='ring'?.024:.028)
 }
 // Tapered guard hairs grow out of moving cross sections. Carry the root
 // coordinates to the ends so dark stripes don't slide over the hair.
 function fringe(start:number,sides:number,rings:number,flow:number,height:number){
  const end=start+rings*sides
  for(let i=start+sides;i<end;i++){
   if((i*.41421356)%1>.48)continue
   if(vertex+3>cap)throw Error('Guardian fringe budget exceeded')
   const j=(i-start+1)%sides===0?i+1-sides:i+1
   const f=(i*.618034)%1,length=height*(.54+(i*.32472)%1)
   here.fromBufferAttribute(pos,i)
   side.fromBufferAttribute(pos,j).sub(here)
   here.addScaledVector(side,f)
   dir.fromBufferAttribute(pos,i+sides)
   prev.fromBufferAttribute(pos,i-sides)
   dir.sub(prev).normalize()
   n.fromBufferAttribute(normal,i)
   side.normalize()
   for(let l=0;l<3;l++){
    next.copy(here)
    if(l===2)next.addScaledVector(dir,length*1.76*flow).addScaledVector(n,length).addScaledVector(side,length*(f-.5))
    else next.addScaledVector(side,(l-.5)*flow*height*.56).addScaledVector(n,-.006)
    pos.setXYZ(vertex,next.x,next.y,next.z)
    normal.copyAt(vertex,normal,i)
    color.copyAt(vertex,color,i)
    patternData.copyAt(vertex,patternData,i)
    indices.setX(index++,vertex++)
   }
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
 function dispose(){mesh.removeFromParent();geo.dispose();material.dispose();coat?.dispose()}
 return {path,begin,detail,finish,dispose,wound}
}
