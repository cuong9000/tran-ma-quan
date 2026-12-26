import * as T from 'three'

// The stone lintel is split at the apex. Each rib is bevelled, so that
// the inner lip catches light from the opening even with bloom disabled.
function gateCarving(){
 const xyz:number[]=[],tint:number[]=[],tri:number[]=[]
 const pigment=new T.Color()
 const rib=(side:number,path:number[][],color:number)=>{
  for(let i=0;i<path.length;i++){
   const [x,y,z,w]=path[i],a=path[Math.max(i-1,0)],b=path[Math.min(path.length-1,i+1)]
   const len=Math.hypot(b[0]-a[0],b[1]-a[1])
   const nx=(b[1]-a[1])/len,ny=(a[0]-b[0])/len
   const offset=xyz.length/3
   for(const [s,d,k] of [[-1,0,.18],[-.86,.54,2.4],[-.42,.69,.64],[.15,1,.32],[.63,.71,.13],[.82,.78,1.37],[1,0,.13]]){
    xyz.push(side*(x+w*nx*s),y+w*ny*s,z+w*d)
    pigment.setHex(color).multiplyScalar(k)
    tint.push(pigment.r,pigment.g,pigment.b)
   }
   if(i)for(let j=offset;j<offset+6;j++)tri.push(j-7,j-6,j,j-6,j+1,j)
  }
 }
 for(const side of [-1,1]){
  rib(side,[[5.19,0,0,.91],[5.66,2,.25,.81],[5.43,5,.16,.67],[4.36,7.65,.2,.83],[2.49,9.33,.15,.67],[.14,10.58,.14,.07]],0xdf6d82)
  rib(side,[[4.59,6.7,.32,.32],[5.46,8,.52,.7],[6.26,9.63,.32,.46],[6.6,11.85,-.2,0]],0xffb856)
  rib(side,[[.93,9.6,.56,.17],[1.55,10.25,.49,.52],[2.67,11.25,.31,.31],[3.37,13.1,-.39,0]],0xd08481)
  rib(side,[[5.15,0,.34,.42],[6.75,1.7,.59,.65],[7.76,4.75,.11,.02]],0xff8b54)
  rib(side,[[4.65,3.25,.47,0],[5.75,4,.68,.28],[6.55,5.19,.48,0]],0xffc05c)
  rib(side,[[0,8.45,.7,.05],[1.39,10.04,.72,.3],[0,12.38,.56,.02]],0xffbf69)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 g.setAttribute('color',new T.Float32BufferAttribute(tint,3))
 g.setIndex(tri)
 return g
}

const gateInk=`
 uniform float clock,impact,strength,shut;
 // Split mountains in the void, torn by rising streams of corrupt qi.
 vec4 aperture(vec2 uv){
  vec2 p=vec2(uv.x*2.-1.,uv.y);
  vec2 q=vec2(p.x*1.39,(p.y-.202)*1.82);
  float r=length(q);
  float a=atan(q.y,q.x+.00001);
  float flame=sin(13.*a-3.*r-3.*clock)*.025+sin(a*24.+clock*4.3+.065*sin(a*10.))*.024;
  float edge=r+flame+.014*sin(q.x*16.+q.y*10.-clock*7.);
  float border=1.-smoothstep(.025,.104,abs(edge-.952));
  float haze=1.-smoothstep(.03,.51,abs(edge-.919));
  float d=abs(edge-.97);
  float spark=1.-smoothstep(.008,.031,d);
  float channel=abs(sin(15.*r-3.*a+2.8*clock+sin(5.*a+clock*1.4)));
  float flow=(1.-smoothstep(0.,.66,channel))*smoothstep(.14,.93,r);
  vec3 color=vec3(.022,.003,.047)+vec3(.32,.015,.57)*flow;
  color+=haze*vec3(.32,.003,.23)+border*vec3(1.13,.057,.42)+spark*vec3(2.45,.64,.39);
  // A slit pupil watching from above the dark passage.
  vec2 eye=(p-vec2(0.,.59))*vec2(4.,9.);
  float lid=length(vec2(eye.x,abs(eye.y)+.72));
  float pupil=1.-smoothstep(.07,.16,abs(eye.x)+abs(eye.y)*.21);
  float light=1.-smoothstep(1.,1.17,lid);
  color+=light*mix(vec3(3.8,.68,.096),vec3(.02,.001,.013),pupil);
  color+=vec3(2.5,.57,1.)*impact*(.32+.68*haze);
  float alpha=max(1.-smoothstep(.98,1.06,edge),haze*.42);
  return vec4(color,alpha*smoothstep(.0,.041,p.y)*strength);
 }
 vec4 fault(vec2 uv){
  vec2 p=uv*2.-1.;
  float falloff=1.-smoothstep(.14,1.,length(p));
  float dx=abs(p.x);
  float seam=abs(dx-.49+.28*p.y+.027*sin(17.*p.y)+.021*cos(32.*p.y+4.*p.x));
  float glow=1.-smoothstep(.01,.12,seam);
  float hot=1.-smoothstep(.002,.021,seam);
  vec3 c=vec3(.58,.014,.22)+vec3(1.23,.04,.54)*glow+vec3(2.,.51,.27)*hot;
  return vec4(c*(1.+impact),falloff*(.66+glow)*strength);
 }
`

// Four layers share one clock. Hold the pull for 80 ms, flare
// at 1.90 s as the first raider enters and leave ground heat until 4.10 s.
export function incursionGate(layer:T.Object3D,soft:string,depth:T.ShaderMaterialParameters['uniforms']){
 const gate=new T.Group()
 const clock={value:0},strength={value:0},impact={value:0},shut={value:0}
 const uniforms={...depth,clock,strength,impact,shut}
 const mesh=(g:T.BufferGeometry,vertex:string,fragment:string,add=false)=>{
  const m=new T.ShaderMaterial({
   transparent:true,depthWrite:false,toneMapped:false,side:T.DoubleSide,forceSinglePass:true,
   blending:add?T.AdditiveBlending:T.NormalBlending,uniforms,
   vertexShader:`
    uniform float clock,shut,impact;
    varying vec2 st;
    varying vec3 dye;
    varying float distanceZ;
    void main(){
     vec3 pos=position;
     dye=vec3(1.);
     st=uv;
     ${vertex}
     vec4 mv=modelViewMatrix*vec4(pos,1.);
     distanceZ=-mv.z;
     gl_Position=projectionMatrix*mv;
    }`,
   fragmentShader:`
    varying vec2 st;
    varying vec3 dye;
    ${soft}
    ${gateInk}
    void main(){
     gl_FragColor=${fragment};
     gl_FragColor.a*=soften(.42);
     #include <colorspace_fragment>
    }`
  })
  m.vertexColors=g.hasAttribute('color')
  const item=new T.Mesh(g,m)
  item.renderOrder=gate.children.length+1
  gate.add(item)
  return item
 }
 const floor=mesh(new T.PlaneGeometry(20,16).rotateX(-Math.PI/2).translate(0,.052,2),'','fault(st)',true)
 const mouth=mesh(new T.PlaneGeometry(15,13.7,24,14).translate(0,6.85,-.45),
  'pos.z-=1.38*(1.-abs(uv.x*2.-1.))*sin(uv.y*3.14159);','aperture(st)')
 const crown=mesh(gateCarving(),'dye=color;','vec4(dye*(1.+impact),strength)')
 const sparks=new T.PlaneGeometry(.124,.69)
 // Each streak has its own angular seed in the vertex stage.
 const strokes=new T.InstancedBufferGeometry()
 strokes.setIndex(sparks.index)
 for(const key in sparks.attributes)strokes.setAttribute(key,sparks.attributes[key])
 strokes.instanceCount=72
 sparks.dispose()
 const cinder=mesh(strokes,`
   float seed=float(gl_InstanceID);
   float f=fract(seed*.35454+clock*(.55+.14*sin(seed)));
   float side=mod(seed,2.)*2.-1.;
   float w=seed*2.843;
   pos.xy*=sin(f*3.14159)*(.85+impact);
   pos.x+=side*(4.9+2.4*sin(w)+f*f*1.66);
   pos.y+=f*(8.6+6.*cos(w*.4));
   pos.z+=sin(w*3.)*1.38+.47+shut*2.45;
  `,'vec4(2.3,.51,1.,strength)',true)
 cinder.frustumCulled=false
 gate.visible=false
 layer.add(gate)
 const smooth=T.MathUtils.smoothstep
 return {
  update(at:{x:number,z:number,age:number}|undefined,quiet:boolean){
   gate.visible=!!at&&at.age>=0&&at.age<4.1
   if(!at||!gate.visible)return
   const t=at.age
   clock.value=quiet?0:t
   shut.value=smooth(t,3.22,4.05)
   const start=smooth(t,0,.89)
   const strike=quiet?0:smooth(t,1.84,1.91)*(1-smooth(t,1.91,2.27))
   const dip=quiet?0:smooth(t,1.66,1.76)*(1-smooth(t,1.84,1.91))
   strength.value=smooth(t,0,.35)*(1-smooth(t,3.52,4.1))*(1-dip*.32)
   impact.value=strike
   gate.position.set(at.x,1,at.z)
   gate.rotation.y=Math.atan2(-at.x,-at.z)
   const reach=quiet?1:(.04+.96*start)*(1-.89*shut.value)*(1+.086*strike-.055*dip)
   mouth.scale.x=crown.scale.x=reach
   mouth.scale.y=crown.scale.y=quiet?1:.16+.84*smooth(t,0,.63)
   cinder.visible=!quiet
   floor.scale.x=quiet?1:.22+.78*start+.16*strike
  },
  dispose(){
   gate.removeFromParent()
   for(const m of [floor,mouth,crown,cinder]){m.geometry.dispose();m.material.dispose()}
  }
 }
}
