import * as T from 'three'

// Wind bends the base less than the cooler tip. Local grain coordinates
// follow the column, so tracking the camera does not drag the smoke along.
function plume(time:T.IUniform<number>,grain:T.Texture,flame:boolean){
 return new T.ShaderMaterial({
  uniforms:{time,grain:{value:grain}},transparent:true,depthWrite:false,
  side:T.DoubleSide,forceSinglePass:true,
  vertexShader:`
   varying vec2 st;
   varying float seed;
   uniform float time;
   void main(){
    st=uv;
    vec4 origin=instanceMatrix[3];
    seed=origin.x*3.74+origin.z*.318;
    vec4 centre=modelViewMatrix*origin;
    float width=instanceMatrix[0].x;
    float h=instanceMatrix[1].y;
    float drift=uv.y*uv.y*h;
    float wind=sin(seed+uv.y*4.-time*1.3)*.066;
    centre.x+=position.x*width+drift*(.28+wind);
    centre.y+=uv.y*h;
    gl_Position=projectionMatrix*centre;
   }`,
  fragmentShader:`
   uniform float time;
   uniform sampler2D grain;
   varying vec2 st;
   varying float seed;
   float fractal(vec2 x){
    return texture2D(grain,x).r*.5+texture2D(grain,x*2.17).r*.3
      +texture2D(grain,x*5.03).r*.15+texture2D(grain,x*10.).r*.05;
   }
   void main(){
    float y=st.y;
    float x=st.x-.5;
    float height=max(.0,1.-y);
    vec2 wind=vec2(.16*seed,-time*.019);
    vec2 uv=vec2(st.x*.022,st.y*.042);
    #ifdef FLAME
     float n=fractal(uv+wind*3.);
     float tongue=abs(x+.09*sin(seed+y*8.-time*4.)*y+.2*(n-.5));
     float heat=(.76-y)*.54+.79*(n-.49)-tongue;
     vec3 c=mix(vec3(1.,.054,.003),vec3(1.,.515,.014),smoothstep(.01,.23,heat));
     c+=vec3(.55,.5,.28)*smoothstep(.19,.35,heat);
     float a=smoothstep(-.015,.066,heat)*smoothstep(0.,.11,y)*smoothstep(0.,.16,height);
     a*=1.-smoothstep(.29,.485,abs(x));
    #else
     float n=fractal(uv+wind*.39);
     float d=abs(x+(n-.5)*.42);
     float edge=.14+.32*y;
     float v=(1.-smoothstep(.0,edge,d))*(.24+.76*smoothstep(.24,.74,n));
     float a=v*smoothstep(.0,.08,y)*(1.-smoothstep(.4,1.,y));
     vec3 c=mix(vec3(.023,.017,.039),vec3(.32,.233,.215),smoothstep(.43,.91,n)*y);
     c+=vec3(.39,.083,.01)*(1.-smoothstep(.03,.27,y));
    #endif
    gl_FragColor=vec4(c,a);
    #include <colorspace_fragment>
   }`,
  defines:flame?{FLAME:1}:{}
 })
}

export function ruinSmoke(group:T.Group,fires:T.Vector4[],time:T.IUniform<number>,rand:()=>number,low=false){
 const texture=new T.DataTexture(Uint8Array.from({length:128*128},()=>rand()*256),128,128,T.RedFormat)
 texture.wrapS=texture.wrapT=T.RepeatWrapping
 texture.minFilter=texture.magFilter=T.LinearFilter
 texture.needsUpdate=true
 const pivot=new T.Matrix4()
 const cloud=new T.InstancedMesh(new T.PlaneGeometry(),plume(time,texture,false),fires.length)
 const spread=low?0:1
 const flame=new T.InstancedMesh(new T.PlaneGeometry(),plume(time,texture,true),(spread*2+1)*fires.length)
 cloud.frustumCulled=flame.frustumCulled=false
 cloud.renderOrder=3;flame.renderOrder=4
 const points:number[]=[],heat:number[]=[]
 fires.forEach(({x,y,z,w},i)=>{
  cloud.setMatrixAt(i,pivot.makeScale(7.8*w,(8+rand()*6)*w,1).setPosition(x,y,z))
  for(let j=-spread;j<=spread;j++){
   const r=w*(j===0?1:.4+.45*rand())
   flame.setMatrixAt((spread*2+1)*i+j+spread,pivot.makeScale((low?2.38:1.86)*r,r*(1.86+rand()),1).setPosition(x+j*.52*w,y-.078,z+.25*w))
  }
  for(let j=0;j<(low?10:28);j++){
   points.push(x+(rand()-.5)*2.6*w,y,z+(rand()-.5)*2.6*w)
   heat.push(rand(),rand(),w)
  }
 })
 const embers=new T.BufferGeometry()
 embers.setAttribute('position',new T.Float32BufferAttribute(points,3))
 embers.setAttribute('heat',new T.Float32BufferAttribute(heat,3))
 const ash=new T.Points(embers,new T.ShaderMaterial({
  uniforms:{time},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`
   uniform float time;
   attribute vec3 heat;
   varying float opacity;
   void main(){
    float p=fract(heat.x+time*(.26+.15*heat.y));
    vec3 a=position;
    a.y+=p*heat.z*(3.+4.3*heat.y);
    a.x+=p*p*heat.z*2.1+.37*sin(time*3.+position.z*8.);
    opacity=sin(3.14159*p);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(a,1.);
    gl_PointSize=clamp(opacity*heat.z*59./max(.1,gl_Position.w),1.,6.);
   }`,
  fragmentShader:`
   varying float opacity;
   void main(){
    float d=length((gl_PointCoord-.5)*vec2(1.27,.85));
    gl_FragColor=vec4(1.,.38,.044,opacity*(1.-smoothstep(.1,.49,d)));
   }`
 }))
 ash.renderOrder=5
 group.add(ash,cloud,flame)
 return texture
}

// Burn scars, contact shadow and pulsing reflected firelight share a plane.
export function scorch(time:T.IUniform<number>){
 return new T.ShaderMaterial({
  transparent:true,depthWrite:false,uniforms:{time},
  vertexShader:`varying vec2 p;
   varying vec3 data;
   void main(){
    p=uv*2.-1.;data=instanceColor;
    gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
   }`,
  fragmentShader:`
   varying vec2 p;
   varying vec3 data;
   uniform float time;
   void main(){
    float r=length(p)+.052*cos(p.x*21.)*sin(p.y*27.);
    float k=data.r*(1.-smoothstep(.02,.53,r))*(.59+.22*sin(time*8.+data.g));
    gl_FragColor=vec4(mix(vec3(.014,.008,.02),vec3(1.,.152,.017),k),data.b*(1.-smoothstep(.22,1.,r)));
    #include <colorspace_fragment>
   }`
 })
}
