import * as T from 'three'
import {Forge,gold,gilt,teak} from './meshForge'

// The corner lift and raised ridge are part of each tiled roof surface.
function roof(f:Forge,y:number,r:number){
 const tiles=0x0c5b68
 for(const a of [0,Math.PI/2,Math.PI,Math.PI*1.5]){
  const side=new T.PlaneGeometry(2,1,12,4)
  const p=side.attributes.position
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),v=.5-p.getY(i),s=.18+.82*v
   p.setXYZ(i,x*r*s,y+r*(.73*(1-v)**2+.196*x**4*v),s*r)
  }
  side.rotateY(a)
  side.computeVertexNormals()
  f.add(side,tiles)
  const corner=(x:number,h:number,z:number):[number,number,number]=>[
   (x*Math.cos(a)+z*Math.sin(a))*r,y+h*r,(z*Math.cos(a)-x*Math.sin(a))*r]
  f.curve([corner(-1,.2,1),corner(-.53,.016,1),corner(0,0,1),corner(.53,.016,1),corner(1,.2,1)],.083,gold)
  f.curve([corner(.18,.73,.18),corner(.63,.25,.63),corner(.91,.16,.91),corner(1.13,.32,1.13)],.12,gold)
  for(let k=-6;k<=6;k++){
   const x=k/7
   f.curve([corner(x*.18,.735,.18),corner(x*.59,.186+.1*x**4,.59),corner(x,.2*x**4,1)],.051,0x14404d,6)
  }
  const tip=corner(.88,.04,.88)
  f.oval([tip[0],tip[1]-.49,tip[2]],[.25,.44,.25],0xffad42,1)
 }
}

function pavilion(){
 const f=new Forge(),stone=0x594c69
 f.rod([0,-16,0],[0,0,0],.12,stone,7,9)
 for(let i=0;i<17;i++){
  const a=2*Math.PI*i/17,d=5+.9*Math.sin(i*12.4)
  const x=Math.cos(a)*d,z=Math.sin(a)*d
  f.rod([x*.66,-4-(i%5)*1.79,z*.66],[x,0,z],.2,i%2?stone:0x907789,2.2,5)
  f.rod([x*1.05,-2-(i%4)*1.41,z*1.05],[x*1.27,0,z*1.27],.045,i%2?0x12575d:0x27444b,.89,5)
  f.oval([x,0,z],[2.33,.66,2.52],0x26746d)
 }
 f.rod([0,-.22,0],[0,.66,0],6.42,0xbcb1b5,6.77,8)
 f.rod([0,.66,0],[0,.83,0],6.78,gilt,6.73,8)
 for(const s of [-1,1])for(const j of [-1,1]){
  f.rod([s*3.36,.77,j*3.36],[s*3.36,5.53,j*3.36],.34,teak,.27)
  for(const h of [1.32,4.82])f.rod([s*3.36,h,j*3.36],[s*3.36,h+.3,j*3.36],.41,gold)
  f.box([s*2.1,2.92,j*2.09],[.37,4,1.45],0xba3430)
 }
 f.box([0,5.39,0],[8.9,.53,8.9],teak)
 f.box([0,5.09,0],[8.52,.14,8.52],gold)
 f.box([0,5.58,0],[9.72,.13,9.72],0x094a57)
 for(const s of [-1,1]){
  const x=6.18*s,z=s*.65
  f.curve([[x,0,z],[x-1.2*s,2.1,z],[x+.72*s,3.06,z],[x+.98*s,4.88,z-.5]],.23,teak)
  for(let j=0;j<5;j++){
   const y=2.31+j*.58,dx=s*(j%2?1.71:-.89)
   f.rod([x,y-.82,z],[x+dx,y,z],.15,teak,.08)
   f.oval([x+dx,y,z],[2.26-j*.22,.42,1.61],j%2?0x135448:0x113445)
   f.oval([x+dx+.36,y+.24,z+.46],[1.46-j*.1,.31,1.1],0x357054)
  }
 }
 roof(f,5.67,5.75)
 f.box([0,9.12,0],[3.93,2.32,3.93],teak)
 for(let i=-2;i<3;i++)f.box([i*.63,9.32,1.99],[.41,1.02,.16],0xffad42)
 roof(f,10.23,3.93)
 f.rod([0,12.61,0],[0,15.82,0],.37,gold,.02)
 f.oval([0,13.66,0],[.54,.6,.54],gilt)
 for(let j=0;j<12;j++){
  const a=2*Math.PI*j/12,x=5.98*Math.cos(a),z=5.98*Math.sin(a)
  f.rod([x,.68,z],[x,1.94,z],.18,teak)
  f.oval([x,1.94,z],[.24,.25,.24],gold)
  f.rod([x,1.56,z],[5.98*Math.cos(a+Math.PI/6),1.56,5.98*Math.sin(a+Math.PI/6)],.082,teak)
 }
 return f.finish('sky-pavilion')
}

export function buildHeaven(root:T.Group,sky:T.Texture,noise:T.Texture,front:T.IUniform<T.Vector4>){
 sky.colorSpace=T.SRGBColorSpace
 sky.wrapS=T.MirroredRepeatWrapping
 const clock={value:0}
 const dome=new T.Mesh(new T.SphereGeometry(470,48,28),new T.ShaderMaterial({
  uniforms:{sky:{value:sky},grain:{value:noise},front},side:T.BackSide,depthWrite:false,
  vertexShader:`varying vec3 dir;
   void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`uniform sampler2D sky,grain;uniform vec4 front;varying vec3 dir;
   void main(){
    vec3 d=normalize(dir);
    float h=asin(clamp(d.y,-1.,1.));
    vec2 uv=vec2(.5+atan(d.x,-d.z)/1.79,.31+h*.99);
    vec3 c=texture2D(sky,uv).rgb;
    // Deep blue behind the white flying ranks and long sunlit cirrus.
    float layer=smoothstep(.08,.3,h)*(1.-smoothstep(.52,.88,h));
    vec2 wind=vec2(uv.x*.038+front.w*.00014,h*.26+.02*sin(uv.x*10.));
    float curl=texture2D(grain,wind).r+.34*texture2D(grain,wind*2.7).r;
    c*=mix(vec3(1.),vec3(.48,.63,.88),layer);
    c+=vec3(.22,.16,.13)*smoothstep(.88,1.28,curl)*layer;
    if(front.x>0.){
     // Lower the value behind white flying units. The wisps follow the
     // star paths in the panorama and stay behind every flight lane.
     float night=.37*front.x+.43*front.y+.2*front.z;
     c=mix(c,vec3(.035,.011,.137)+c*vec3(.48,.18,.31),night);
     float t=front.w*.095;
     float u=uv.x+.068*h;
     float thread=texture2D(grain,vec2(.47*u-.003*t,.025*h)).r;
     float crest=h-.326-.09*sin(8.3*u+t)-.036*sin(25.*u-t);
     float ribbon=smoothstep(-.031,.009,crest)*(1.-smoothstep(.012,.218,crest));
     float curl=1.-smoothstep(.002,.017,abs(crest-.006));
     vec3 color=mix(vec3(.08,.85,.74),vec3(.99,.285,.17),front.z);
     c+=color*(ribbon*(.1+.43*thread)+.22*curl)*night;
     c+=vec3(.31,.041,.14)*front.z*(1.-smoothstep(-.06,.19,h));
    }
    c=mix(c,vec3(.018,.039,.176),smoothstep(.89,1.03,uv.y));
    c=mix(c,vec3(.67,.59,.89),1.-smoothstep(-.06,.073,uv.y));
    gl_FragColor=vec4(c,0.);
    #include <colorspace_fragment>
   }`
 }))
 dome.position.y=7
 dome.renderOrder=-100
 root.add(dome)
 const falls=new T.ShaderMaterial({
  transparent:true,side:T.DoubleSide,depthWrite:false,
  uniforms:{t:clock,grain:{value:noise}},
  vertexShader:`varying vec2 p;void main(){
    p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`varying vec2 p;uniform float t;uniform sampler2D grain;
   void main(){
    float w=texture2D(grain,vec2(.09*p.x,.05*p.y+t*.03)).r;
    float a=smoothstep(.06,.87,p.y)*(1.-smoothstep(.21,.5,abs(p.x-.5)));
    gl_FragColor=vec4(.77,.95,1.,a*(.32+.67*w));
   }`
 })
 const temple=pavilion()
 const islands=[[-38,1,-49,1.03],[44,4,-56,1.1],[-24,-5,-81,.67],[27,-6,-91,.87]].map(([x,y,z,s],i)=>{
  const isle=temple.clone()
  isle.scale.setScalar(s)
  isle.position.set(x,y,z)
  isle.rotation.y=i%2?-.42:.32
  const stream=new T.Mesh(new T.PlaneGeometry(2.67,31),falls)
  stream.position.set(1.3,-15.45,7.59)
  isle.add(stream)
  root.add(isle)
  return {isle,y}
 })
 const cloud=new T.Mesh(new T.PlaneGeometry(450,450).rotateX(-Math.PI/2),new T.ShaderMaterial({
  uniforms:{grain:{value:noise},t:clock,front},transparent:true,depthWrite:false,
  vertexShader:`varying vec2 p;void main(){
   p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`uniform sampler2D grain; uniform float t;uniform vec4 front; varying vec2 p;
   void main(){
    vec2 q=p*.00029+vec2(t*.00027,0.);
    float v=texture2D(grain,q).r*.56+texture2D(grain,q*2.9).r*.32+texture2D(grain,q*11.).r*.12;
    vec3 c=mix(vec3(.56,.53,.85),vec3(1.,.93,.93),smoothstep(.19,.68,v));
    float edge=texture2D(grain,q*4.1+vec2(.003,.002)).r;
    c*=.68+.32*smoothstep(.22,.66,v+.26*edge);
    c+=vec3(.31,.16,.063)*smoothstep(.39,.7,v)*(1.-smoothstep(.44,.72,edge));
    c=mix(c,c*vec3(.72,.55,.97),.37*front.x+.63*front.y);
    c+=vec3(.25,.044,.01)*front.z*v;
    gl_FragColor=vec4(c,(1.-smoothstep(43.,153.,length(p)))*.87);
   }`
 }))
 cloud.position.y=-21
 root.add(cloud)
 const motes=new T.BufferGeometry()
 const points=Array.from({length:195},(_,i)=>[Math.sin(i*33)*33,8+Math.sin(i*17)*18,-10-(i*1.87)%46])
 motes.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3))
 root.add(new T.Points(motes,new T.ShaderMaterial({
  transparent:true,depthWrite:false,uniforms:{t:clock},
  vertexShader:`uniform float t;varying float a;void main(){
   vec3 p=position; a=.46+.39*sin(p.x*2.+t*1.4);
   p.x+=cos(t*.33+p.z)*4.;p.y+=sin(t*.65+p.x)*1.33;
   gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
   gl_PointSize=clamp(194.*a/gl_Position.w,1.,7.);
  }`,
  fragmentShader:`varying float a;void main(){
   vec2 d=abs(gl_PointCoord-.5);
   gl_FragColor=vec4(1.,.87,.47,a*(1.-smoothstep(.18,.51,d.x+d.y)));
  }`
 })))
 return (seconds:number,reduced:boolean)=>{
  const t=clock.value=reduced?0:seconds
  islands.forEach(({isle,y},i)=>isle.position.y=y+.76*Math.sin(t*.54+i*3))
 }
}
