import * as T from 'three'
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js'
import {FullScreenQuad, Pass} from 'three/addons/postprocessing/Pass.js'
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js'
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js'
import {atmosphereGLSL,filmUniforms,type Film} from './cinematic'

export type DepthUniforms={
 uDepth:{value:T.DepthTexture|null}, uScreen:{value:T.Vector2},
 uHasDepth:{value:number},uNear:{value:number},uFar:{value:number}
}

const vertexShader=`
 varying vec2 coord;
 void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}`

// Resolve the scene once. Copy its color and depth into a separate attachment
// so depth-tested smoke can safely read the original depth at the same time.
class Composite extends Pass {
 private copy:FullScreenQuad
 constructor(base:T.WebGLRenderTarget,private layer:T.Scene,private camera:T.Camera,exposure:number,film:Film){
  super()
  this.needsSwap=false
  this.copy=new FullScreenQuad(new T.ShaderMaterial({
   uniforms:{colorMap:{value:base.texture},zMap:{value:base.depthTexture},toneMappingExposure:{value:exposure},...film},
   depthFunc:T.AlwaysDepth,vertexShader,toneMapped:false,
   fragmentShader:`
    #include <tonemapping_pars_fragment>
    uniform sampler2D colorMap,zMap;
    varying vec2 coord;
    ${atmosphereGLSL}
    void main(){
     float depth=texture2D(zMap,coord).x;
     gl_FragDepth=depth;
     // Compress specular highlights before adding effects. Only fresh HDR
     // colors in the effects layer should reach the bloom threshold.
     vec4 c=texture2D(colorMap,coord);
     vec3 mapped=ACESFilmicToneMapping(max(c.rgb,vec3(0.)));
     gl_FragColor=vec4(grade(mix(clamp(c.rgb,0.,1.),mapped,c.a),coord,depth),1.);
    }`
  }))
 }
 render(renderer:T.WebGLRenderer,_write:T.WebGLRenderTarget,read:T.WebGLRenderTarget){
  renderer.setRenderTarget(read)
  this.copy.render(renderer)
  overlay(renderer,this.layer,this.camera)
 }
 dispose(){this.copy.material.dispose();this.copy.dispose()}
}

function overlay(renderer:T.WebGLRenderer,layer:T.Scene,camera:T.Camera){
 const clear=renderer.autoClear
 renderer.autoClear=false
 try{renderer.render(layer,camera)}finally{renderer.autoClear=clear}
}

function hdr(renderer:T.WebGLRenderer,layer:T.Scene,camera:T.Camera,film:Film){
 const base=new T.WebGLRenderTarget(1,1,{
  type:T.HalfFloatType,samples:Math.min(2,renderer.capabilities.maxSamples),
  depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType)
 })
 const composer=new EffectComposer(renderer,new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType}))
 composer.setPixelRatio(1)
 const composite=new Composite(base,layer,camera,renderer.toneMappingExposure,film)
 const bloom=new UnrealBloomPass(new T.Vector2(1,1),.34,.26,1.35)
 // Fold a local, outward refraction wave into the final display transform.
 const finish=new ShaderPass(new T.ShaderMaterial({
  uniforms:{tDiffuse:{value:null},pulse:{value:new T.Vector4()},aspect:{value:1}},
  vertexShader,depthTest:false,depthWrite:false,toneMapped:false,
  fragmentShader:`
   uniform sampler2D tDiffuse;
   uniform vec4 pulse;
   uniform float aspect;
   varying vec2 coord;
   void main(){
    vec2 uv=coord;
    if(pulse.w>0.){
     vec2 v=coord-pulse.xy;
     float r=length(v*vec2(aspect,1.));
     float x=(r-.019-.235*pulse.z)*49.;
     uv+=v/max(.002,r)*(.005*pulse.w*x*exp(-x*x));
    }
    gl_FragColor=texture2D(tDiffuse,uv);
    #include <colorspace_fragment>
   }`
 }))
 composer.addPass(composite)
 composer.addPass(bloom)
 composer.addPass(finish)
 return {
  base,pulse:finish.uniforms.pulse.value as T.Vector4,
  resize(w:number,h:number){
   if(base.width===w&&base.height===h)return
   base.setSize(w,h)
   composer.setSize(w,h)
   bloom.setSize(Math.ceil(w*.6),Math.ceil(h*.6))
   finish.uniforms.aspect.value=w/h
  },
  render(dt:number,lit:boolean){bloom.enabled=lit;composer.render(dt)},
  dispose(){
   composite.dispose();finish.dispose();bloom.dispose()
   composer.dispose();base.dispose()
  }
 }
}

export function createPost(renderer:T.WebGLRenderer,scene:T.Scene,camera:T.PerspectiveCamera){
 const layer=new T.Scene(),root=new T.Group()
 const film=filmUniforms()
 layer.add(root)
 const depth:DepthUniforms={
  uDepth:{value:null},uScreen:{value:new T.Vector2()},
  uHasDepth:{value:0},uNear:{value:camera.near},uFar:{value:camera.far}
 }
 let pipeline:ReturnType<typeof hdr>|undefined
 const world=new T.Vector3(),screen=new T.Vector3()
 let age=1,power=0
 renderer.info.autoReset=false
 function resize(quality:number,reduced:boolean){
  const size=renderer.getDrawingBufferSize(depth.uScreen.value)
  const enabled=quality>0&&!reduced&&!matchMedia('(pointer: coarse)').matches&&
    renderer.extensions.has('EXT_color_buffer_float')
  if(enabled){
   pipeline??=hdr(renderer,layer,camera,film)
   pipeline.resize(size.x,size.y)
  }else if(pipeline){pipeline.dispose();pipeline=undefined}
  depth.uHasDepth.value=pipeline?1:0
  depth.uDepth.value=pipeline?.base.depthTexture??null
 }
 function pulse(point:T.Vector3,strength:number,delay=0){
  if(!pipeline||strength<power&&age<.1)return
  world.copy(point);age=-delay;power=strength
 }
 function update(dt:number,clear:boolean){
  if(clear){age=1;power=0}
  else age+=dt
 }
 function render(dt:number){
  renderer.info.reset()
  if(!pipeline){
   renderer.render(scene,camera)
   overlay(renderer,layer,camera)
   return
  }
  renderer.setRenderTarget(pipeline.base)
  renderer.render(scene,camera)
  renderer.setRenderTarget(null)
  screen.copy(world).project(camera)
  const t=T.MathUtils.clamp(age/.32,0,1)
  const weight=age<0||screen.z>1||screen.z< -1?0:power*(1-t)*(1-t)
  pipeline.pulse.set(screen.x*.5+.5,screen.y*.5+.5,t,weight)
  pipeline.render(dt,root.children.some(child=>child.visible))
 }
 return {depth,root,film,resize,pulse,update,render,dispose:()=>pipeline?.dispose()}
}
