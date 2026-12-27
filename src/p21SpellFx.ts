import * as T from 'three'
import type {DepthUniforms} from './post'

// A folded surface running from a pinned root to a free tip. Each spell
// packs all its folds into one draw, with independent phase and intensity.
const styles={
 lotus:{limit:16,ink:0x09296c,body:0x23bcf2,edge:0xbaffff},
 vermilion:{limit:24,ink:0x6c0619,body:0xff4206,edge:0xffda61},
 thunder:{limit:8,ink:0x2c055b,body:0xa543fa,edge:0xffdb73},
 tassel:{limit:48,ink:0x065568,body:0x1de9bd,edge:0xffdb73}
}
type Style=keyof typeof styles

function folded(style:Style){
 const g=new T.BufferGeometry(),p:number[]=[],uv:number[]=[],indices:number[]=[]
 const crystal=style==='lotus',feather=style==='vermilion'
 const steps=crystal?5:12
 for(let i=0;i<=steps;i++){
  const t=i/steps,arch=Math.sin(Math.PI*t)
  // Short cut shoulders on the crystal, backswept flight feathers on the
  // phoenix, long silk streamers with a split point under each talisman.
  const w=crystal?[.12,.47,.85,1,.58,.015][i]:
   feather?.045+.9*arch+.26*(1-t):.92+.24*arch-(style==='tassel'?.84*t*t:0)
  for(let j=-1;j<=1;j++){
   const x=j*w+(feather?.91*arch:0)
   const y=style==='thunder'&&j===0&&i===steps?t-.11:t
   p.push(x,y,arch*((j===0?.58:0)+t*.45))
   uv.push(j,t)
   if(i&&j<1){
    const n=i*3+j+1
    indices.push(n-3,n-2,n,n,n-2,n+1)
   }
  }
 }
 g.setAttribute('position',new T.Float32BufferAttribute(p,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 return g.setIndex(indices)
}

export function spellFolds(root:T.Object3D,style:Style,depth?:DepthUniforms){
 const {limit,ink,body,edge}=styles[style],params=new T.Color()
 const cloth=style==='thunder'||style==='tassel'
 const material=new T.ShaderMaterial({
  uniforms:{...depth,clock:{value:0},ink:{value:new T.Color(ink)},body:{value:new T.Color(body)},edge:{value:new T.Color(edge)}},
  side:T.DoubleSide,transparent:true,forceSinglePass:true,toneMapped:false,depthWrite:false,
  vertexShader:`
   varying vec2 st;
   varying vec3 energy;
   uniform float clock;
   void main(){
    st=uv;
    energy=instanceColor;
    vec3 v=position;
    ${cloth?`
    float phase=6.7*uv.y-8.3*clock+energy.z;
    v.x+=uv.y*(1.75*sin(phase)+.75*sin(.68*phase));
    v.z+=uv.y*2.7*cos(phase);
    `:''}
    gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(v,1.);
   }`,
  fragmentShader:`
   varying vec2 st;
   varying vec3 energy;
   uniform float clock;
   uniform vec3 ink,body,edge;
   ${depth?`
    uniform sampler2D uDepth;
    uniform float uNear,uFar,uHasDepth;
    uniform vec2 uScreen;
    float linearZ(float z){return uNear*uFar/max(.0001,uFar-z*(uFar-uNear));}
   `:''}
   void main(){
    float w=abs(st.x),u=st.y;
    float glint=1.-smoothstep(.01,.16,abs(fract(.91*u-1.36*clock+.13*energy.z)-.5));
    float vein=1.-smoothstep(.025,.17,w);
    float rim=smoothstep(.68,.9,w);
    float fold=step(0.,st.x);
    float detail=${style==='lotus'?'abs(.67-u-.21*w)':style==='vermilion'?'abs(fract(9.*u-1.45*w)-.5)':'abs(fract(4.*u+.38*w)-.5)'};
    float fret=(1.-smoothstep(.005,.07,detail))*(1.-rim);
    vec3 rgb=mix(ink,body,.22+.39*fold+.19*glint+.15*fret);
    float trim=clamp(.64*rim+.8*vein+.28*fret,0.,1.);
    rgb=mix(rgb,edge*(1.05+.8*glint+energy.y),trim);
    float a=energy.x*(.79+.21*trim)*smoothstep(0.,.075,u);
    ${depth?`
    if(uHasDepth>.5){
     float z=texture2D(uDepth,gl_FragCoord.xy/max(uScreen,vec2(1.))).x;
     float d=linearZ(z)-linearZ(gl_FragCoord.z);
     a*=smoothstep(.0,.13,d);
     rgb+=edge*.41*(1.-smoothstep(.0,.5,d));
    }
    `:''}
    gl_FragColor=vec4(rgb,a);
    #include <colorspace_fragment>
   }`
 })
 const mesh=new T.InstancedMesh(folded(style),material,limit)
 mesh.name='spell-'+style
 mesh.count=0
 mesh.renderOrder=style==='tassel'?7:6
 mesh.visible=mesh.frustumCulled=false
 mesh.setColorAt(0,params)
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
 mesh.instanceColor!.setUsage(T.DynamicDrawUsage)
 root.add(mesh)
 const pose=new T.Object3D()
 function reset(age:number){
  mesh.count=0
  mesh.visible=false
  material.uniforms.clock.value=age
 }
 function add(alpha:number,heat:number,phase:number){
  if(alpha<=.005||mesh.count>=limit)return
  pose.updateMatrix()
  mesh.setMatrixAt(mesh.count,pose.matrix)
  mesh.setColorAt(mesh.count++,params.setRGB(alpha,heat,phase))
  if(mesh.count===1){
   mesh.visible=true
   mesh.instanceMatrix.needsUpdate=mesh.instanceColor!.needsUpdate=true
  }
 }
 function dispose(){
  mesh.removeFromParent()
  mesh.geometry.dispose()
  material.dispose()
  mesh.dispose()
 }
 return {mesh,pose,add,reset,dispose}
}
