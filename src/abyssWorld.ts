import * as T from 'three'
import {Forge,gold,ember,iron,black,brass} from './meshForge'
import type {Enemy} from './game'

function approach(){
 const f=new Forge()
 let seed=1591
 const rand=()=>(seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296
 for(const s of [-1,1]){
  for(let i=0;i<94;i++){
   const d=8+rand()*86,x=s*(6.6+.54*d+rand()*9),r=rand()*2.65+.52
   const h=1+rand()**2*10
   f.rod([x,-2,-d],[x-s*.76,h,-d-1],r,rand()>.55?0x34192b:0x262233,r*.85,6)
   f.rod([x-s*.76,h,-d-1],[x-s*.31,h+r,-d-1],r*.85,0x433346,.62*r,6)
   if(i%3===0)f.rod([x-s*r,1,-d],[x-s*(r*.82+.73),h,-d-1],.084,ember,.009,5)
  }
  for(let i=0;i<9;i++){
   const d=14+i*8.8,x=s*(5.7+.52*d),z=-d
   const height=i%3===1?11.2:4.8
   f.rod([x,.4,z],[x,height,z],1.38,0x231b32,.72,8)
   for(const y of [1.3,1.9,height-.84,height]){
    f.rod([x,y,z],[x,y+.24,z],1.29,brass,1.46,8)
    f.rod([x,y+.24,z],[x,y+.31,z],1.45,gold,1.45,8)
   }
   f.rod([x,height+.26,z],[x,height+1,z],.82,iron,1.58,8)
   f.rod([x,height+1,z],[x,height+1.16,z],1.54,ember,1.54,8)
   for(let k=-1;k<=1;k++){
    f.rod([x+k*.76,height+1,z],[x+k*1.07,height+3.21-rand(),z-.31],.397,ember,.008,5)
    f.rod([x+k*.76,height+1,z+.25],[x+k*.83,height+2.3,z+.14],.267,0xffca4c,.01,5)
   }
   if(i%3===1){
    f.rod([x,1,z-1.77],[x,18,z-1.77],.13,gold)
    f.rod([x,17.6,z-1.77],[x,19.6,z-1.77],.38,gold,0,5)
    f.rod([x-s*3.31,16.83,z-1.77],[x,16.83,z-1.77],.077,gold)
    f.box([x-s*1.66,13.37,z-1.77],[2.7,6.66,.1],0x7b0819)
    for(let j=-2;j<=2;j++){
     const px=x-s*1.66+j*.54
     f.rod([px,10.06,z-1.77],[px,9.32-.38*Math.cos(j),z-1.77],.32,0x74091a,0,4)
     f.box([px,10.39,z-1.68],[.55,.078,.04],gold)
    }
    for(const k of [-1,1])f.box([x-s*1.66+k*1.24,13.37,z-1.69],[.074,6.66,.09],gold)
    f.box([x-s*1.66,13.51,z-1.63],[1.6,1.6,.11],brass,0,Math.PI/4)
    f.box([x-s*1.66,13.51,z-1.52],[1.28,1.28,.08],black,0,Math.PI/4)
    f.box([x-s*1.66,13.51,z-1.44],[.73,.73,.08],gold,0,Math.PI/4)
    for(const dy of [-1,1]){
     f.box([x-s*1.66,13.51+dy*1.68,z-1.62],[.38,.38,.08],gold,0,Math.PI/4)
     f.box([x-s*1.66,13.51+dy*2.21,z-1.62],[.056,1.13,.08],brass)
    }
   }
  }
  for(let j=0;j<230;j++){
   const d=rand()*75+8,x=s*(d*.23+rand()*22),w=.095+.34*rand()
   f.rod([x,1,-d],[x-.05,1+rand()*.3,-d],w,j%4?iron:0x201722,w*.67,5)
  }
 }
 return f.finish('abyss-causeway')
}

export function buildAbyss(root:T.Group,sky:T.Texture,grain:T.Texture,front:T.IUniform<T.Vector4>){
 const t={value:0}
 sky.colorSpace=T.SRGBColorSpace
 sky.wrapS=T.MirroredRepeatWrapping
 const dome=new T.Mesh(new T.SphereGeometry(470,48,28),new T.ShaderMaterial({
  uniforms:{sky:{value:sky},grain:{value:grain},front},side:T.BackSide,depthWrite:false,
  vertexShader:`varying vec3 dir;void main(){
    dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`uniform sampler2D sky,grain;uniform vec4 front;varying vec3 dir;
   void main(){
    vec3 d=normalize(dir);
    vec2 uv=vec2(.5+atan(d.x,-d.z)/2.03,.407+asin(clamp(d.y,-1.,1.))*1.31);
    vec3 c=texture2D(sky,uv).rgb;
    if(front.x>0.){
     vec2 p=(uv-vec2(.71,.718))*vec2(2.36,1.);
     float r=length(p),heat=.34*front.x+.42*front.y+.24*front.z;
     // Noise stretched along the rays of the eclipse corona. Preserve the
     // dark core and the keep's roofline at the far end of the causeway.
     float n=texture2D(grain,.09*p/max(.045,r)+vec2(.0018*front.w,-.041*r)).r;
     float flare=smoothstep(.086,.116,r)*(1.-smoothstep(.119,.234+.13*n,r));
     vec3 night=vec3(c.r*.68+c.b*.17,c.g*.47,c.b*.86+c.r*.39);
     c=mix(c,night,heat*smoothstep(.28,.51,uv.y));
     c+=mix(vec3(.52,.036,.32),vec3(1.16,.47,.023),front.z)*heat*flare*(.12+n*n);
     c+=vec3(.38,.026,.04)*front.z*(1.-smoothstep(.002,.131,length(uv-vec2(.5,.34))));
    }
    c=mix(c,vec3(.021,.005,.038),smoothstep(.85,1.,uv.y));
    gl_FragColor=vec4(c,0.);
    #include <colorspace_fragment>
   }`
 }))
 dome.position.y=7
 dome.renderOrder=-100
 const stones=approach()
 const rock=stones.getObjectByName('body') as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>
 rock.material=rock.material.clone()
 rock.material.onBeforeCompile=shader=>{
  shader.uniforms.grain={value:grain}
  shader.vertexShader='varying vec3 basalt;\n'+shader.vertexShader.replace('#include <begin_vertex>',
   '#include <begin_vertex>\nbasalt=position;')
  shader.fragmentShader='varying vec3 basalt;uniform sampler2D grain;\n'+shader.fragmentShader.replace(
   '#include <color_fragment>',`#include <color_fragment>
   vec2 p=vec2(basalt.x+basalt.z*.76,basalt.y);
   float ridge=texture2D(grain,p*vec2(.022,.004)).r;
   float cracks=texture2D(grain,p*.009+.012*ridge).r;
   float dust=texture2D(grain,p*.13).r;
   diffuseColor.rgb*=.24+ridge*.37+cracks*.55+dust*.37;
   float heat=(1.-smoothstep(.01,.053,abs(cracks-.57)))*(1.-smoothstep(1.,6.,basalt.y));
   totalEmissiveRadiance+=vec3(.52,.064,.025)*heat;
   `)
 }
 const flames=stones.getObjectByName('energy') as T.Mesh<T.BufferGeometry,T.MeshBasicMaterial>
 flames.material=flames.material.clone()
 flames.material.onBeforeCompile=shader=>{
  shader.uniforms.t=t
  shader.vertexShader='uniform float t;\n'+shader.vertexShader.replace('#include <begin_vertex>',
   `#include <begin_vertex>
    float height=position.y-(position.y<10.?5.84:12.24);
    float phase=t*5.+position.z*.65+position.x;
    float flicker=sin(phase)+.4*sin(phase*2.7);
    float tip=smoothstep(.28,1.42,height);
    transformed.x+=.28*tip*flicker;
    transformed.y+=.34*tip*sin(phase*2.);
   `)
 }
 root.add(dome,stones)
 const plain=new T.Mesh(new T.PlaneGeometry(226,212).rotateX(-Math.PI/2),new T.ShaderMaterial({
  uniforms:{grain:{value:grain},t,front},transparent:true,
  vertexShader:`varying vec2 p;void main(){
    p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`uniform sampler2D grain;uniform float t;uniform vec4 front;varying vec2 p;
   float n(vec2 q){return texture2D(grain,q).r;}
   void main(){
    float nearEdge=abs(p.x)+p.y*.42;
    float distance=length(p);
    float weather=n(p*.0024),stone=n(p*.042),ash=n(p*.131);
    vec2 q=p/vec2(3.4,2.6)+.016*stone;
    q.x+=.5*mod(floor(q.y),2.);
    vec2 joints=abs(fract(q)-.5);
    float bevel=smoothstep(.466,.494,max(joints.x,joints.y));
    float rock=n(floor(q)*.004);
    float outer=smoothstep(.3,5.,nearEdge+weather*2.);
    vec3 floorColor=mix(vec3(.156,.111,.126),vec3(.054,.021,.052),outer);
    floorColor*=.21+ash*.34+rock*.25+weather*.27+stone*.47;
    floorColor*=1.-bevel*.62;
    float ridge=abs(n(p*.0046+vec2(weather*.005))+.031*ash+.052*stone-.532);
    float stream=abs(nearEdge-2.93-1.63*weather-.34*stone);
    float edge=min(stream*.112,ridge);
    float glow=(1.-smoothstep(.007,.03,edge))*outer;
    float heat=1.-smoothstep(.016,.192,edge);
    float wave=.77+.27*sin(2.1*t+weather*4.+p.y*.33);
    floorColor+=vec3(1.64,.182,.009)*glow*wave+vec3(.35,.036,.003)*heat*outer;
    floorColor+=vec3(.17,.046,.011)*smoothstep(.61,.84,weather)*(.42+stone);
    // The lava advances from the broken outer stones into the central joints.
    float breach=smoothstep(-.2,4.,nearEdge+4.4*front.x+4.*front.y+10.*front.z);
    float seam=bevel*smoothstep(.13,.83,heat+weather*.54);
    floorColor+=vec3(1.06,.085,.026)*front.x*breach*(1.-outer)*wave*((1.-smoothstep(.002,.018,ridge))+.73*seam+heat*.12);
    floorColor+=vec3(.57,.16,.027)*front.z*glow;
    // Red grazing light rakes the raised joints on the route to the gate.
    float lip=smoothstep(.40,.461,joints.y)*(1.-bevel)*step(.5,fract(q.y));
    float obsidian=abs(rock-.53)*1.42+.34*weather;
    float path=(1.-outer)*(1.-smoothstep(26.,70.,distance));
    floorColor*=1.-.34*path;
    floorColor+=vec3(.26,.045,.009)*(lip+heat*.33)*path*(obsidian+.2);
    float mirrored=exp(-abs(p.x+.52*p.y+1.4*stone)*.23);
    floorColor+=vec3(.78,.116,.008)*mirrored*path*(.04+smoothstep(.62,.95,ash+.3*obsidian))*(1.-bevel);
    floorColor=mix(floorColor,vec3(.17,.057,.083),smoothstep(41.,94.,distance));
    gl_FragColor=vec4(floorColor,1.-smoothstep(84.,103.,distance));
    #include <colorspace_fragment>
   }`
 }))
 plain.position.y=1
 plain.renderOrder=-10
 root.add(plain)
 const ash=new T.BufferGeometry()
 const sparks=Array.from({length:620},(_,i)=>[Math.sin(i*484.21)*36,1.01+(i*1.345)%16,-6-(i*1.78)%54])
 ash.setAttribute('position',new T.Float32BufferAttribute(sparks.flat(),3))
 root.add(new T.Points(ash,new T.ShaderMaterial({
  uniforms:{t,front},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`uniform float t;uniform vec4 front;varying float a;void main(){
   vec3 p=position;
   p.y=1.+mod(p.y+t*(1.3+.45*cos(p.x)),16.);
   p.x+=cos(p.y+p.z+t*.79)*.36;
   a=(.77+.23*sin(t*4.6+p.z))*(1.-smoothstep(5.,17.,p.y));
   a*=1.+.53*front.y+.43*front.z;
   gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
   gl_PointSize=clamp(156.*a/gl_Position.w,1.,7.);
  }`,
  fragmentShader:`varying float a;void main(){
   vec2 d=gl_PointCoord-.5;
   gl_FragColor=vec4(1.,.41,.051,a*(1.-smoothstep(.16,.51,length(d*vec2(1.6,1.)))));
  }`
 })))

 const beam=new T.ShaderMaterial({
  uniforms:{t},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`varying float v;void main(){
    v=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`uniform float t;varying float v;void main(){
    float a=pow(.5+.5*cos(v*31.+t*6.),6.);
    gl_FragColor=vec4(.59+.34*a,.077+.33*a,1.,.68+.32*a);
   }`
 })
 const tube=new T.CylinderGeometry(.073,.073,1,6).rotateX(Math.PI/2)
 const links=[new T.Mesh(tube,beam),new T.Mesh(tube,beam)]
 root.add(...links)
 const from=new T.Vector3(),to=new T.Vector3()
 return (seconds:number,units:Enemy[],reduced:boolean)=>{
  t.value=reduced?0:seconds
  const boss=units.find(e=>e.def.isBoss)??units.find(e=>e.miniBoss)
  let i=0
  for(const ward of units){
   if(ward.id!=='abyss_ward'||i>=links.length)continue
   const mesh=links[i++]
   from.set(ward.x,ward.y,ward.z)
   if(boss)to.set(boss.x,boss.y+(boss.id==='demon_emperor'?7.1:5.64),boss.z+3.31)
   else to.set(ward.track*4,1.12,-35)
   mesh.visible=true
   mesh.position.lerpVectors(from,to,.5)
   mesh.lookAt(to)
   mesh.scale.z=from.distanceTo(to)
  }
  for(;i<links.length;i++)links[i].visible=false
 }
}
