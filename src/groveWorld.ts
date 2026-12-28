import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import type {Enemy} from './game'
import balance from './balance.json'

export function buildGrove(group:T.Group,grain:T.Texture,sky:T.Texture,front:T.IUniform<T.Vector4>,initialLow=false){
 sky.colorSpace=T.SRGBColorSpace
 sky.wrapS=T.MirroredRepeatWrapping
 const dome=new T.Mesh(new T.SphereGeometry(460,48,28),new T.ShaderMaterial({
  uniforms:{sky:{value:sky},front},side:T.BackSide,depthWrite:false,
  vertexShader:`varying vec3 dir;
   void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`uniform sampler2D sky;uniform vec4 front;varying vec3 dir;
   void main(){
    vec3 d=normalize(dir);
    vec2 uv=vec2(.517+atan(d.x,-d.z)/2.06,.505+asin(clamp(d.y,-1.,1.))*1.24);
    vec3 c=texture2D(sky,uv).rgb;
    if(front.x>0.){
     // Shift the moonlit canopy to indigo, but leave the poison tell green.
     float moon=length((uv-vec2(.679,.727))*vec2(1.6,1.));
     vec3 night=vec3(c.b*.45+c.r,c.g*.26,c.b*.91+c.g*.27);
     c=mix(c,night,.42*front.x+.51*front.y);
     float ray=smoothstep(.055,.42,c.b)*(1.-smoothstep(.10,.44,moon));
     c=mix(c,vec3(c.b*1.16,c.g*.43,c.b*.41),front.z*ray);
     c+=vec3(.28,.027,.059)*front.z*(1.-smoothstep(.07,.21,moon));
    }
    gl_FragColor=vec4(mix(c,vec3(.004,.025,.04),smoothstep(.9,1.,uv.y)),0.);
    #include <colorspace_fragment>
   }`
 }))
 dome.position.y=7
 dome.renderOrder=-100
 group.add(dome)
 const t={value:0},poison={value:0}
 const floor=new T.Mesh(new T.PlaneGeometry(240,240).rotateX(-Math.PI/2),new T.ShaderMaterial({
  uniforms:{grain:{value:grain},t,poison,front},
  vertexShader:`varying vec2 p;
    void main(){p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`uniform sampler2D grain; uniform float t,poison; uniform vec4 front; varying vec2 p;
    float n(vec2 uv){return texture2D(grain,uv).r;}
    void main(){
     float d=length(p);
     float root=n(p*.0028),fine=n(p*.09),dust=n(p*.25),moss=n(p*.014+root*.005);
     float edge=smoothstep(2.,12.,abs(p.x+sin(p.y*.23)*1.55)+root*6.+p.y*.146);
     vec3 c=mix(vec3(.058,.116,.136),vec3(.004,.082,.051),edge);
     c*=.12+.56*fine+.28*dust+.7*moss;
     c+=vec3(.008,.086,.046)*smoothstep(.58,.82,moss)*edge;
     float stream=(1.-smoothstep(.05,.13,abs(root+.04*fine-.43)))*(1.-edge);
     c=mix(c,vec3(.013,.204,.21)*(.45+n(p*vec2(.012,.048)+vec2(0.,.0009*t))),stream*.58);
     float fog=n(p*.004+vec2(.001*t,0.))*.66+.34*n(p*.0016+vec2(0.,t*.0006));
     c+=mix(vec3(.03,.24,.196),vec3(.24,.43,.027),poison)*smoothstep(.41,.81,fog)*.53;
     c=mix(c,vec3(.02,.49,.46),smoothstep(34.,102.,d));
     c=mix(c,vec3(c.b*.57,c.g*.31,c.b*.88),(.39*front.x+.48*front.y)*(1.-poison));
     c+=vec3(.16,.015,.05)*front.z*stream*(1.-poison)*fog;
     // Moon reflected through broken pools and patches of water lilies.
     float ribbon=abs(p.x+.36*p.y+1.4*(root-.5));
     float wrinkle=n(p*vec2(.006,.054)+vec2(0.,t*.002));
     float fleck=smoothstep(.49,.86,wrinkle+.18*(dust-.5));
     float pool=exp(-ribbon*.29)*(.39+.61*stream)*(1.-smoothstep(23.,61.,d));
     c*=.69+.29*root+.11*fine;
     c+=mix(vec3(.24,.71,.61),vec3(.4,.62,.13),poison)*pool*(.11+.89*fleck);
     float mossEdge=abs(root+.22*fine+.046*dust-.7);
     c+=vec3(.029,.18,.112)*(1.-smoothstep(.002,.026,mossEdge))*moss*edge;
     gl_FragColor=vec4(c,1.-smoothstep(64.,101.,d));
     #include <colorspace_fragment>
    }`,transparent:true
 }))
 floor.position.y=1
 floor.renderOrder=-10
 group.add(floor)

 // Keep roots clear of the paths. Bake the forest into two static draw calls.
 let seed=844
 const rand=()=>(seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296
 function canopy(low:boolean){
  const parts:T.BufferGeometry[][]=[[],[]]
  function add(g:T.BufferGeometry,c:number,lit=false){
   const rgb=new T.Color(c),data=new Float32Array(g.attributes.position.count*3)
   for(let i=0;i<data.length;i+=3)rgb.toArray(data,i)
   g.setAttribute('color',new T.BufferAttribute(data,3))
   parts[Number(lit)].push(g)
  }
  const oval=(x:number,y:number,z:number,w:number,h:number,d:number,c:number,lit=false,a=0)=>
   add(new T.SphereGeometry(1,low?5:7,low?(w>.7?3:2):4).scale(w,h,d).rotateZ(a).translate(x,y,z),c,lit)
  const vine=(p:number[][],r:number,c:number)=>
   add(new T.TubeGeometry(new T.CatmullRomCurve3(p.map(v=>new T.Vector3(...v))),low?7:10,r,low?4:6),c)
  for(const sign of [-1,1]){
   for(let i=0;i<9;i++){
    const z=-13-6.2*i-rand()*2,x=sign*(10-z*.42+rand()*2),w=2.2+rand()*2
    const bark=i%2?0x21223a:0x142832
    vine([[x,0,z],[x+sign*2,6,z],[x,14,z-2],[x-sign*7,25,z-4]],w,bark)
    for(let k=0;k<5;k++){
     const b=x+rand()*w*2-w,r=z+rand()*w*2-w
     vine([[b-sign*(3+rand()*3),.58,r+rand()*5],[b-sign*2,2,r+1],[b+sign*1.5,7,r],[b,14,r-2]],.28+rand()*.6,k%2?0x293740:bark)
    }
    for(let k=0;k<4;k++){
     const b=x-sign*(rand()*4+w),h=7+rand()*9
     vine([[b+sign*4,22,z],[b,17,z],[b-.49,h+2,z+.5],[b+.3,h,z]],.06,0x305138)
     if(k===0||i<3)for(let j=0;j<9;j++){
      const a=j%2?1:-1
      oval(b+.28-j*.081+a*.105,h+j*.21,z+j*.05,.081,.29,.06,j%3?0x62bb7d:0x316855,false,a*.51)
     }
    }
    for(let k=0;k<6;k++){
     const b=x-sign*(w+rand()*.49),h=2.1+k*.52+rand()*.5,r=.34+rand()*.67
     oval(b,h,z+w*.76,r,r*.11,r*.79,0xff78d2,true)
     oval(b,h+r*.097,z+w*.76,r*.962,r*.22,r*.79,0x932661)
    }
   }
   for(let i=0;i<73;i++){
    const z=-8-rand()*49,x=sign*(4.9-z*.49+rand()*4),h=rand()**2*1.7
    oval(x,1,z,1.6,h+.25,1.3,i%2?0x153440:0x146853)
    for(let j=0;j<3;j++)oval(x-.6+rand()*1.2,1+h,z,.17,.38+rand()*.63,.14,j===0?0x47af64:0x117468,false,rand()*2-1)
    if(i%3)continue
    for(let j=0;j<3;j++){
     const b=x-sign*(1.35+rand()),a=.24+rand()*.56,r=z+rand()
     oval(b,1+a*.43,r,.06,a*.7,.06,0xdbc9ed)
     oval(b,1+a,r,a*.63,a*.13,a*.61,0xffaddd,true)
     oval(b,1+a*1.09,r,a*.59,a*.25,a*.59,0xd82096)
    }
   }
  }
  for(let i=0;i<400;i++){
   const z=-6-rand()*44,x=(rand()-.5)*(16-z)
   oval(x,1.009,z,.04+rand()*.16,.034,.11,i%4===0?0xbc4282:0x2f705b,false,.1)
  }
  return parts.map(geos=>{
   const merged=mergeGeometries(geos)
   geos.forEach(g=>g.dispose())
   return merged
  })
 }
 const bark=new T.MeshLambertMaterial({vertexColors:true})
 bark.onBeforeCompile=shader=>{
  shader.uniforms.grain={value:grain}
  shader.vertexShader='varying vec3 tree;\n'+shader.vertexShader.replace('#include <begin_vertex>',
   '#include <begin_vertex>\ntree=position;')
  shader.fragmentShader='varying vec3 tree;uniform sampler2D grain;\n'+shader.fragmentShader.replace(
   '#include <color_fragment>',`#include <color_fragment>
   vec2 p=vec2(tree.x+.63*tree.z,tree.y);
   float moss=texture2D(grain,p*.007).r;
   p.x+=sin(tree.y*.67)*.5+moss*.52;
   float stripe=texture2D(grain,p*vec2(.035,.003)).r;
   float grainy=texture2D(grain,p*.091).r;
   diffuseColor.rgb*=.18+stripe*stripe*1.21+grainy*.61;
   diffuseColor.rgb+=vec3(.012,.096,.046)*smoothstep(.54,.88,moss*grainy+stripe*.26);
   `)
 }
 // Both tiers consume the same sequence so trunks, vines, blooms and
 // specks keep their positions when the player changes quality.
 const tiers=new Map<boolean,T.BufferGeometry[]>()
 function shapes(low:boolean){
  let geos=tiers.get(low)
  if(!geos){
   seed=844
   geos=canopy(low)
   tiers.set(low,geos)
  }
  return geos
 }
 const forest=shapes(initialLow).map((geo,i)=>{
  const mesh=new T.Mesh(geo,i?new T.MeshBasicMaterial({vertexColors:true}):bark)
  group.add(mesh)
  return mesh
 })

 const dust=new T.BufferGeometry()
 const specks=Array.from({length:520},()=>[(rand()-.5)*54,1+rand()**2*14,-6-rand()*47])
 dust.setAttribute('position',new T.Float32BufferAttribute(specks.flat(),3))
 group.add(new T.Points(dust,new T.ShaderMaterial({
  uniforms:{t},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`uniform float t;varying float a;
   void main(){
    vec3 p=position;
    a=.6+.4*sin(p.x+t*1.45+p.z);
    p.xy+=vec2(sin(p.y+t*.53),sin(p.z+t*.78)*.42);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    gl_PointSize=clamp(158.*a/gl_Position.w,1.,12.);
   }`,
  fragmentShader:`varying float a;void main(){
    gl_FragColor=vec4(.72,1.,.24,a*(1.-smoothstep(.03,.5,length(gl_PointCoord-.5))));
   }`
 })))
 const fog=new T.ShaderMaterial({
  uniforms:{grain:{value:grain},t,poison,front},transparent:true,depthWrite:false,
  vertexShader:`varying vec2 p;void main(){
    p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`uniform sampler2D grain;uniform float t,poison;uniform vec4 front;varying vec2 p;
   void main(){
    float f=texture2D(grain,p*vec2(.058,.018)+vec2(t*.0016,0.)).r;
    float v=texture2D(grain,p*.03+vec2(-t*.0008,t*.00035)).r;
    float a=smoothstep(.29,.85,.65*f+.35*v)*smoothstep(0.,.19,p.y)*(1.-smoothstep(.12,.84,p.y));
    vec3 veil=mix(vec3(.12,.86,.83),vec3(.51,.23,.93),.37*front.x+.63*front.y);
    veil=mix(veil,vec3(.93,.19,.46),front.z*f);
    gl_FragColor=vec4(mix(veil,vec3(.68,.93,.16),poison),a*(.26+poison*.31));
   }`
 })
 for(const z of [-14,-26,-43,-58]){
  const bank=new T.Mesh(new T.PlaneGeometry(72,6),fog)
  bank.position.set(0,4,z)
  group.add(bank)
 }
 const circles:T.Mesh[]=[]
 const seal=new T.RingGeometry(0,2.8,64).rotateX(-Math.PI/2)
 const rune=new T.ShaderMaterial({
  uniforms:{t},transparent:true,depthWrite:false,side:T.DoubleSide,
  vertexShader:`varying vec2 p;void main(){
    p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`uniform float t;varying vec2 p;
   void main(){
    float r=length(p),s=atan(p.y,p.x)+t*.42;
    float ring=min(abs(r-2.25),abs(r-1.52));
    float petal=abs(r-1.92-.29*cos(12.*s));
    float a=1.-smoothstep(.015,.075,min(ring,petal));
    gl_FragColor=vec4(mix(vec3(.54,.03,.98),vec3(1.,.8,1.),a),max(a,.79*(1.-smoothstep(1.,2.8,r))));
   }`
 })
 return (time:number,enemies:Enemy[],toxic:boolean,reduced:boolean,low=false)=>{
  const geos=shapes(low)
  forest[0].geometry=geos[0];forest[1].geometry=geos[1]
  t.value=reduced?0:time
  poison.value=Number(toxic)
  let i=0
  for(const e of enemies)if(e.id==='shade'&&e.hidden&&!e.arrival){
   if(i===circles.length){
    const disc=new T.Mesh(seal,rune)
    group.add(disc)
    circles.push(disc)
   }
   const disc=circles[i++]
   disc.visible=true
   disc.position.set(e.x,1.08,e.z)
   disc.scale.setScalar(reduced?1:.77+.3*e.age/balance.grove.ambushDelay)
  }
  for(;i<circles.length;i++)circles[i].visible=false
 }
}
