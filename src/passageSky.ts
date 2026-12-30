import * as T from 'three'
import {FullScreenQuad} from 'three/addons/postprocessing/Pass.js'
import type {Campaign} from './campaigns'

// Display-space tints for the shadow, scattered light and sunlit edges.
const skies:Record<Campaign,number[]>={
 mountain:[0x263957,0x92b5c7,0xffda98],
 coast:[0x0d3657,0x6cc5cf,0xffe7ae],
 grove:[0x302952,0x75bba2,0xc8ffd0],
 heaven:[0x484778,0xb7c8e8,0xffdfae],
 abyss:[0x371e37,0xb05754,0xffb05b]
}

// Two independent repeatable fields for billow displacement and lighting.
function turbulence(){
 let seed=5723
 const bytes=Uint8Array.from({length:128*128*2},()=>{
  seed=(Math.imul(1664525,seed)+1013904223)>>>0
  return seed>>>24
 })
 const texture=new T.DataTexture(bytes,128,128,T.RGFormat)
 texture.wrapS=texture.wrapT=T.RepeatWrapping
 texture.minFilter=T.LinearMipmapLinearFilter
 texture.magFilter=T.LinearFilter
 texture.generateMipmaps=true
 texture.needsUpdate=true
 return texture
}

export function passageSky(){
 const clouds=turbulence()
 const uniforms={
  clouds:{value:clouds},amount:{value:0},time:{value:0},aspect:{value:1},low:{value:false},
  shade:{value:new T.Color()},mist:{value:new T.Color()},gold:{value:new T.Color()}
 }
 const material=new T.ShaderMaterial({
  uniforms,transparent:true,depthTest:false,depthWrite:false,toneMapped:false,
  vertexShader:`
   varying vec2 p;
   void main(){p=position.xy;gl_Position=vec4(position.xy,0.,1.);}
  `,
  fragmentShader:`
   varying vec2 p;
   uniform sampler2D clouds;
   uniform float amount,time,aspect;
   uniform bool low;
   uniform vec3 shade,mist,gold;
   vec2 field(vec2 uv){return texture2D(clouds,uv/128.).rg-.5;}
   void main(){
    vec2 screen=p*vec2(aspect,1.);
    float r=length(screen);
    vec2 dir=screen/max(.001,r);
    // Two moving banks seen from inside. Increasing perspective as we
    // pass the cloud deck draws the foreground wisps off the screen.
    vec2 near=screen*(3.6/(.78+.39*amount+.42*r));
    vec2 wind=vec2(-1.7,.55)*time;
    vec2 curl=field(near+wind);
    vec2 q=near+curl*.62+wind*.42;
    vec2 cloud=.52*curl+.28*field(q*2.2)+.14*field(q*5.1-wind);
    if(!low)cloud+=.06*field(q*12.7+wind);
    // A rounded rectangular front reaches the four edges on both
    // landscape and portrait devices. Keep the centre clear until late.
    float rim=sqrt(length(p*p));
    float bank=rim+amount*1.48-1.19+cloud.x*.66+cloud.y*.19;
    float opacity=smoothstep(-.19,.22,bank);
    float light=clamp(.51+cloud.y*1.13+cloud.x*.34-.27*p.y-.24*rim,0.,1.);
    vec3 col=mix(shade,mist,light);
    float lip=1.-smoothstep(.0,.38,abs(bank-.055));
    col=mix(col,gold,lip*(.34+.65*light));
    // Narrow glints keep their directions while travelling outwards.
    float line=field(dir*28.+dir*(r*2.6-4.8*time)).y;
    float gleam=smoothstep(.23,.46,line)*smoothstep(.16,.87,rim);
    col=mix(col,gold,gleam*.56);
    opacity=max(opacity,gleam*.41);
    // Seal every pixel at the scene swap, even in a trough of the noise.
    opacity=max(opacity,smoothstep(.78,1.,amount));
    gl_FragColor=vec4(col,opacity*smoothstep(0.,.28,amount));
   }`
 })
 const quad=new FullScreenQuad(material)
 let region:Campaign|undefined
 return {
  render(renderer:T.WebGLRenderer,zone:Campaign,veil:number,seconds:number,low:boolean){
   if(!(veil>0))return
   if(zone!==region){
    const [a,b,c]=skies[zone]
    uniforms.shade.value.setHex(a,T.LinearSRGBColorSpace)
    uniforms.mist.value.setHex(b,T.LinearSRGBColorSpace)
    uniforms.gold.value.setHex(c,T.LinearSRGBColorSpace)
    region=zone
   }
   uniforms.amount.value=Math.min(1,veil)
   uniforms.time.value=seconds
   uniforms.low.value=low
   uniforms.aspect.value=renderer.domElement.width/Math.max(1,renderer.domElement.height)
   const clear=renderer.autoClear
   renderer.autoClear=false
   try{quad.render(renderer)}finally{renderer.autoClear=clear}
  },
  dispose(){clouds.dispose();material.dispose();quad.dispose()}
 }
}
