import * as T from 'three'
import { Finish, attach, bronze, copper, gold, pale, PI, polar, sin, cos, tau, type Pt, type Section } from './towerCrownKit'

const silver=0xd0edff, steel=0x6083ad, navy=0x173364, ice=0x75daff
const Z:Pt=[0,0,1]

function aura(batch:Finish,parent:T.Object3D,name:string,opacity=1){
 const mesh=batch.mesh(parent,name,true)
 const m=mesh.material
 m.transparent=true
 m.depthWrite=false
 m.blending=T.AdditiveBlending
 m.opacity=opacity
 m.forceSinglePass=true
 return mesh
}

// The backing halo fades radially into the scene. Its centre is hidden in the gem.
function halo(batch:Finish,x:number,y:number,z:number,r:number,colour:number){
 for(let i=0;i<24;i++){
  const a=i*tau/24,b=a+tau/24
  batch.tri([x,y,z],[x+r*sin(a),y+r*cos(a),z],[x+r*sin(b),y+r*cos(b),z],colour,1.25,0,0)
 }
}

function star(f:Finish,[x,y,z]:Pt,r:number,c:number){
 for(let i=0;i<4;i++){
  const a=i*PI/2
  f.tri([x+r*.18*cos(a),y-r*.18*sin(a),z],[x-r*.18*cos(a),y+r*.18*sin(a),z],
   [x+r*sin(a),y+r*cos(a),z],c,1.6,1.6,.06)
 }
}

// A polished cabochon with a dark shoulder, a bright lower caustic and a glint.
function gem(f:Finish,x:number,y:number,z:number,r:number,h:number,green=false){
 const colour=green?0x14e7cc:0x1aaaff
 const at=(a:number,t:number):Pt=>[x+r*sin(a)*cos(t),y+h*sin(t),z+r*cos(a)*cos(t)]
 const shade=(a:number,t:number)=>{
  const u=sin(a)*cos(t),v=sin(t),facing=Math.abs(cos(a)*cos(t))
  const caustic=Math.exp(-((u-.12)**2+(v+.67)**2)*5)
  const rim=Math.pow(1-facing,3),glint=Math.exp(-((u+.28)**2+(v-.46)**2)*16)
  return .071+1.95*caustic+1.6*glint+1.7*rim+.08*cos(5*a+3*t)*facing
 }
 for(let i=0;i<20;i++){
  const a=i*tau/20,b=a+tau/20
  for(let j=0;j<10;j++){
   const u=j*PI/10-PI/2,v=u+PI/10
   f.tri(at(a,u),at(b,u),at(a,v),colour,shade(a,u),shade(b,u),shade(a,v))
   f.tri(at(a,v),at(b,u),at(b,v),colour,shade(a,v),shade(b,u),shade(b,v))
  }
 }
 star(f,[x-r*.27,y+h*.32,z+r*.95],r*.35,0xffffff)
 star(f,[x+r*.4,y-h*.53,z+r*.81],r*.16,0xffffff)
}

function shield(level:number,host:T.Group){
 const carved=level>=3, gilded=level>=2
 const f=new Finish(),gems=new Finish()
 const rim=gilded?gold:0xd08a50,shine=gilded?pale:0xffcc8e
 const half=[
  [0,2.99],[.13,2.83],[.32,2.66],[.53,2.53],[.75,2.44],[.95,2.4],
  [.94,2.09],[.9,1.77],[.85,1.48],[.77,1.21],[.67,.96],[.54,.75],[.37,.54],[.19,.34],[0,.08]
 ]
 const outline=half.concat(half.slice(1,-1).reverse().map(([x,y])=>[-x,y]))
 const facet=(j:number,k:number,z:number):Pt=>{
  const [u,v]=outline[j%outline.length],x=u*k,y=1.63+(v-1.63)*k
  return [x,y,z-.19*x*x-.045*(y-1.63)**2]
 }
 const body=carved?0xcd7b26:0xa15a32
 const rings=[
  [0,-.08,bronze],[.96,-.08,copper],[1,0,rim],[.987,.065,shine],
  [.957,.094,rim],[.914,.059,bronze],[.907,.067,rim],[.897,.079,shine],
  [.88,.037,body],[.64,.085,body],[.4,.136,body],[0,.17,body]
 ]
 for(let i=0;i<outline.length;i++){
  const light=.78+.35*cos(i*PI/4)+.19*sin(i*PI/2)
  for(let j=1;j<rings.length;j++){
   const [a,b,c]=rings[j-1],[d,e]=rings[j]
   f.quad(facet(i,a,b),facet(i+1,a,b),facet(i+1,d,e),facet(i,d,e),c,
    j>8?light*.82:light, j>8?light*1.1:1.15)
  }
 }
 // Gilded oval setting raised proud of the curved shield.
 const y=1.64,r=gilded?.163:.096
 for(const [scale,depth,size,colour] of [[1.34,.182,.038,copper],[1.21,.217,.03,rim],[1.07,.235,.013,shine]]){
  const oval=Array.from({length:25},(_,i):Pt=>[scale*r*sin(i*PI/12),y+scale*r*1.31*cos(i*PI/12),depth])
  f.line(oval,size,colour,6)
 }
 gem(gems,0,y,.223,r,r*1.31,gilded)
 const streak=new Finish()
 halo(streak,0,y,.39,r*2.48,gilded?0x13efcc:0x79dbff)
 if(carved){
  // Raised cloud scrolls are pairs of tapering fillets following the camber.
  for(const side of [-1,1]){
   function scroll(curve:number[][]){
    const path=new T.CatmullRomCurve3(curve.map(([x,v,w])=>new T.Vector3(x,v,w)))
    const sections=path.getPoints(2*curve.length).map(({x,y:v,z:w}):Section=>
     [x*side,v,.14-.31*x*x-.065*(v-y)**2,w*.67,w])
    f.sweep(sections,Z,gold,pale,0xe4922b)
   }
   scroll([[.02,2.0,.04],[.07,2.18,.086],[.22,2.32,.083],[.3,2.33,.059],[.33,2.26,.046],[.30,2.2,.025],[.26,2.22,0]])
   scroll([[.035,2.36,.043],[.09,2.47,.068],[.21,2.5,.054],[.33,2.47,.031],[.43,2.41,0]])
   scroll([[.16,1.88,.028],[.29,1.83,.049],[.45,1.83,.044],[.55,1.94,.062],[.67,1.99,.069],[.8,1.97,.056],[.96,1.91,.049],[1.05,1.96,0]])
   scroll([[.64,1.94,.019],[.63,2.04,.077],[.54,2.13,.087],[.43,2.13,.06],[.38,2.05,.062],[.42,1.98,.046],[.48,1.99,.027],[.49,2.04,0]])
   scroll([[.022,1.22,.033],[.19,1.42,.067],[.32,1.52,.068],[.47,1.55,.059],[.57,1.54,.052],[.65,1.61,.045],[.61,1.68,.026],[.55,1.66,0]])
   scroll([[.045,.65,.023],[.09,.82,.07],[.26,.97,.063],[.41,.97,.083],[.5,1.03,.071],[.48,1.15,.062],[.4,1.19,.048],[.33,1.16,.046],[.34,1.1,.038],[.39,1.1,0]])
   scroll([[.1,.93,.04],[.16,1.07,.056],[.25,1.14,.031],[.34,1.16,0]])
   for(const i of [5,8,11]){
    const [x,v,z]=facet(i,.84,.077)
    f.jewel(x*side,v,z,.035,.064,pale)
   }
  }
  f.sweep([[0,1.9,.19,.076,.092],[0,2.25,.15,.055,.053],[0,2.53,.123,.074,.105],[0,2.88,.035,0]],Z,gold,pale)
  f.sweep([[0,1.36,.19,.073,.09],[0,.98,.149,.045,.053],[0,.71,.095,.059,.09],[0,.24,.006,0]],Z,gold,pale)
 }
 f.mesh(host,'aegis-bevel-and-clouds',false,.32)
 gems.mesh(host,'aegis-heart',true)
 return aura(streak,host,'aegis-halo')
}

function vault(host:T.Group,wide:boolean){
 const shell=new Finish(),cells=new Finish()
 // The dome is open at the base to allow an unobstructed view of the roof.
 const point=(a:number,t:number,r=1):Pt=>polar((wide?1.95:1.69)*cos(t)*r,1.63*sin(t)*r,a)
 for(let i=0;i<48;i++){
  const a=i*tau/48,b=(i+1)*tau/48
  for(let j=0;j<12;j++){
   const u=j*PI/24,v=(j+1)*PI/24
   const k=.03+.31*Math.pow(Math.abs(sin(a)),5)
   shell.quad(point(a,u),point(b,u),point(b,v),point(a,v),0xffb83b,k*(.21+sin(u)),k*(.21+sin(v)))
  }
  const arch=(t:number,r:number):Pt=>[(wide?1.95:1.69)*r*cos(t),1.63*r*sin(t),-.17]
  const c=i*PI/48,d=(i+1)*PI/48
  shell.quad(arch(c,.928),arch(d,.928),arch(d,.998),arch(c,.998),0xffae34,0,1.3)
  shell.quad(arch(c,.998),arch(d,.998),arch(d,1.006),arch(c,1.006),0xfff8ce,1.9,1.6)
  shell.quad(arch(c,1.006),arch(d,1.006),arch(d,1.017),arch(c,1.017),0xffcf65,.77,0)
 }
 if(wide){
  // Wrap an axial hex lattice onto the ellipsoid, drawing each shared edge once.
  const unit=tau/(24*Math.sqrt(3))
  function node(i:number,j:number,k:number):Pt{
   const a=(i+.5*(j%2))*tau/24+unit*sin(k*PI/3)
   const h=unit*(.93+1.5*j+cos(k*PI/3))
   return point(a,h,1.004)
  }
  for(let j=0;j<5;j++)for(let i=0;i<24;i++){
   const a=i*tau/24
   if(j<2&&Math.abs(sin(a))<.56)continue
   for(let k=0;k<3;k++){
    const p=node(i,j,k),q=node(i,j,k+1)
    cells.rod(p,q,.0045,0xe89736,.0045,3)
    if((j+i+k)%4===0)star(cells,p,.051,0xffefac)
   }
  }
 }
 const group=attach(host,'restoring-vault')
 const skin=aura(shell,group,'vault-film')
 const grid=wide?aura(cells,group,'vault-honeycomb'):null
 return {group,skin,grid}
}

export function shieldCrown(level:number){
 const root=new T.Group()
 root.name='ward-shield'
 const mount=new Finish()
 mount.drum(.005,.59,.082,bronze,.52)
 mount.drum(.084,.52,.046,level>1?gold:copper,.47)
 for(const side of [-1,1]){
  mount.sweep([[0,.126,0,.13,.067],[side*.23,.16,0,.118,.067],[side*.4,.247,0,.073,.071],[side*.425,.34,0,.043,.043],[side*.395,.4,0,0]],Z,
   level>1?gold:copper,pale,bronze)
 }
 mount.mesh(root,'aegis-throne')
 const core=shield(level,attach(root,'standing-shield'))
 const dome=level>=2?vault(root,level>=3):null
 const rays=new Finish()
 for(const s of [-1,1]){
  rays.line([[0,1.64,.32],[s*.41,1.46,.24],[s*.72,1.07,.19],[s*1,.62,.14],[s*1.4,.035,.03]],.017,pale,4)
  star(rays,[s*1.39,.035,.03],.17,0xffefa2)
 }
 const light=aura(rays,root,'restoration-streams')
 light.visible=false
 function update(time:number,quiet:boolean,low:boolean,age:number){
  const progress=quiet?1:T.MathUtils.clamp(age/1.4,0,1)
  const charge=sin(progress*PI)
  core.material.opacity=.48+.37*charge+(quiet?0:.098*sin(time*2))
  if(dome){
   const close=T.MathUtils.smoothstep(progress,.04,.95)
   dome.group.scale.set(.08+.92*close,.06+.94*close,.08+.92*close)
   dome.group.position.y=1.63*(1-dome.group.scale.y)
   dome.skin.material.opacity=(level>=3?.59:.37)+charge*.39
   if(dome.grid)dome.grid.material.opacity=(low?.29:.46)+.31*charge
  }
  light.visible=progress>0&&progress<1
  if(light.visible){
   const k=T.MathUtils.smoothstep(progress,0,.58)
   light.scale.setScalar(k)
   light.position.set(0,1.64*(1-k),.32*(1-k))
   light.material.opacity=charge
  }
 }
 update(0,true,false,Infinity)
 return {root,update}
}

function jian(level:number){
 const f=new Finish(),polished=level>1
 const edge=polished?0xf6ffff:silver,trim=polished?0xffd28b:steel
 const blade=polished?ice:0x7ea7cb,fuller=polished?0x1674df:0x425276
 // The long blade has a raised blue ridge and a white cutting edge on both faces.
 for(const side of [-1,1]){
  const rows=[[.395,.041],[.475,.074],[.57,.061],[1.39,.055],[1.48,.042],[1.609,0]]
  for(let j=1;j<rows.length;j++){
   const [y,w]=rows[j-1],[v,u]=rows[j]
   for(const face of [-1,1]){
    const p=(h:number,r:number,x:number,z:number):Pt=>[side*r*x,h,face*r*z]
    f.quad(p(y,w,0,.44),p(v,u,0,.44),p(v,u,.55,.23),p(y,w,.55,.23),face*side===1?blade:fuller,.49,1.25)
    f.quad(p(y,w,.55,.23),p(v,u,.55,.23),p(v,u,.77,.18),p(y,w,.77,.18),blade,1.2,1.45)
    f.quad(p(y,w,.77,.18),p(v,u,.77,.18),p(v,u,1,0),p(y,w,1,0),edge,1.1,1.45)
   }
  }
  // Scroll guards and gilt habaki frame the blue stone above the wrapped grip.
  f.sweep([[0,.344,0,.042,.05],[side*.067,.322,0,.04,.029],[side*.142,.312,0,.033,.038],
   [side*.193,.334,0,.026,.029],[side*.207,.371,0,0]],Z,trim,edge,steel)
  f.sweep([[0,.345,0,.034,.038],[side*.065,.388,0,.03,.028],[side*.089,.437,0,.024,.019],
   [side*.064,.56,0,0]],Z,steel,trim,silver)
  f.sweep([[side*.035,.343,.035,.017,.021],[side*.102,.339,.037,.016,.02],[side*.183,.348,.018,0]],Z,edge,trim)
 }
 f.jewel(0,.35,0,.076,.135,trim,4)
 f.jewel(0,.35,.048,.052,.086,navy,4)
 f.jewel(0,.35,.067,.037,.056,ice,4)
 f.drum(.024,.029,.264,navy,.036,8)
 for(let i=0;i<6;i++)f.drum(.052+.034*i,.032+i*.001,.008,steel,.031+i*.001,7)
 f.drum(.247,.045,.034,trim,.049,8)
 f.drum(.029,.047,.025,trim,.041,8)
 f.jewel(0,0,0,.059,.071,trim,6)
 f.jewel(0,0,.034,.034,.04,steel)
 const obj=new T.Group()
 // Per-vertex metallic shading keeps the silver edges bright even on the dark battlefield.
 f.mesh(obj,'jian-blade-and-guard',true)
 const silk=new Finish()
 silk.rod([0,-.055,0],[0,-.126,0],.008,steel)
 silk.jewel(0,-.133,0,.024,.033,trim)
 for(let k=-2;k<=2;k++){
  silk.rod([k*.005,-.162,0],[k*.021,-.409+.005*k*k,.01],.009,k%2===0?silver:0x7894d9,.014,4)
 }
 silk.mesh(obj,'silk-tassel',true)
 return obj
}

function swordSeal(host:T.Group){
 const f=new Finish()
 const point=(a:number,r:number):Pt=>[r*sin(a),r*cos(a),0]
 for(const [r,w,col] of [[1.16,.012,0x3d8adb],[1.244,.006,0x7adcff],[1.291,.012,0x306ecb]]){
  for(let i=0;i<96;i++){
   const a=tau*i/96,b=tau*(i+1)/96
   f.quad(point(a,r-w),point(b,r-w),point(b,r+w),point(a,r+w),col)
  }
 }
 for(let j=0;j<48;j++){
  const a=j*tau/48
  if(j%6===0){
   f.quad(point(a,1.124),point(a-.05,1.206),point(a,1.344),point(a+.05,1.206),0x69d8ff,.21,1.1)
   star(f,point(a,1.291),.101,0xb3ebff)
  }else{
   const marks=[[0,1.182],[.044,1.182],[.044,1.224],[-.044,1.224],[-.044,1.182],[-.019,1.182]]
   f.line(marks.map(([b,r])=>point(a+b,r)),.006,0x569edd,3)
  }
 }
 const seal=aura(f,host,'six-blade-seal')
 seal.position.set(0,1.64,-.23)
 return seal
}

export function swordCrown(level:number){
 const root=new T.Group()
 root.name='ward-swords'
 const guard=new Finish(),orb=new Finish(),light=new Finish()
 guard.drum(.006,.601,.063,navy,.54)
 guard.drum(.069,.542,.035,steel,.5)
 guard.drum(.104,.5,.064,silver,.363)
 for(let j=0;j<8;j++){
  const a=j*tau/8
  const leaf:Section[]=[[...polar(.135,.13,a),.057,.139],[...polar(.27,.196,a),.057,.095],
   [...polar(.36,.254,a),.039,.061],[...polar(.424,.364,a),0]]
  guard.sweep(leaf,polar(1,0,a),steel,silver,navy)
 }
 guard.jewel(0,.12,.52,.11,.131,silver,4)
 guard.jewel(0,.113,.565,.071,.083,navy,4)
 guard.jewel(0,.113,.602,.043,.062,ice,4)
 guard.mesh(root,'sword-throne',false,.27)
 const r=level===1?.128:.219
 gem(orb,0,.18+r,0,r,r)
 halo(light,0,.18+r,.017,r*2.4,0x278bff)
 orb.mesh(root,'sword-pearl',true)
 const glow=aura(light,root,'sword-aura')
 const seal=level>=3?swordSeal(root):null
 const sword=jian(level)
 const swords=Array.from({length:6},(_,i)=>{
  const item=i===0?sword:sword.clone()
  item.name='spirit-sword-'+(i+1)
  root.add(item)
  return item
 })
 function update(time:number,quiet:boolean,low:boolean,age:number){
  const elapsed=quiet?Infinity:age
  const charge=elapsed<.72?sin(elapsed*PI/.72):0
  const breathe=quiet?0:sin(time*1.85)
  glow.material.opacity=.68+charge*.29+breathe*.104
  if(seal){
   seal.material.opacity=(low?.46:.61)+charge*.3+breathe*.052
   seal.rotation.z=quiet?0:time*.067
   seal.scale.setScalar(1+.079*charge)
  }
  for(let i=0;i<6;i++){
   const item=swords[i],side=i<3?-1:1,rank=i<3?2-i:i-3
   const spread=level>=3?1:level===2?.84:.71
   const a=elapsed-rank*.048
   const wind=a>0&&a<.21?sin(a*PI/.21):0
   const strike=a>.21&&a<.61?sin((a-.21)*PI/.4):0
   const drift=quiet||low?0:sin(time*2+rank*1.16)*.025
   const x=(.41+.391*rank)*spread
   item.position.set(side*(x+.089*strike-.043*wind),1.405-.29*rank+drift-.12*wind+.145*strike,
    (rank-1)*.071+.19*strike-.09*wind)
   item.rotation.z=-side*((.254+.028*rank)*spread+.128*strike-.06*wind)
   item.rotation.x=.218*strike-.084*wind
   item.children[1].rotation.z=-item.rotation.z*.82+drift*1.8
  }
 }
 update(0,true,false,Infinity)
 return {root,swords,update}
}
