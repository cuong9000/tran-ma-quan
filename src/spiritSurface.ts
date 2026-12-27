import * as T from 'three'
import type {Campaign} from './campaigns'

// Baked meshes keep the palette of each piece. Use that palette as a material
// mask, keeping all the plates, silk and leather in one draw per rigid part.
const tint = { value:new T.Color() }
const rims:Record<Campaign,number>={
 coast:0x9bdfff,mountain:0xff8647,grove:0x5effbf,heaven:0xffce75,abyss:0xff6334
}
export function lightSpirits(campaign:Campaign){
 tint.value.setHex(rims[campaign])
}

function patina(){
 const n=256, bytes=new Uint8Array(n*n*4)
 let seed=31819
 function noise(){
  seed=(Math.imul(1664525,seed)+1013904223)>>>0
  return seed/4294967296
 }
 // Fine hammer marks, directional wire brushing and a woven diamond jacquard.
 for(let y=0;y<n;y++){
  const brush=noise()
  for(let x=0;x<n;x++){
   const u=x*Math.PI/16,v=y*Math.PI/16
   const knot=Math.cos(u+v)*Math.cos(u-v)
   const grain=noise()
   const i=4*(y*n+x)
   bytes[i]=255*(.58*grain+.42*brush)
   bytes[i+1]=255*grain
   bytes[i+2]=Math.round(124+65*knot+58*Math.sin(knot*12))
   // Staggered rows of overlapping scales share the patina texture.
   const row=Math.floor(y/16),dx=((x+8*(row%2))%16-8)/8,dy=(y%16)/16
   const ridge=Math.abs(dy-.75+.41*dx*dx)
   bytes[i+3]=Math.round(255*(.12+.58*dy+.27*Math.min(1,ridge*9)))
  }
 }
 const tex=new T.DataTexture(bytes,n,n)
 tex.wrapS=tex.wrapT=T.RepeatWrapping
 tex.generateMipmaps=true
 tex.minFilter=T.LinearMipmapLinearFilter
 tex.magFilter=T.LinearFilter
 tex.needsUpdate=true
 return tex
}
const grain=patina()

function armour(side:T.Side){
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.56,metalness:.18,side})
 mat.name='Lamellar bronze and woven silk'
 mat.onBeforeCompile=shader=>{
  shader.uniforms.forgeGrain={value:grain}
  shader.uniforms.spiritLight=tint
  // Object space stays glued to the limb. A single oblique projection also
  // works for the hand-built rider geometry, which does not carry UVs.
  shader.vertexShader='varying vec3 vForge;\n'+shader.vertexShader.replace(
   '#include <begin_vertex>',`#include <begin_vertex>
    vForge=position;`)
  shader.fragmentShader=`
   varying vec3 vForge;
   uniform sampler2D forgeGrain;
   uniform vec3 spiritLight;
  `+shader.fragmentShader
  .replace('#include <color_fragment>',`#include <color_fragment>
   vec3 dye=diffuseColor.rgb;
   float bronze=smoothstep(.14,.42,dye.r)*smoothstep(.055,.18,dye.g)
      *(1.-smoothstep(.5,.82,dye.b/max(.001,dye.g)));
   float iron=smoothstep(.014,.05,dye.b)*(1.-smoothstep(.018,.16,abs(dye.r-dye.g)))
     *(1.-smoothstep(.13,.42,abs(dye.b-dye.g)));
   float metal=max(bronze,iron*.82);
   vec2 st=vForge.xy+vec2(.48,-.34)*vForge.z;
   vec3 marks=texture2D(forgeGrain,st*1.04).rgb-.5;
   vec4 dermis=texture2D(forgeGrain,st*.274)-.5;
   vec3 flecks=dermis.rgb;
   float hide=(1.-metal)*smoothstep(.01,.093,abs(dye.r-dye.g)+abs(dye.b-dye.g));
   float weave=mix(marks.b,flecks.r,metal);
   float grainValue=.32*weave+.23*marks.r+.15*flecks.g;
   diffuseColor.rgb*=1.+grainValue+bronze*.19+hide*.48*dermis.a;
  `)
  .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
   roughnessFactor=clamp(.77-.49*metal+.18*marks.r+.12*flecks.g,.21,.91);`)
  .replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
   metalnessFactor=.045+metal*.67;`)
  .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
   normal=normalize(normal+vec3(marks.rg*.065+flecks.rg*.042+vec2(.016,.107)*hide*dermis.a,0.));`)
  .replace('#include <opaque_fragment>',`
   vec3 eyeDir=normalize(vViewPosition+vec3(1e-5));
   float rim=clamp(1.-dot(normal,eyeDir),.0,1.);
   float shine=rim*rim*(.36+.64*rim);
   float upLight=clamp(normal.y*.55+.5,.0,1.);
   outgoingLight*=.78+.26*upLight;
   outgoingLight+=spiritLight*shine*(.12+.21*metal+.11*upLight);
   outgoingLight+=bronze*vec3(.093,.033,.004)*(.35+upLight);
   #ifdef USE_COLOR_ALPHA
    outgoingLight=mix(dye*1.7,outgoingLight,vColor.a);
    diffuseColor.a=1.;
   #endif
   #include <opaque_fragment>`)
 }
 return mat
}
export const scales=armour(T.FrontSide)
const cloth=armour(T.DoubleSide)

// A convex, furnace-lit gem in the existing vulnerable mesh. This remains
// legible on low quality and reduced motion, without needing the bloom pass.
const sunstone=new T.ShaderMaterial({
 name:'Golden meridian',vertexColors:true,
 vertexShader:`varying vec3 N,V,dye;
 void main(){
  vec4 vertex=vec4(position,1.);
  vec3 axis=normal;
  #ifdef USE_INSTANCING
   vertex=instanceMatrix*vertex;
   mat3 basis=mat3(instanceMatrix);
   axis=basis*(axis/vec3(dot(basis[0],basis[0]),dot(basis[1],basis[1]),dot(basis[2],basis[2])));
  #endif
  vec4 mv=modelViewMatrix*vertex;
  N=normalMatrix*axis;
  V=-mv.xyz;
  dye=color;
  gl_Position=projectionMatrix*mv;
 }`,
 fragmentShader:`varying vec3 N,V,dye;
 void main(){
  vec3 n=normalize(N+vec3(1e-5));
  float front=max(0.,dot(n,normalize(V+vec3(1e-5))));
  float spec=max(0.,dot(n,vec3(-.33,.55,.765)));
  float vein=abs(sin(atan(n.y,n.x+.00001)*4.+front*5.));
  float edge=(1.-smoothstep(.0,.09,abs(front-.74)))*.64;
  vec3 amber=mix(vec3(.94,.135,.008),vec3(1.6,.69,.044),front);
  vec3 fire=amber*(.64+.36*dye.g+.27*vein)
     +vec3(1.6,1.26,.49)*(edge+smoothstep(.85,1.,front))
     +vec3(2.)*smoothstep(.968,1.,spec);
  gl_FragColor=vec4(fire,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`
})

export function dress(model:T.Group,id:string){
 if(model.userData.dressed)return model
 model.userData.dressed=true
 const dragon=id==='hai_long_vuong'
 model.traverse(node=>{
  if(!(node instanceof T.Mesh))return
  node.castShadow=true
  // The sea dragon has its own reactive scales and filament shader.
  if(dragon||!node.geometry.hasAttribute('color'))return
  const mat=node.material
  if(mat instanceof T.MeshStandardMaterial&&mat.userData.organic){
   node.receiveShadow=true
   return
  }
  if(mat instanceof T.MeshStandardMaterial&&mat.vertexColors&&!mat.map){
   node.material=mat.side===T.DoubleSide?cloth:scales
   node.receiveShadow=true
  }else if(node.name==='weak'&&mat instanceof T.MeshBasicMaterial){
   node.material=sunstone
  }
 })
 return model
}
export function disposeSpiritSurfaces(){
 grain.dispose()
 scales.dispose()
 cloth.dispose()
 sunstone.dispose()
}
