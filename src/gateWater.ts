import * as T from 'three'
import {dice} from './gateLand'

const skyVertex=`
varying vec3 direction;
void main(){
 direction=position;
 vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
 gl_Position=p.xyww;
}`
const skySample=`
uniform sampler2D dawn;
vec3 skyColour(vec3 d){
 // Anchor the distant sun at a fixed bearing, independent of the camera's orbit.
 vec2 uv=vec2(.444+atan(d.x,-d.z)*.453,.234+asin(d.y)*1.12);
 vec3 color=texture2D(dawn,clamp(uv,0.,1.)).rgb;
 color=mix(color,vec3(.025,.065,.17),smoothstep(.98,1.6,uv.y));
 return color;
}`
const skyFragment=`
${skySample}
varying vec3 direction;
void main(){
 gl_FragColor=vec4(skyColour(normalize(direction)),1.);
 #include <colorspace_fragment>
}`
const seaVertex=`
varying vec3 surface;
varying vec4 clip;
void main(){
 surface=(modelMatrix*vec4(position,1.)).xyz;
 clip=projectionMatrix*viewMatrix*vec4(surface,1.);
 gl_Position=clip;
}`

const seaFragment=`
${skySample}
uniform sampler2D mirror;
uniform sampler2D noiseMap;
uniform float seconds;
uniform vec3 hull;
varying vec3 surface;
varying vec4 clip;
vec2 swell(vec2 p){return texture2D(noiseMap,p).rg-.5;}
void main(){
 vec3 eye=normalize(cameraPosition-surface);
 vec2 p=surface.xz;
 float dist=distance(cameraPosition,surface);
 float time=seconds*.012;
 vec2 a=p*vec2(.019,.042);
 vec2 flow=swell(a+time*vec2(.34,1.))+.54*swell(a*2.4-time*.69)+.3*swell(a*6.1+time*1.65);
 float wake=0.;
 vec2 v=p-hull.xy;
 float behind=-v.x*cos(hull.z)+v.y*sin(hull.z);
 float side=abs(v.y*cos(hull.z)+v.x*sin(hull.z));
 float wakeEdge=abs(side-.24*(behind+4.));
 wake=(1.-smoothstep(.05,.7,wakeEdge))*smoothstep(-4.5,-1.5,behind)*(1.-smoothstep(1.,13.,behind));
 float shadow=1.-smoothstep(.75,1.7,length(v*vec2(.26,.78)));
 vec3 n=normalize(vec3(flow.x*.27,1.,flow.y*.24));
 vec2 uv=clip.xy/clip.w*.5+.5;
 uv.y=1.-uv.y;
 uv+=flow*vec2(.023,.092)*clamp(45./dist,.12,1.5);
 vec3 reflection=texture2D(mirror,clamp(uv,.002,.998)).rgb;
 float grazing=pow(1.-max(dot(n,eye),.0),3.);
 vec3 deep=mix(vec3(.006,.076,.091),vec3(.034,.218,.228),.65+flow.x*.46);
 vec3 color=mix(deep,reflection,.22+.6*grazing);
 color*=1.-.65*shadow;
 color+=max(0.,.12+flow.y)*wake*vec3(.45,.65,.67);
 vec3 light=normalize(vec3(-.035,.129,-1.));
 float glint=max(dot(n,normalize(eye+light)),.0);
 color+=vec3(1.,.49,.11)*(1.2*pow(glint,115.)+4.*pow(glint,810.));
 color+=vec3(.15,.062,.014)*pow(max(0.,dot(eye.xz,-light.xz)),35.);
 // At the far clip plane the sea and backdrop sample the same shoreline.
 color=mix(color,skyColour(-eye),smoothstep(106.,310.,dist));
 gl_FragColor=vec4(color,1.);
 #include <colorspace_fragment>
}`

// Smooth tileable gradients with enough irregular fine detail for sun glints.
function ripples(){
 const r=dice(196),size=256,bits=new Uint8Array(size*size*4)
 for(let j=0;j<2;j++){
  const heights=new Float32Array(size*size)
  for(const f of [16,32,64,128]){
   const field=Float32Array.from({length:f*f},r)
   const sample=(x:number,y:number)=>field[(x%f)+f*(y%f)]
   for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const u=x*f/size,v=y*f/size,m=Math.floor(u),n=Math.floor(v)
    const a=T.MathUtils.smoothstep(u-m,0,1),b=T.MathUtils.smoothstep(v-n,0,1)
    const row=(z:number)=>sample(m,z)*(1-a)+sample(m+1,z)*a
    heights[x+y*size]+=((1-b)*row(n)+b*row(n+1)-.5)*Math.sqrt(16/f)
   }
  }
  heights.forEach((h,i)=>bits[i*4+j]=T.MathUtils.clamp(128+h*234,0,255))
 }
 const tex=new T.DataTexture(bits,size,size)
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.magFilter=T.LinearFilter
 tex.minFilter=T.LinearMipMapLinearFilter;tex.generateMipmaps=true;tex.needsUpdate=true
 return tex
}

export function gateWater(scene:T.Scene){
 const dawn=new T.TextureLoader().load(import.meta.env.BASE_URL+'dawn.webp')
 dawn.colorSpace=T.SRGBColorSpace
 const sky=new T.Mesh(new T.SphereGeometry(2,56,32),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,vertexShader:skyVertex,fragmentShader:skyFragment,uniforms:{dawn:{value:dawn}}
 }))
 sky.frustumCulled=false
 // A separate, reduced resolution view from below the waterline. The reflection
 // omits the sea and the balcony, both of which are outside the reflected view.
 const reflected=new T.PerspectiveCamera()
 const mirror=new T.WebGLRenderTarget(1,1)
 const wave=ripples()
 const uniforms={dawn:{value:dawn},noiseMap:{value:wave},mirror:{value:mirror.texture},seconds:{value:0},hull:{value:new T.Vector3()}}
 const water=new T.Mesh(new T.PlaneGeometry(900,840).rotateX(-Math.PI/2),new T.ShaderMaterial({
  uniforms,vertexShader:seaVertex,fragmentShader:seaFragment
 }))
 water.position.z=-380
 scene.add(sky,water)
 let last=-1
 return {
  update(renderer:T.WebGLRenderer,camera:T.PerspectiveCamera,t:number,ship:T.Group,quality:number){
   uniforms.seconds.value=t
   uniforms.hull.value.set(ship.position.x,ship.position.z,ship.rotation.y)
   const w=Math.min([448,720,1024][quality],renderer.domElement.width)
   const h=Math.min(1024,Math.max(1,Math.round(w/camera.aspect)))
   if(last===t&&w===mirror.width&&h===mirror.height&&camera.aspect===reflected.aspect)return
   if(w===mirror.width&&h===mirror.height&&t>last&&t-last<1/[12,24,40][quality])return
   mirror.setSize(w,h)
   reflected.copy(camera,false)
   reflected.position.y=-camera.position.y
   reflected.rotation.x=-camera.rotation.x
   reflected.rotation.z=-camera.rotation.z
   reflected.layers.set(0)
   const target=renderer.getRenderTarget()
   water.visible=false
   try{
    renderer.setRenderTarget(mirror)
    renderer.render(scene,reflected)
    last=t
   }finally{
    renderer.setRenderTarget(target)
    water.visible=true
   }
  },
  dispose(){mirror.dispose();wave.dispose();dawn.dispose()}
 }
}
