import * as T from 'three'
import type {Game} from './game'
import type {createPost,DepthUniforms} from './post'

type Active=NonNullable<Game['command']['active']>
export type GuardianPost=Pick<ReturnType<typeof createPost>,'depth'|'root'|'pulse'>
const smooth=T.MathUtils.smoothstep,tau=2*Math.PI
const {sin,cos}=Math
const colors={dragon:0x28caff,tiger:0xffa639,phoenix:0xff5009,turtle:0x379aff,immortal:0x80fff5}
const contact=`
 uniform sampler2D uDepth;
 uniform vec2 uScreen;
 uniform float uNear,uFar,uHasDepth;
 float eye(float z){return uNear*uFar/max(.0001,uFar-(uFar-uNear)*z);}
 float soft(){
  if(uHasDepth<.5)return 1.;
  float scene=eye(texture2D(uDepth,gl_FragCoord.xy/max(vec2(1.),uScreen)).r);
  return smoothstep(0.,max(.05,scene*.005),scene-eye(gl_FragCoord.z));
 }`

// Curved water front carried in the space between the rampart and the
// incoming troops. The top seam stays below the crosshair even when zoomed.
function waterScreen(depth?:DepthUniforms){
 const material=new T.ShaderMaterial({
  uniforms:{...depth,beat:{value:new T.Vector4()},sinceBlock:{value:2}},
  transparent:true,depthWrite:false,toneMapped:false,
  vertexShader:`
   varying vec2 st;
   void main(){
    st=uv;
    float z=1.-.35*position.x*position.x;
    float y=-.14-.24*position.x*position.x-.53*(1.-uv.y);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position.x*z,y*z,-z,1.);
   }`,
  fragmentShader:(depth?contact:'float soft(){return 1.;}')+`
   varying vec2 st;
   uniform vec4 beat;
   uniform float sinceBlock;
   float ink(float x,float w){return 1.-smoothstep(w,w+.018,abs(x));}
   void main(){
    float t=beat.x;
    float y=1.-st.y;
    float x=(st.x-.5)*beat.w;
    // The runic seals are split trigrams in engraved, broken roundels.
    vec2 p=vec2(fract(x*1.9)-.5,(y-.37)*.52)*5.;
    float r=length(p);
    float seal=ink(r-.65,.014)+ink(r-.79,.023)*step(.16,min(abs(p.x),abs(p.y)));
    float stroke=ink(fract(p.y*6.+.5)-.5,.11);
    seal+=stroke*step(abs(p.y),.24)*step(abs(p.x),.35)*step(.06*step(.0,p.y),abs(p.x));
    float crest=.06+.025*sin(x*13.+t*3.)+.018*sin(x*25.-t*2.);
    float line=abs(y-crest);
    float ripple=sin(43.*x+3.*sin(y*5.+t*1.4)+sin(x*34.-t));
    float flow=.5+.5*sin(151.*x+3.*ripple+t*3.);
    float hot=ink(line,.004)+.6*exp(-line*21.);
    float veil=(1.-smoothstep(.22,1.,y))*(.23+.09*ripple+.16*flow);
    float glow=(.7*seal+hot)*(1.+beat.z*.45);
    float wave=length(vec2(x,(y-.35)*.25))-sinceBlock*.9;
    glow+=ink(wave,.014)*(1.-smoothstep(.04,.84,sinceBlock))*1.34;
    float alpha=(glow+.52*veil)*beat.y*smoothstep(0.,.041,y)
     *(1.-smoothstep(.42,.5,abs(st.x-.5)))*soft();
    vec3 rgb=mix(vec3(.015,.17,.81),vec3(.28,1.17,2.45),min(1.,glow))+hot*vec3(.65,1.,1.);
    gl_FragColor=vec4(rgb,min(.9,alpha));
    #include <colorspace_fragment>
   }`
 })
 const shield=new T.Mesh(new T.PlaneGeometry(2,1,40,2),material)
 shield.name='Huyền Vũ · kết giới'
 shield.matrixAutoUpdate=shield.frustumCulled=shield.visible=false
 return shield
}

// All five attacks share one strip buffer. The emissive edge and white-hot
// filament share the same depth sample, including on the trailing sparks.
export function strokes(depth?:DepthUniforms){
 const max=384,g=new T.BufferGeometry()
 const pos=new T.BufferAttribute(new Float32Array(max*4*3),3).setUsage(T.DynamicDrawUsage)
 const light=new T.BufferAttribute(new Float32Array(max*4*4),4).setUsage(T.DynamicDrawUsage)
 const index=new T.BufferAttribute(new Uint16Array(max*6),1)
 for(let i=0;i<max;i++){
  const j=i*4
  index.array.set([j,j+1,j+2,j+2,j+1,j+3],i*6)
 }
 g.setIndex(index)
 g.setAttribute('position',pos)
 g.setAttribute('light',light)
 const material=new T.ShaderMaterial({
  uniforms:{...depth},transparent:true,blending:T.AdditiveBlending,
  depthWrite:false,toneMapped:false,side:T.DoubleSide,forceSinglePass:true,
  vertexShader:`
   attribute vec4 light;
   varying vec4 dye;
   varying float edge;
   varying vec3 clip;
   void main(){
    dye=light;
    edge=mod(float(gl_VertexID),2.)*2.-1.;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    clip=gl_Position.xyw;
   }`,
  fragmentShader:(depth?contact:'float soft(){return 1.;}')+`
   varying vec4 dye;
   varying float edge;
   varying vec3 clip;
   void main(){
    float e=abs(edge);
    float core=1.-smoothstep(.025,.19,e);
    float halo=(1.-e)*(1.-e);
    vec3 rgb=dye.rgb*(.9+halo)+core*(.65+1.2*dye.rgb);
    // Leave an aperture around the aiming diamond, even where several
    // feathers converge on a nearby enemy directly in the firing lane.
    float aim=smoothstep(.028,.084,length(clip.xy)/max(.001,clip.z));
    gl_FragColor=vec4(rgb,(halo*.78+.22*core)*dye.a*soft()*aim);
    #include <colorspace_fragment>
   }`
 })
 const strip=new T.Mesh(g,material)
 strip.name='Trợ chiến · linh khí'
 strip.frustumCulled=strip.visible=false
 const col=new T.Color()
 let n=0
 function point(p:T.Vector3,w:number,side:T.Vector3,opacity:number){
  for(let sign=-1;sign<=1;sign+=2){
   const f=w*sign
   pos.setXYZ(n,p.x+side.x*f,p.y+side.y*f,p.z+side.z*f)
   light.setXYZW(n++,col.r,col.g,col.b,opacity)
  }
 }
 function line(a:T.Vector3,b:T.Vector3,wa:number,wb:number,normal:T.Vector3,tint:number,opacity:number){
  if(n>=pos.count||opacity<=0)return
  col.setHex(tint)
  point(a,wa,normal,opacity)
  point(b,wb,normal,opacity)
 }
 function flush(){
  g.setDrawRange(0,n*1.5)
  strip.visible=n>0
  if(n){
   pos.needsUpdate=light.needsUpdate=true
   n=0
  }
 }
 return {strip,line,flush}
}

export function guardianBattle(scene:T.Scene,camera:T.PerspectiveCamera,post?:GuardianPost){
 const shield=waterScreen(post?.depth),ink=strokes(post?.depth)
 const {strip}=ink
 ;(post?.root??scene).add(strip,shield)
 const right=new T.Vector3(),up=new T.Vector3(),normal=new T.Vector3()
 const emitter=new T.Vector3(),from=new T.Vector3(),to=new T.Vector3(),main=new T.Vector3()
 const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3()
 const v=new T.Vector3(),o=new T.Vector3()
 let lens=1,age=0,small=false,weight=0,tail=0
 let previous:Active|undefined,beat=0
 function depth(p:T.Vector3){return -v.copy(p).applyMatrix4(camera.matrixWorldInverse).z}
 function line(p:T.Vector3,q:T.Vector3,w0:number,w1:number,color:number,alpha:number){
  const d0=depth(p),d1=depth(q)
  if(d0<=.15||d1<=.15)return
  // Offset along the screen-space perpendicular in world units, so a
  // bolt retains its projected width over the whole length of the field.
  v.copy(q).sub(camera.position).multiplyScalar(d0)
   .addScaledVector(o.copy(p).sub(camera.position),-d1)
  normal.copy(right).multiplyScalar(-v.dot(up)).addScaledVector(up,v.dot(right)).normalize()
  ink.line(p,q,w0*d0*lens,w1*d1*lens,normal,color,alpha)
 }
 function arc(p:T.Vector3,u:number,x=0,y=0){
  const d0=depth(from),d1=depth(to)
  const f=d0*u/Math.max(.001,d1*(1-u)+d0*u)
  const k=T.MathUtils.lerp(d0,d1,f)*lens
  return p.lerpVectors(from,to,f).addScaledVector(right,x*k).addScaledVector(up,y*k)
 }
 function bolt(link:boolean){
  const n=small?8:link?10:20
  const phase=Math.floor(age*20)
  const w=(link?.029:.041)*weight
  arc(a,tail)
  for(let i=1;i<=n;i++){
   const f=i/n,u=tail+(1-tail)*f,j=sin(Math.PI*f)*weight
   const seed=i*174+phase*53
   arc(b,u,j*.024*sin(seed),j*((link?.06:.038)+.029*cos(seed*2.3)))
   line(a,b,w,w*.96,0x14c8ff,.95*weight)
   if(i%3===1&&!small){
    arc(c,u,j*.057*sin(seed+2),j*(.06+.1*cos(seed)))
    line(a,c,w*.63,0,0x24acff,.9*weight)
   }
   a.copy(b)
  }
 }
 function rend(move:number){
  // At full extension the emission joint and target coincide. Sweep
  // diagonally across the struck surface instead of drawing a zero ray.
  const size=depth(to)*lens
  from.copy(to).addScaledVector(right,(move===2?.095:-.095)*size).addScaledVector(up,.131*size)
  const n=small?6:13
  for(let i=-1;i<=1;i++){
   for(let j=0;j<=n;j++){
    const t=j/n,f=tail+(1-tail)*t
    const d=(.52+f*.48)*i
    const swing=move===2?-1:1
    if(move===0)arc(b,f,.055+f*.09,.103*i*(1-f))
    else arc(b,f,swing*(d*.044+.066*sin(f*Math.PI)+f*.044),-.059*f+d*.042)
    if(j>0)line(a,b,weight*.047*sin((t-.6/n)*Math.PI),weight*.047*sin(t*Math.PI),0xff9d21,weight)
    a.copy(b)
   }
  }
  // Dust front fans out along the ground beneath the struck target.
  const radius=depth(to)*lens*(.049+.407*age)
  const count=small?15:34
  for(let i=0;i<=count;i++){
   const f=i*tau/count
   b.set(to.x+radius*cos(f),to.y-.42+.14*sin(4*f),to.z+radius*sin(f))
   if(i&&i%7)line(a,b,.018*weight,.012*weight,0xffb24b,.67*weight)
   a.copy(b)
  }
 }
 function feather(i:number,tip=1){
  const n=small?6:10
  const x=(i%2?1:-1)*(.054+.058*i)
  for(let j=0;j<=n;j++){
   const t=j/n,f=tip*(tail+(1-tail)*t)
   const h=x*(1-f),v=(.06+.026*i)*sin(Math.PI*f)
   arc(b,f,h,v)
   if(j>0){
    const w=.065*weight*t
    line(a,b,w,j===n?0:w,j<n-1?0xff1200:0xff6700,weight*(.4+.59*t))
    if(j>=n-3&&!small){
     arc(c,f,h+.033*(j%2?1:-1),v+.061)
     line(c,b,0,w*.44,0xff4405,weight)
    }
   }
   a.copy(b)
  }
 }
 function blade(i:number,t=1){
  const bend=(i%2?1:-1)*(.058+.025*i)
  // Silver tip, central fuller, gold crossguard and a curved vapour wake.
  const h=Math.max(0,t-.18)
  const n=small?4:8
  for(let j=0;j<=n;j++){
   const u=h*(tail+(1-tail)*j/n)
   arc(b,u,.048*cos(i)*sin(u*Math.PI),bend*sin(u*Math.PI))
   if(j)line(a,b,.009*weight,.016*weight,0x53dfff,.78*weight)
   a.copy(b)
  }
  arc(b,t,.048*cos(i)*sin(t*Math.PI),bend*sin(t*Math.PI))
  line(a,b,.033*weight,0,0xaaffff,weight)
  const r=depth(a)*lens*.028*weight
  c.copy(a).addScaledVector(up,r)
  b.copy(a).addScaledVector(up,-r)
  line(b,c,.012*weight,.01*weight,0xffaf39,weight)
 }
 function burst(tint:number,primary:boolean){
  const d=depth(to)*lens,t=age/.76
  const count=primary?(small?9:19):(small?4:9)
  const size=primary?1:.65
  for(let i=0;i<count;i++){
   const q=i*2.399+.1*sin(i),r=d*size*(.021+t*(.08+.029*(i%5)))
   const x=r*cos(q),y=r*sin(q)+d*t*(.12-.18*t)
   a.copy(to).addScaledVector(right,x*.68).addScaledVector(up,y*.68)
   b.copy(to).addScaledVector(right,x).addScaledVector(up,y)
   line(a,b,(1-t)*.023*size,0,tint,(1-t)*.94)
  }
 }
 return {
  clear(){shield.visible=strip.visible=false},
  update(s:Active,source:T.Vector3,entry:number,release:number,reduced:boolean,low:boolean){
   age=s.pulse
   small=low
   lens=Math.tan(camera.fov*Math.PI/360)
   shield.visible=s.id==='turtle'&&entry>0
   if(shield.visible){
    const d=6.4
    shield.matrix.makeScale(d*lens*camera.aspect,d*lens,d).premultiply(camera.matrixWorld)
    shield.matrixWorldNeedsUpdate=true
    shield.material.uniforms.beat.value.set(reduced?0:s.age,entry,release,camera.aspect)
    shield.material.uniforms.sinceBlock.value=reduced||s.blockedAt===undefined?2:Math.max(0,s.age-s.blockedAt)
   }
   const fresh=previous!==s||beat!==s.strikes
   previous=s;beat=s.strikes
   strip.visible=false
   if(reduced)return
   const lead=s.nextStrike-s.age
   const casting=s.aim&&lead>0&&lead<.33&&(s.id==='immortal'||s.id==='phoenix')
   const since=s.age-s.skillAt
   const counter=s.id==='immortal'&&s.skillAt>=0&&since<.88?s.counter:undefined
   if(age>=.76&&!casting&&!counter)return
   right.setFromMatrixColumn(camera.matrixWorld,0)
   up.setFromMatrixColumn(camera.matrixWorld,1)
   emitter.copy(source)
   if(counter){
    // The enemy pool may have changed since the lethal hit. Draw along
    // the recorded impact positions, never towards a recycled enemy.
    const alpha=1-smooth(since,.18,.88)
    for(let i=0;i<counter.length;i++){
     const p=counter[i]
     to.set(p.x,p.y,p.z)
     const d=depth(to)*lens
     if(d<.3)continue
     const u=smooth(since,0,.5)
     a.copy(to).addScaledVector(up,d*(.38+.1*sin(i))*alpha).addScaledVector(right,d*.12*cos(i)*alpha)
     b.copy(to).addScaledVector(up,d*.12*u)
     line(a,b,.028*alpha,.007,0x30cfff,alpha)
     c.copy(to).addScaledVector(up,-d*.055*u)
     line(b,c,.016*alpha,0,0xffdf7e,alpha)
    }
    if(age>=.76&&!casting){ink.flush();return}
   }
   if(casting&&s.aim){
    from.copy(source);to.set(s.aim.x,s.aim.y,s.aim.z)
    if(depth(from)<.45||depth(to)<.45){ink.flush();return}
    const t=1-lead/.33
    weight=smooth(t,0,.19)
    tail=0
    const n=s.id==='immortal'?3:5
    for(let i=0;i<n;i++){
     const progress=t**(1+.19*i)
     if(s.id==='immortal')blade(i,progress)
     else feather(i,progress)
    }
    ink.flush()
    return
   }
   main.set(s.x,s.y,s.z)
   const links=s.splashes
   const count=1+(links?.length??0)
   weight=1-smooth(age,.095,.54)
   tail=smooth(age,.18,.55)
   for(let i=0;i<count;i++){
    const p=i?links![i-1]:main
    to.set(p.x,p.y,p.z)
    if(depth(to)<.45)continue
    if(!i&&fresh&&!small&&age<.12&&s.id==='tiger')post?.pulse(to,.56)
    from.copy(i&&s.id==='dragon'?main:emitter)
    if(weight>0&&depth(from)>.15){
     if(s.id==='dragon')bolt(i>0)
     else if(s.id==='tiger')rend(s.strikes%3)
     else if(s.id==='phoenix')feather(i)
     else if(s.id==='immortal')blade(i)
     else{
      const n=small?8:16
      for(let j=0;j<=n;j++){
       const t=j/n,u=tail+(1-tail)*t,r=.061*sin(Math.PI*t)
       arc(b,u,r*sin(t*14-age*8),r*cos(t*14-age*8))
       if(j)line(a,b,.039*weight,.026*weight,0x217bff,.8*weight)
       a.copy(b)
      }
     }
    }
    burst(colors[s.id],i===0)
   }
   // Even a lone target receives the full fan. Extra trails remain
   // cosmetic, focused on the same impact, never on unstruck enemies.
   if(weight>0&&!small&&depth(emitter)>.15&&depth(main)>.45&&(s.id==='immortal'||s.id==='phoenix')){
    from.copy(emitter);to.copy(main)
    for(let i=count;i<5;i++){
     if(s.id==='immortal')blade(i)
     else feather(i)
    }
   }
   ink.flush()
  },
  dispose(){
   for(const m of [shield,strip]){
    m.removeFromParent();m.material.dispose();m.geometry.dispose()
   }
  }
 }
}
