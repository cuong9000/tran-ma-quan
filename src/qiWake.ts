import * as T from 'three'
import type {DepthUniforms} from './post'

// Two strands curl up the outside of the casting array. A third, finer
// strand trails each brush stroke. The front of the arc stays below the core.
export function qiWake(root:T.Group,depth:DepthUniforms){
 const geo=new T.PlaneGeometry(1,1,56,1)
 const beat=new T.InstancedBufferAttribute(new Float32Array(12*3),3)
 beat.setUsage(T.DynamicDrawUsage)
 geo.setAttribute('beat',beat)
 const mat=new T.ShaderMaterial({
  uniforms:{...depth},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  side:T.DoubleSide,forceSinglePass:true,toneMapped:false,
  vertexShader:`
   attribute vec3 beat;
   varying vec2 st;
   varying vec3 dye;
   varying float dist,light;
   void main(){
    float t=beat.x, power=beat.y, i=beat.z;
    float strand=mod(i,3.), side=i<3.?1.:-1.;
    float u=uv.x;
    float h=sin(u*3.14159265);
    float a=-1.48+u*3.82+.32*sin(t*1.73+i*.31)+strand*.096;
    float ripple=.019*sin(11.*u-3.*t+strand*.72);
    float r=.85+.19*u+.074*cos(6.*u-2.4*t)+.064*strand+ripple;
    float width=(strand<.5?.097:.034)*h*(1.+.24*sin(u*23.-t*7.));
    float x=side*r*cos(a);
    float z=-r*sin(a);
    float y=-.72+.74*u+.27*u*u+.048*sin(10.*u-3.*t)+strand*.054;
    vec3 p=vec3(x,y+position.y*width,z);
    vec4 mv=modelViewMatrix*instanceMatrix*vec4(p,1.);
    dist=-mv.z;
    st=uv;
    dye=instanceColor;
    light=power*(strand<.5?1.:.62)*h*(.82+.52*sin(t*7.-u*14.+i));
    gl_Position=projectionMatrix*mv;
   }`,
  fragmentShader:`
   uniform sampler2D uDepth;
   uniform float uHasDepth,uNear,uFar;
   uniform vec2 uScreen;
   varying vec2 st;
   varying vec3 dye;
   varying float dist,light;
   void main(){
    float x=abs(st.y-.5);
    float k=light*(1.-smoothstep(.0,.5,x));
    if(uHasDepth>.5){
     float z=texture2D(uDepth,gl_FragCoord.xy/uScreen).x;
     k*=smoothstep(0.,.26,uNear*uFar/max(.00001,uFar-z*(uFar-uNear))-dist);
    }
    vec3 glow=dye*(.51+1.6*exp(-x*16.))+.43*exp(-x*43.);
    gl_FragColor=vec4(glow*k,1.);
    #include <colorspace_fragment>
    if(uHasDepth<.5)gl_FragColor.rgb*=.7;
   }`
 })
 const strands=new T.InstancedMesh(geo,mat,12)
 strands.name='spirit'
 strands.frustumCulled=strands.visible=false
 strands.count=0
 strands.instanceMatrix.setUsage(T.DynamicDrawUsage)
 strands.instanceColor=new T.InstancedBufferAttribute(new Float32Array(12*3),3).setUsage(T.DynamicDrawUsage)
 const matrix=new T.Matrix4(),color=new T.Color()
 root.add(strands)
 return {
  begin(){strands.count=0},
  emit(x:number,y:number,z:number,r:number,t:number,tint:number,power:number){
   if(strands.count>=12||power<=0)return
   matrix.makeScale(r,r,r*.64).setPosition(x,y,z)
   color.setHex(tint)
   for(let i=0;i<6;i++){
    const index=strands.count++
    beat.setXYZ(index,t,power,i)
    strands.setColorAt(index,color)
    strands.setMatrixAt(index,matrix)
   }
  },
  end(){
   strands.visible=strands.count>0
   if(strands.visible)beat.needsUpdate=strands.instanceMatrix.needsUpdate=strands.instanceColor!.needsUpdate=true
  },
  dispose(){root.remove(strands);strands.dispose();mat.dispose();geo.dispose()}
 }
}
