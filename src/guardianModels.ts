import * as T from 'three'
import {guardianSculpt} from './guardianSculpt'
import {guardianFaces} from './guardianFaces'
import {coiffure} from './immortalHead'
import {guardianLight} from './guardianLight'
import {strokes,type GuardianPost} from './guardianBattle'

const tau=Math.PI*2, sides=[-1,1]
const gold=0xe5ab46, ivory=0xffedbc, ink=0x10192f, jade=0x25cea0, blue=0x58dfff
const teal=0x006a66, night=0x123752, pearl=0xfffad9, crimson=0xcb2332
const {sin,cos}=Math

// Quills have an arched spine, a tapered tip and two differently angled vanes.
// Local +Y runs from the base to the point of the quill.
function quill(){
 const g=new T.SphereGeometry(1,8,7)
 const p=g.attributes.position
 for(let i=0;i<p.count;i++){
  const t=.5+.5*p.getY(i)
  p.setXYZ(i,p.getX(i)*(1.46-t),t-.5,.26*p.getZ(i)+.9*t*t)
 }
 g.computeVertexNormals()
 return g
}

// Compiled once, then shared between all five characters and their attacks.
// Dimensions of the ellipsoids are radii, long parts use two joint positions.
export function guardianKit(root:T.Group,post?:GuardianPost){
 const mat=new T.MeshStandardMaterial({metalness:.21,roughness:.43})
 mat.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
   float edge=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
   outgoingLight+=diffuseColor.rgb*(.043+edge*edge*.47);
   #include <opaque_fragment>`)
 }
 const bright=new T.MeshBasicMaterial({toneMapped:false,fog:false})
 const space=new T.Matrix4(),axis=new T.Vector3(0,1,0),dir=new T.Vector3(),part=new T.Object3D(),color=new T.Color()
 const meshes:T.InstancedMesh[]=[]
 function batch(g:T.BufferGeometry,capacity:number,lit=false){
  const mesh=new T.InstancedMesh(g,lit?bright:mat,capacity)
  mesh.frustumCulled=false
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.name='guardian'
  mesh.count=0
  root.add(mesh)
  meshes.push(mesh)
  return (col:number)=>{
   part.updateMatrix()
   mesh.setMatrixAt(mesh.count,part.matrix.premultiply(space))
   mesh.setColorAt(mesh.count++,color.setHex(col))
  }
 }
 const orb=batch(new T.SphereGeometry(1,10,7),96)
 function oval(c:number,x:number,y:number,z:number,w:number,h:number,d:number,roll=0,tilt=0,yaw=0){
  part.position.set(x,y,z)
  part.rotation.set(tilt,yaw,roll,'ZXY')
  part.scale.set(w,h,d)
  orb(c)
 }
 function bone(g:T.BufferGeometry,capacity:number,lit=false){
  const draw=batch(g,capacity,lit)
  return (c:number,x:number,y:number,z:number,a:number,b:number,d:number,r:number,width=r)=>{
   dir.set(a-x,b-y,d-z)
   const length=dir.length()
   if(length<.00001||r<=0)return
   part.position.set((x+a)*.5,(y+b)*.5,(z+d)*.5)
   part.scale.set(r,length,width)
   part.quaternion.setFromUnitVectors(axis,dir.multiplyScalar(1/length))
   draw(c)
  }
 }
 const taper=bone(new T.CylinderGeometry(.68,1,1,9),110)
 const tip=bone(new T.ConeGeometry(1,1,7),166)
 const leaf=bone(quill(),96)
 const flare=bone(new T.OctahedronGeometry(1).scale(1,.5,1),345,true)
 const line=bone(new T.CylinderGeometry(1,1,1,5),315,true)
 const hex=bone(new T.CylinderGeometry(.87,1,1,6),60)
 const sculpt=guardianSculpt(root,space)
 const faces=guardianFaces(root,space)
 const lights=guardianLight(root,space)
 // Local-space translucent filaments use the same depth-faded material as
 // the attack paths. In combat they must stay outside the depth prepass.
 const ribbons=strokes(post?.depth),{strip}=ribbons
 strip.name='guardian · aura'
 strip.matrixAutoUpdate=false
 ;(post?.root??root).add(strip)
 const a=new T.Vector3(),b=new T.Vector3(),normal=new T.Vector3()
 function ribbon(c:number,x:number,y:number,z:number,q:number,r:number,s:number,w:number,end:number,alpha:number,
  nx=0,ny=1,nz=0){
  normal.set(nx,ny,nz).normalize()
  ribbons.line(a.set(x,y,z),b.set(q,r,s),w,end,normal,c,alpha)
 }
 let energy=0,stance=0,bite=0
 function begin(intensity=0,hue=gold,survival=0,jaws=0){
  stance=survival;bite=jaws
  energy=intensity
  lights.begin(intensity)
  faces.begin()
  sculpt.begin(intensity,hue)
  for(const mesh of meshes)mesh.count=0
 }
 function end(){
  ribbons.flush()
  if(strip.visible){strip.matrix.copy(space);strip.matrixWorldNeedsUpdate=true}
  sculpt.finish()
  lights.finish()
  for(const m of meshes){
   m.visible=!!m.count
   if(m.count)m.instanceMatrix.needsUpdate=m.instanceColor!.needsUpdate=true
  }
 }
 function dispose(){
  strip.removeFromParent();strip.material.dispose();strip.geometry.dispose()
  lights.dispose()
  faces.dispose()
  sculpt.dispose()
  for(const m of meshes){m.removeFromParent();m.geometry.dispose();m.dispose()}
  mat.dispose()
  bright.dispose()
 }
 return {space,oval,taper,tip,leaf,flare,line,hex,ribbon,clearArt(){strip.visible=false},begin,end,dispose,path:sculpt.path,detail:sculpt.detail,face:faces.face,shine:lights.shine,
  wound:sculpt.wound,get awakening(){return energy},get stance(){return stance},get bite(){return bite}}
}

type Kit=ReturnType<typeof guardianKit>

// Keep the whole spine traceable from the neck to the waving tail. The
// high arch contracts at release and the talons extend into the downstroke.
export function dragon(k:Kit,t:number,power:number,low:boolean){
 const {oval,tip,flare,path,awakening:fire}=k
 k.detail(low)
 const emerald=0x0d493f,mint=0x86d7b9,bronze=0x916120,cream=0xbebfaa
 const wave=.115*sin(2*t)-.15*power+.21*k.stance,tail=.16*sin(t*2.6)+.38*k.stance*sin(t*4)
 const back:[number,number,number,number][]=[
  [-2.96,.03+tail,-.05,.04],[-2.77,.29+tail,.03,.111],[-2.44,.17+tail,.07,.162],
  [-1.96,-.12+wave,.12,.191],[-1.49,-.22+wave,.12,.246],[-1.04,.01+wave,.04,.278],
  [-.57,.47+wave,-.03,.307],[-.14,.49+wave,-.18,.318],[.28,.09+wave,-.23,.343],
  [.72,-.36+wave*.4,-.19,.369],[1.17,-.49,-.09,.368],[1.47,-.27,0,.38],
  [1.41,.14,.021,.35],[1.29,.51,.047,.327]]
 path(0x0a3c35,back,24,'scale',0x0e5446,6)
 for(let i=-3;i<=3;i++){
  const u=i*.114
  path(i===-1?0x257c66:emerald,[[-2.71,.28+tail,.01,.058],[-2.94+u*.37,.11+tail,u*.31,.098,.043],
    [-3.05+u*.61,-.28+tail,u*.52,.105,.042],[-2.86+u*.76,-.66+u*.44+tail,u*.47,.059,.034],
    [-2.91+u*.75+.231*sin(2*t+i*.7),-.96+u*.76+tail,u*.64,.002]],8,'mane',mint,3)
 }
 // Each tuft follows the tangent and outer normal of the adjacent vertebra.
 for(let i=1;i<11;i++){
  const [x,y,z,r]=back[i],p=back[i-1],q=back[i+1]
  const len=Math.hypot(q[0]-p[0],q[1]-p[1]),dx=(q[0]-p[0])/len,dy=(q[1]-p[1])/len
  const bend=.073*sin(t*3-i*.9)
  for(let j=0;j<(low?1:2);j++){
   const h=r+.09+.036*sin(i*2.57+j)+.148*fire,n=j?.065:-.045
   path(j?0x287b6a:0x164c40,[[x-dy*r*.65,y+dx*r*.65,z,.079],
    [x-dy*h-.119*dx,y+dx*h-.119*dy,z+n,.068,.046],
    [x-dy*(h+.051)-.294*dx,y+dx*(h+.051)-.294*dy+bend,z+n,.061,.027],
    [x-dy*h-.581*dx,y+dx*h-.54*dy+bend,z+n,.002]],7,'mane',j?mint:cream,2)
  }
  if(!low&&i%2===0)for(const s of sides)path(bronze,[[x,y+r*.61,z+s*r*.74,.012],
    [x-.13*dx-dy*r*.54,y-.13*dy+dx*r*.54,z+s*r*.88,.028],
    [x-.27*dx-dy*r*.52,y-.27*dy+dx*r*.52,z+s*r*.86,.005]],6,'plain',gold,2)
  // Scale crests lift along the local dorsal normal as the charge climbs.
  if(i>3&&i%2===0)for(const s of sides){
   const lift=.11+.21*fire
   path(0x236453,[[x+.093*dx,y+.093*dy,z+s*r*.91,.025],
    [x-.086*dx-r*.43*dy,y-.086*dy+r*.43*dx,z+s*r,.083,.034],
    [x-.248*dx-r*.74*dy,y-.248*dy+r*.74*dx,z+s*r*.88,.073,.022],
    [x-.454*dx-(r+lift)*dy,y-.454*dy+(r+lift)*dx,z+s*r*.81,.002]],7,'gilt',ivory,2)
  }
 }
 const jaw=.04+.184*power
 k.shine(0x58fff4,2.448,.357-jaw*.48,.145,.662,.82)
 path(0x123f36,[[.98,.55,0,.12],[1.28,.621,.031,.421,.474],[1.577,.61,.085,.37,.442],
  [1.846,.491,.13,.228,.329],[2.151,.442,.139,.162,.281],[2.418,.432,.142,.156,.295],[2.541,.394,.14,.024,.171]],22,'hide',0x32856a,4)
 path(0x2c1514,[[1.53,.296,.113,.032],[1.857,.255-jaw*.34,.159,.113+jaw*.33,.314],
  [2.171,.237-jaw*.49,.154,.101+jaw*.4,.251],[2.39,.217-jaw*.55,.149,.041+jaw*.3,.142]],12)
 path(cream,[[1.58,.221,.109,.088],[1.864,.126-.48*jaw,.166,.098,.251],
  [2.205,.113-.82*jaw,.153,.085,.277],[2.397,.137-jaw,.161,.038,.089]],12,'plain',mint)
 oval(0x991d27,2.093,.166-jaw*.78,.159,.298,.068,.211)
 for(const s of sides){
  const z=s*.33
  k.shine(0x85fff5,.013,1.88,z*1.91,.363,.78)
  const locks=low?6:12
  for(let j=0;j<locks;j++){
   const u=j/(locks-1),y=.899-u*.659,v=.147*sin(u*7+t*2)
   const l=.111*cos(2.5*j),p=.151*sin(j*2.42)
   path(j%3===0?0x186856:0x456b55,[[1.487,y,.063+z,.062],[1.174,y+.133,z*(1.55+l),.106,.057],
    [.886+l,y+.239-u*.401,z*(1.78+p),.075,.046],[.606+l,y+.184+v-u*.536,z*(2.11+p),.048,.027],
    [.344-.218*cos(j),y+.36+v-u*.65,z*(1.93+p),.002]],8,'mane',j%3===0?mint:cream,3)
  }
  path(bronze,[[1.31,.86,z,.119],[1.123,1.2,z*1.37,.098],[.791,1.411,z*1.6,.083],
   [.354,1.54,z*1.771,.055],[.013,1.88,z*1.91,.002]],12,'gilt',0xebcb8a,4)
  path(bronze,[[.811,1.39,z*1.62,.072],[.721,1.598,z*1.84,.049],[.778,1.852,z*2.03,.001]],9,'plain',gold)
  path(bronze,[[1.115,1.211,z*1.31,.058],[1.131,1.431,z*1.54,.047],[.996,1.675,z*1.59,.002]],8,'plain',gold)
  path(emerald,[[1.453,.814,z,.101],[1.164,.916,z*1.81,.082],[.956,1.128,z*2.27,.001]],9,'plain',mint)
  path(0x133e42,[[1.786,.89,.05+s*.035,.03],[1.453,1.018,z*.86,.105,.048],
    [1.173,1.01,z*1.25,.112,.041],[.859,1.22+.184*fire,z*1.67,.072,.03],
    [.707,1.354+.291*fire,z*1.79,.001]],9,'gilt',mint)
  if(fire>.08){
   let px=.013,py=1.88,pz=z*1.91
   for(let i=1;i<=9;i++){
    const u=i/9,noise=sin(i*17.03+s+t*18)*sin(Math.PI*u)*.125
    const x=px+(1.733-.013)/9,y=1.88-.95*u+noise,v=z*(1.91-1.91*u)+.069*u+noise
    k.line(0xc4ffff,px,py,pz,x,y,v,.013*fire)
    px=x;py=y;pz=v
   }
  }
  const ez=.089+z*1.22
  oval(0x101a18,1.672,.669,ez,.181,.103,.065,-.27)
  oval(0xb5671a,1.699,.668,ez+s*.046,.102,.067,.047,-.24)
  flare(fire>.54?0xacffff:0xffbe32,1.624,.681,ez+s*.08,1.79,.644,ez+s*.082,.058+.023*fire)
  oval(ink,1.733,.661,ez+s*.096,.013,.043,.009)
  oval(ivory,1.736,.685,ez+s*.11,.012,.012,.009)
  path(bronze,[[1.912,.625,.09+z*.91,.029],[1.673,.764,ez+s*.024,.072,.052],
   [1.431,.836,.09+z*1.62,.05],[1.18,1.08,z*2.14,.002]],9,'plain',gold)
  path(0x0f392e,[[1.603,.551,.106+z*1.285,.037],[1.848,.486,.126+z*1.026,.044],
   [2.101,.425,.12+z*.849,.023],[2.423,.414,.11+z*.811,.003]],7,'plain',mint)
  oval(ink,2.401,.521,.147+z*.619,.073,.037,.048,-.38)
  for(let j=0;j<5;j++)tip(ivory,2.367-j*.12,.326,.15+z*.67,2.31-j*.119,.132+.027*j,.152+z*.72,j===0?.054:.032)
  tip(ivory,2.145,.15-jaw*.8,.15+z*.72,2.103,.281-jaw*.77,.16+z*.71,.037)
  path(mint,[[2.27,.387,z*.74+.16,.029],[2.693,.481,z*1.74,.023],[2.88,.775+wave,z*2.1,.016],
   [2.697,1.099+tail,z*2.53,.014],[2.222,1.082+tail,z*3.071,.011],[1.94,1.373+wave,z*3.55,.002]],7,'plain',cream,4)
  for(let j=0;j<3;j++){
   const x=2.272-j*.123
   path(0x987b50,[[x,.115-jaw,z*.375,.059],[x-.016,-.055-jaw,z*.535,.06],
    [x-.147,-.147-jaw,z*.55,.036],[x-.177,-.38+.08*j+wave-jaw,z*.741,.002]],7,'mane',cream,2)
  }
  for(const rear of [false,true]){
   const x=rear?-1.51:1.09,y=rear?-.176+wave:-.438
   const px=x+(rear?-.151:.43)-s*.284+(rear?-.11:.27)*power
   const py=y-(rear?.659:.488)-s*(rear?-.074:.178)+.061*sin(2.93*t+s)-(rear?.17:.061)*power
   const pz=s*(rear?.628:.862)
   path(0x11453b,[[x,y,s*.106,.152],[x-.153,y-.146,pz*.53,.137],
    [px-.235,py+.189,pz*.87,.091],[px-.104,py+.05,pz,.105],[px,py,pz,.071]],12,'hide',emerald)
   oval(bronze,px-.174,py+.083,pz,.055,.129,.129,-.397)
   oval(emerald,px,py,pz,.152,.103,.171)
   for(let j=-1;j<=1;j++){
    const v=pz+j*.102,h=-.067*j
    path(emerald,[[px,py,v,.063],[px+.149+h,py+.068*j,v+j*.079,.051],
     [px+.206+h,py-.023+.077*j,v+j*.147,.042]],7,'plain',0x516842,2)
    path(0x9b6921,[[px+.182+h,py+.079*j,v+j*.126,.05],[px+.269+h,py-.077+.083*j,v+j*.163,.037],
     [px+.249+h,py-.212+.072*j,v+j*.169,.002]],7,'plain',0xf8d482,2)
   }
  }
 }
}

export {tiger} from './guardianTiger'

// A wing pivots around the shoulder, with a second rotation at the wrist.
// The primary feathers fan around that joint; the coverts hide their roots.
function wing(k:Kit,t:number,power:number,low:boolean,s:number){
 const {path,flare,awakening:fire}=k
 const lift=.184*sin(t*4.18)-.397*power+k.stance*(.68+.35*sin(t*7)),near=s===1
 const shoulder=lift+(near?.14:.056)
 const c=cos(shoulder),d=sin(shoulder),n=low?11:15
 const point=(x:number,h:number,r:number,width:number,thickness:number):[number,number,number,number,number]=>
  [x,.071+h*c+r*d,s*(.21+r*c-h*d),width,thickness]
 const axis:[number,number,number]=[.79,-.53*d*s,.53*c]
 path(0x7d151a,[point(.25,.061,0,.183,.202),point(.211,.178,.61,.198,.193),
  point(.37,.44,1.164,.172,.124),point(.152,.599,1.686,.081,.074)],12,'feather',0xdc5720,4,axis)
 // Arched coverts spread forward from the wrist. The short inner row
 // stays on the arm as the large flight feathers tilt on the downstroke.
 for(let j=0;j<5;j++){
  const u=j/4,d=.21+u*1.15,h=.172+.462*u,l=.54+.28*u+.426*fire
  path(j%2?0xd03e0c:0xffbf42,[point(.447,h,d,.021,.024),
   point(.483,h+.093,d+.152,.124,.064),point(.43,h+.221,d+.39,.116,.045),
   point(.32,h+.281+.108*fire,d+l*.83,.065,.027),
   point(.193,h+.421+.174*fire,d+l,.002,.002)],8,'gilt',0xffdd8c,2,axis)
 }
 for(let i=0;i<n;i++){
  const u=i/(n-1),f=u*u
  const x=near?-1.56+1.84*f-.21*sin(u*4.52):-.51+.51*u+.41*f
  const z=(near?.16+2.5*sin(u*1.57):.91+1.87*sin(u*1.57))+.103*fire*u
  const h=(near?-.499+.52*u+1.49*f:-1.07+.73*u+1.46*f)+.056*cos(i*2.3+t*3.21)-.14*power
  const rise=.144*sin(3.14*u)
  const a=.208+.153*sin(u*3.68),b=.48*u+.085,v=.086+1.33*u
  const width=(low?.231:.179)*(.92+.14*sin(3.14*u))
  path(i%3?0xa3140a:0xba2f04,[point(a,b,v,.099,.043),
   point(a*.66+x*.34,.63*b+.37*h+rise,.64*v+.36*z,width,.068),
   point(a*.32+x*.68,.31*b+.69*h+.031,.32*v+.68*z,width*.96,.057),
   point(a*.09+x*.91,.09*b+.91*h-.057,.11*v+.89*z,width*.59,.035),
   point(x,h,z,.002,.002)],8,'feather',i%3?0xff8206:0xffbd3d,2,axis)
  const edge=point(x,h,z,0,0),stem=point(a*.24+x*.76,.23*b+.77*h-.03,.24*v+.76*z,0,0)
  if(i%4===1)k.shine(0xff7819,edge[0],edge[1],edge[2],.52,.78)
  flare(0xff9611,stem[0]+.038,stem[1],stem[2]+.038,edge[0],edge[1],edge[2],.019+.017*fire)
  if(fire>.06&&i%2===0){
   path(0xff9823,[point(x,h,z-.076,.028,.023),point(x-.088,h+.118*fire,z+.086*fire,.039*fire,.023),
    point(x-.249*fire,h+.218*fire,z+.074*fire,.002,.002)],6,'vein',0xffe195,2,axis)
  }
  for(let j=0;j<(low?1:2);j++){
   const l=j?.37:.649
   path(j?0x8e1b0f:0x7c0b1f,[
    point(a+.108,b+.061,v,.119,.083),point(a*(1-l*.58)+x*l*.58+.126,b+(h-b)*l*.54+rise+.095,v+(z-v)*l*.58,width,.082),
    point(a*(1-l)+x*l+.133,b+(h-b)*l+.026+j*.054,v+(z-v)*l,.003,.002)
   ],8,'feather',j?0xe96916:0xf13908,2,axis)
  }
 }
}

export function phoenix(k:Kit,t:number,power:number,low:boolean){
 const {oval,flare,path}=k
 k.detail(low)
 const vermilion=0xc5300b,sun=0xff9f1a,wine=0x7c0b14
 for(const s of sides)wing(k,t,power,low,s)
 // Three flowing, gold-eyed plumes trail behind the sacrum. Thin companion
 // streamers lag the main feathers, revealing the air flow on a downstroke.
 for(let i=-1;i<=1;i++){
  const y=-1.204+.34*i+.109*sin(t*3-i*.6)+.111*power+.37*k.awakening*(i+1),z=1.056+.32*i
  const x=-3.06+.192*Math.abs(i)
  path(wine,[[-.416,-.322,0,.098,.057],[-1.218,-.518+i*.154,z*.209,.134,.08],
   [-1.982,y+.223,z*.47,.132,.069],[-2.294,y-.107,z*.667,.104,.054],
   [x+.282,y-.113,z*.923,.147,.049],[x,y,z,.081,.027],
   [x-.237,y+.148+.086*sin(t*4-i),z+.15,.001]],10,'feather',sun,4)
  const ox=x+.281,oy=y-.111,oz=z*.928
  k.shine(0xff9624,ox,oy,oz+.074,.419,.63)
  oval(0xfabb42,ox,oy,oz,.193,.103,.074,.072,0,.405)
  oval(wine,ox+.022,oy,oz+.033,.146,.062,.063,.072,0,.405)
  flare(sun,ox+.112,oy,oz+.036,ox-.068,oy+.006,oz+.123,.028)
  if(!low)for(const s of sides){
   const d=s*.156
   path(vermilion,[[-.526,-.293,.084,.036],[-1.235,-.423+i*.176+d,z*.17,.051],
    [-2.122,y+.186+d,z*.433,.041],[-2.659,y-.109+d,z*.85,.026],
    [x-.351,y+.216+d+.133*sin(t*3+i),z+.23,.002]],6,'plain',0xffdb77,3)
  }
 }
 path(wine,[[-1.11,-.437,0,.018],[-.583,-.279,0,.27],[-.137,-.169,0,.444],
  [.455,-.053,0,.503,.449],[.834,.164,.016,.354],[.93,.558,.053,.237],
  [1.061,.839,.097,.192],[1.361,.881,.122,.196]],18,'feather',vermilion,5)
 for(const s of sides){
  // Neck hackles catch a line of light even as the bird turns side-on.
  for(let i=0;i<(low?6:10);i++){
   const u=i/(low?5:9),x=1.067-.388*u,y=.737-.954*u,z=s*(.162+u*.282)+.061
   path(i%2?0xa41b10:0x961612,[[x,y,z,.046],[x-.224,y-.108,z+s*.051,.101,.068],
    [x-.425,y-.129-.054*u,z+s*.079,.065,.032],[x-.61,y-.091-.179*u,z+s*.095,.002]],8,'feather',i%3?0xfe740d:sun,2)
  }
  const raised=s===-1
  const x=raised?.571:.236,y=raised?-.958:-1.434,z=s*.314
  path(wine,[[.286,-.192,s*.159,.164],[.165,-.436,s*.218,.187,.145],[.212,-.639,z,.047]],10,'feather',0xc3430b)
  path(0x6d3212,[[.212,-.594,z,.071],[.105,-.813,z,.061], [x,y,z,.041]],10,'hide',0xc4802c)
  oval(0x924114,x,y,z,.089,.059,.071)
  for(let i=-1;i<=1;i++){
   const v=z+i*.115
   path(0xb26b1c,[[x,y,z,.042],[x+.102,y-.036,v,.03],[x+.206,y-.043,v+.071*i,.02],
    [x+.251,y-.129,v+.081*i,.002]],6,'plain',0x54200e,2)
  }
 }
 path(0xb6250d,[[.943,.818,.087,.159],[1.206,.934,.094,.268,.234],[1.434,.971,.115,.249,.235],
  [1.637,.911,.116,.131,.149]],16,'feather',0xfb7a12)
 for(let i=-3;i<=3;i++){
  const v=i*.097,b=.084*sin(t*3+i)+k.awakening*(.223-.015*i*i)
  path(i%2?0xd83a0a:0xa0130c,[[1.484,1.079,.104,.037],[1.071,1.209,.128+v,.083,.038],
   [.689,1.269+v*.46,.145+v*1.47,.068,.03],[.305,1.503+v+b*.7,.164+v*1.7,.042,.022],
   [.084,1.443+v+b,.144+v*1.81,.002]],7,'feather',i%2?0xf5c657:sun,3)
 }
 path(0xad4d09,[[1.523,.924,.122,.114,.131],[1.758,.902,.115,.081,.101],
  [1.901,.851,.124,.058,.062],[1.982,.742,.123,.002]],12,'plain',0xf4be41)
 path(0x762912,[[1.506,.848,.121,.055,.092],[1.693,.79-.06*power,.12,.06,.078],
  [1.903,.794-.121*power,.122,.003]],10,'plain',0xd98015)
 for(const s of sides){
  const z=.106+s*.204
  oval(0x3e0d05,1.487,1.001,z,.114,.064,.037,.196)
  oval(sun,1.51,1.01,z+.028*s,.057,.042,.028)
  oval(ink,1.532,1.012,z+.048*s,.022,.032,.017)
  flare(pearl,1.518,1.025,z+.067*s,1.531,1.039,z+.069*s,.014)
  path(gold,[[1.602,1.011,z-.058*s,.022],[1.45,1.071,z+.025*s,.034],
   [1.263,1.157,z+.061*s,.025],[1.017,1.191,z+.137*s,.002]],7,'feather',sun)
  path(vermilion,[[1.541,.942,z,.021],[1.353,.891,z+.041*s,.072,.048],
   [1.089,.828,z+.069*s,.046],[.752,.97,z+.17*s,.002]],7,'feather',gold)
 }
}

// Concentric rows of shield plates follow the surface normal of an
// ellipsoid. Their broad, near-flat crowns and thin worn rims overlap.
function carapace(k:Kit,h:number,power:number,low:boolean){
 const {oval,path,flare,awakening:fire}=k
 const slate=0x29374a
 oval(0x171d27,-.277,h,0,1.865,1.078,1.382)
 oval(0x866339,-.277,h-.139,0,1.94,.157,1.434)
 oval(0x443c35,-.277,h-.167,0,1.889,.474,1.346)
 oval(0x785b36,-.277,h-.383,0,1.746,.329,1.194)
 for(let ring=0;ring<4;ring++){
  const n=ring===0?1:ring===1?6:ring===2?11:15
  const p=[0,.478,.968,1.356][ring],r=sin(p)
  for(let i=0;i<n;i++){
   const a=(i+(ring===2?.5:0))*tau/n,c=cos(a),s=sin(a)
   const extent=fire*(.15+.085*cos(p))
   const x=(1.861+extent)*r*c-.277,y=h+(1.082+extent)*cos(p),z=(1.377+extent)*r*s
   if(ring===2&&i%2===0)k.shine(0x1e88ff,x,y+.074,z,.58,.44)
   const nx=c*r/1.861,ny=cos(p)/1.082,nz=s*r/1.377
   const len=Math.hypot(nx,ny,nz),tx=-1.861*s,tz=1.377*c,span=Math.hypot(tx,tz)
   const lift=(d:number,w:number):[number,number,number,number,number]=>{
    const meridian=Math.hypot(1.861*c*cos(p),1.377*s*cos(p),1.082*r)
    return [x+d*nx/len,y+d*ny/len,z+d*nz/len,
     w*meridian*(ring===0?.32:ring===3?.286:.333),w*span*(ring===0?.34:3.97*r/n)]
   }
   path(0x151c2a,[lift(-.19,.976),lift(-.074,1),lift(-.023,.972),
    lift(.013,.891),lift(.069,.431),lift(.084,.001)],6,'scute',i%3===0?0x424752:slate,1,[tx,0,tz])
   // Blue light escapes from under the moving scutes, following their
   // tangent frames rather than a screen-space outline.
   if(fire>.01){
    path(0x214375,[lift(-.201,.93),lift(-.114,1.03),lift(-.074,1.02),lift(-.069,.98)],
     6,'vein',0x368cf4,1,[tx,0,tz])
   }
   if(ring<2||i%3===0)continue
   // Paired curling water tracks lie on selected stones, not on the seams.
   const ux=-tz*ny/(span*len),uy=(tz*nx-tx*nz)/(span*len),uz=tx*ny/(span*len)
   const number=low?4:8
   let px=0,py=0,pz=0
   for(let j=0;j<=number;j++){
    const u=j/number,phi=-2.91+4.71*u
    const q=(1-.71*u),along=.192*q*cos(phi),across=.274*q*sin(phi)
    const d=.126-.06*q
    const cx=x+along*ux+across*tx/span+d*nx/len
    const cy=y+along*uy+d*ny/len
    const cz=z+along*uz+across*tz/span+d*nz/len
    if(j)flare(j===number||power>.61?0x9eeaff:0x3396ff,px,py,pz,cx,cy,cz,.024+.018*power)
    px=cx;py=cy;pz=cz
   }
  }
 }
 for(const s of sides)for(let i=0;i<5;i++){
  const angle=.18+i*.615
  const plate=(a:number,d:number,w:number):[number,number,number,number,number]=>
   [-.277+(1.88+.16*fire)*cos(a),h+d,s*(1.422+.16*fire)*sin(a),w,w*.48]
  path(0x132748,[plate(angle-.243,.131,.007),plate(angle-.072,.074,.132),
   plate(angle+.126,.093,.155),plate(angle+.346,.172+.168*fire,.078),
   plate(angle+.509,.365+.283*fire,.002)],8,'gilt',0x5489ad,2,[cos(angle),0,s*sin(angle)])
 }
}

export function turtle(k:Kit,t:number,power:number,low:boolean){
 const {oval,tip,flare,path}=k
 k.detail(low)
 const basalt=0x232c3d,slate=0x46566c,bronze=0xb79255,azure=0x57c7ff
 const breath=.024*sin(2.18*t)-.104*power-.127*k.stance,deck=-.199+breath
 carapace(k,deck,power,low)
 for(const s of sides){
  for(const front of [false,true]){
   const dir=front?1:-1,z=s*.847
   const x=-.24+dir*.989,foot=x+dir*(.451-.31*k.stance)-s*.127
   // Bent shoulders absorb the weight of each shield pulse. All feet stay
   // fixed to the stone so the broad shell never floats like a sea turtle.
   path(basalt,[[x,deck,z*.799,.286],[x+.151*dir,-.451+breath,z,.459,.412],
    [x+.362*dir,-.594+breath,z*1.213,.414],
    [foot,-.902+breath*.38,z*1.341,.343],
    [foot+.042,-1.176,z*1.353,.349,.39],
    [foot+.143,-1.326,z*1.375,.293,.346],
    [foot+.143,-1.38,z*1.375,.015]],16,'hide',slate,4)
   for(let j=-1;j<=1;j++){
    const v=z*1.39+j*.228,f=foot+.344-.064*Math.abs(j)
    path(0x665439,[[f-.104,-1.147,v,.101],[f+.049,-1.194,v,.107,.097],
     [f+.197,-1.297,v+j*.037,.061],[f+.255,-1.39,v+j*.049,.009]],8,'plain',0xd4d2b3,2)
   }
   for(let j=0;j<(low?2:4);j++){
    const u=j*.119,h=-.714-u+breath*.49,px=foot+.033-.087*sin(6*u)
    const pz=z*1.35+s*(.31-.033*cos(4*u))
    path(0x272a37,[[px-.158,h+.158,pz-.11*s,.028],[px,h+.022,pz,.133,.071],
     [px+.081,h-.104,pz+.041*s,.016]],7,'plain',0x5d6061,2)
   }
  }
 }
 // The indigo snake rises from behind the top of the shell. On impact its
 // neck unfurls, the head travels forward, and its jaw opens toward the lane.
 const x0=1.13+.591*power,y0=1.396+.074*sin(t*2.1)-.064*power,z0=.143*sin(t*1.87)
 k.shine(0x35beff,x0+.584,y0-.119,z0,.45,.89)
 path(0x0b182d,[[-1.563,-.579,-.739,.033],[-2.16,-.262,-.04,.086],[-2.21,-.068,.419,.157],
  [-2.016,.24,.573,.184],[-1.932,.61,.546,.208],[-1.72,1.076,.42,.221],
  [-1.286,1.394,.238,.217],[-.842,1.234,-.094,.224],[-.462,.883,-.308,.226],
  [-.316,1.416,-.387,.197],[.036,1.77-.238*power,-.294,.172],
  [.634+.281*power,1.706-.198*power,-.121,.17],[x0,y0,z0,.113]],18,'hide',0x213a62,6)
 path(0x172338,[[x0-.148,y0+.054,z0,.116],[x0+.043,y0,z0,.164,.19],
  [x0+.294,y0-.026,z0,.144,.228],[x0+.564,y0-.111,z0,.084,.131],
  [x0+.626,y0-.121,z0,.009,.094]],14,'hide',0x344d71)
 path(0x746644,[[x0+.091,y0-.089,z0,.062,.109],[x0+.344,y0-.141-.042*power,z0,.061,.194],
  [x0+.595,y0-.173-.111*power,z0,.028,.081]],10,'plain',0x938c78)
 for(const s of sides){
  oval(ink,x0+.244,y0+.004,z0+s*.194,.081,.047,.044,-.32)
  flare(azure,x0+.201,y0+.023,z0+s*.227,x0+.328,y0-.014,z0+s*.223,.046)
  path(0x0d1d37,[[x0+.291,y0+.026,z0+s*.199,.017],[x0+.157,y0+.111,z0+s*.171,.042],
   [x0-.148,y0+.229+.169*k.awakening,z0+s*.148,.003]],7,'gilt',0x48648a)
  path(0x2269c1,[[x0+.381,y0-.14,z0+s*.173,.022],[x0+.576,y0-.157,z0+s*.092,.014],
   [x0+.696,y0-.204,z0+s*.038,.002]],6,'plain',blue)
  tip(ivory,x0+.472,y0-.132,z0+s*.133,x0+.496,y0-.212-.049*power,z0+s*.149,.026)
 }
 // Gular folds and the hooked keratin rim keep the tortoise's mouth
 // distinguishable from the longer, angular snake head above.
 const head=1.818+.189*power-.78*k.stance,lift=.101*sin(t*1.74)-.086*power-.48*k.stance
 path(basalt,[[.591,deck-.048,0,.351],[1.016,deck-.036,.042,.452],
  [1.372-.42*k.stance,-.081+lift,.096,.412],[head,.268+lift,.138,.387,.425],
  [head+.231,.351+lift,.152,.315,.378],[head+.479,.384+lift,.164,.174,.277],
  [head+.548,.33+lift,.171,.031,.097]],20,'hide',slate,5)
 path(0x433a2a,[[head-.428,-.117+lift,.131,.132,.192],[head-.071,-.024+lift,.153,.169,.327],
  [head+.249,.116+lift,.16,.101,.314],[head+.453,.239+lift,.175,.047,.224]],14,'plain',0x9a865f)
 for(const s of sides){
  const z=.139+s*.348
  path(0x7b6a4e,[[head-.362,.085+lift,z,.028],[head-.145,.049+lift,z+.052*s,.053],
   [head+.127,.164+lift,z+.016*s,.053],[head+.409,.274+lift,z-.067*s,.052],[head+.56,.271+lift,.161,.024]],8,'plain',bronze)
  oval(ink,head+.153,.439+lift,z+.006*s,.111,.079,.056,.078)
  oval(0x0d5192,head+.178,.445+lift,z+.051*s,.067,.059,.024)
  oval(azure,head+.194,.462+lift,z+.071*s,.039,.036,.017)
  oval(ink,head+.204,.451+lift,z+.081*s,.018,.029,.008)
  path(0x786248,[[head-.336,.392+lift,z,.013],[head-.103,.555+lift,z+.026*s,.051],
   [head+.122,.537+lift,z+.042*s,.066],[head+.312,.48+lift,z-.033*s,.013]],8,'plain',bronze)
  oval(ink,head+.458,.446+lift,.166+s*.182,.039,.027,.041,.38)
 }
}

// A narrow double-edged sword with swept guard and a contrasting spine.
export function sword(k:Kit,c:number,x:number,y:number,z:number,angle:number,r:number){
 const a=cos(angle)*r,b=sin(angle)*r
 k.taper(ink,x-a*.38,y-b*.38,z,x,y,z,.067*r)
 k.flare(gold,x-a*.46,y-b*.46,z,x-a*.32,y-b*.32,z,.103*r)
 k.flare(c,x,y,z,x+1.311*a,y+1.311*b,z,.082*r,.047*r)
 k.line(pearl,x,y,z+.035*r,x+1.19*a,y+1.19*b,z+.037*r,.018*r)
 for(const s of sides){
  k.tip(gold,x,y,z,x+.141*a-s*b*.246,y+.142*b+s*a*.246,z,.098*r)
 }
}

export function immortal(k:Kit,t:number,power:number,low:boolean,pose=false){
 const {oval,taper,flare,line,path,awakening:fire}=k
 k.detail(low)
 const white=0xebe7e1,cloth=0x536c82,trim=0xb1e6ff,skin=0xe9ae8d
 if(!pose)sword(k,trim,-1.55,-1.571,0,.102,3.06)
 // Land both feet on the inclined blade.
 for(const s of sides){
  const x=s*.458,z=s*.221,h=pose?0:x*.102
  path(white,[[0,-.19,z,.17],[x,-.87,z,.139],[x-.242,-1.278+h,z,.109]],10)
  oval(gold,x-.24,-1.182+h,z,.131,.054,.125)
  oval(white,x-.15,-1.318+h,z,.247,.097,.128,h*.8)
  oval(0x6e4a2c,x-.15,-1.397+h,z,.24,.03,.123,h*.8)
 }
 // Pleated outer robe and lapels, jade sash, gilded embroidered hem.
 path(white,[[-.045,.78,0,.117],[-.057,.58,0,.213,.342],[-.03,.29,0,.192,.283],
  [0,.014,0,.18,.218],[-.072,-.42,0,.282,.334],[-.148,-.78,0,.432,.459],
  [-.246,-1.12+.036*sin(t*2),0,.598,.582]],30,'silk',0x889eb7,5)
 // Jade clasp, hanging knot and overlaid embroidered skirts.
 oval(gold,.219,.021,0,.042,.104,.116)
 oval(0x23635d,.245,.021,0,.04,.083,.093)
 path(gold,[[.246,.04,0,.013],[.247,-.27,.06,.014],[.288,-.51,.104,.007]],7)
 oval(teal,.29,-.51,.104,.03,.069,.051)
 for(const s of sides){
  const hem=.047*sin(t*2.31+s)
  path(white,[[.036,.036,s*.143,.091,.079],[.039,-.247,s*.244,.183,.061],
    [-.024,-.642,s*.397,.283,.071],[-.174,-.903,s*.513,.351,.089],
    [-.421,-1.171+hem,s*.675,.381,.047]],14,'silk',0xc4d3e3,5)
  path(gold,[[.148,.023,s*.151,.014],[.206,-.241,s*.238,.01],[.208,-.632,s*.395,.018],
    [.114,-.888,s*.539,.012],[-.134,-1.235+hem,s*.703,.01]],6,'plain',ivory)
  path(cloth,[[-.09,.731,s*.129,.041],[.097,.562,s*.205,.062],
   [.195,.38,s*.047,.047],[.186,.117,-s*.109,.024]],8,'plume',gold)
  const flap=.11*sin(2.5*t+s)+.24*fire
  path(white,[[0,.021,s*.142,.067],[-.34,-.523,s*.291,.195,.126],
   [-.88,-.81+flap,s*.46,.238,.091],[-1.41,-.94+flap,s*.614,.176,.063],
   [-1.84,-.76+flap,s*.642,.002]],12,'silk',0xadd2ff)
  path(gold,[[.06,.024,s*.213,.012],[-.24,-.54,s*.413,.024],
   [-.81,-.94+flap,s*.537,.024],[-1.431,-1.04+flap,s*.667,.011],
   [-1.84,-.76+flap,s*.642,.002]],6)
  for(let i=0;i<(low?1:2);i++){
   const f=.17*sin(t*3.21+i*2+s)+fire*(.29+.21*i)
   path(i?cloth:white,[[-.14,.035,s*.18,.059],[-.79,-.259,s*.391,.092],
    [-1.38,-.201+f,s*.51,.114,.056],[-2.08,.04+f,s*.54,.071,.024],
    [-2.78,-.108+f,s*.84,.002]],8,'plume',i?trim:ivory)
  }
 }
 oval(cloth,0,.063,0,.247,.114,.261)
 for(const s of sides){
  oval(gold,0,.061+s*.079,0,.217,.026,.253)
  oval(teal,.018,.055,.246*s,.091,.082,.038)
  const x=s===1?(pose?.56:1.07)+.24*power:-.76,y=s===1?.51+.25*power:.042+.044*sin(t*2)
  const z=s===1?-.245:.73
  path(white,[[-.09,.598,-s*.26,.16],[x*.18,.517,z*.61,.215],[x*.47,.47*y+.261,z*.82,.176],
   [x*.59,y-.051,z*.89,.175],[x*.749,y-.074,z,.19]],20,'silk',0xcde2fa)
  oval(gold,x*.74,y-.074,z,.037,.194,.193,-.28*s)
  oval(cloth,x*.756,y-.074,z,.04,.17,.162,-.28*s)
  path(white,[[x*.614,y,z*.89,.139],[x*.487,y-.299,z*.9,.176,.094],
   [x*.232,y-.59,z*.83,.129,.046],[x*.041,y-.679,z*.86,.008]],14,'silk',0xb5d2ef)
  path(0x364753,[[-.195,.642,-s*.22,.037],[-.093,.685,-s*.299,.123,.066],
   [.055,.644,-s*.308,.079],[.142,.558,-s*.371,.008]],12,'plain',gold)
  path(gold,[[-.282,.69,-s*.307,.008],[-.121,.76,-s*.324,.037],
   [.046,.708,-s*.359,.03],[.162,.566,-s*.373,.01]],8)
  for(let i=0;i<3;i++){
   const h=.49+i*.091,v=-s*(.379+.081*i+.118*fire)
   path(i===1?0x1a4c5f:0xb5c4ce,[[.18,h-.091,v,.008],[.052,h+.042,v,.073,.037],
    [-.106,h+.083,v,.095,.041],[-.291,h+.11+fire*.069,v-s*.084,.058,.029],
    [-.389-i*.078,h+.223+fire*.125,v-s*.104,.002]],8,'gilt',0xcee7e6,2)
  }
  taper(0xa78049,x*.68,y-.073,z,x*.928,y,z,.077)
  oval(skin,x*.96,y,z,.163,.069,.079,.1*s)
  if(s===1){
   for(let j=0;j<2;j++)taper(skin,x*.993,y-.024*j,z+j*.046,x+.042+.162*power,y+.217-.133*power,z+j*.046,.022)
  }else sword(k,0xd9efff,x-.129,y-.079,z,3.732+power*.079,1.45)
  oval(skin,x*.976,y+.037,z+.044,.082,.044,.045,.45*s)
 }
 // Profile with a tapered jaw, hairline, eyes and crown.
 path(skin,[[-.046,.609,0,.145],[-.024,.757,0,.108],[.009,.863,0,.096],[.005,.969,0,.114]],14,'plain',0xb97c64)
 // Layer the wrap collar over the robe and under the chin in portrait view.
 for(const s of sides){
  path(0x355169,[[-.12,.79,s*.055,.048],[-.027,.764,s*.125,.048],[.106,.694,s*.117,.039],
   [.176,.601,s*.065,.031],[.19,.509,-s*.035,.021]],10,'plain',0x89b9d8)
  path(gold,[[-.107,.819,s*.065,.009],[-.013,.802,s*.133,.009],[.121,.722,s*.126,.008],
   [.206,.608,s*.067,.008],[.209,.512,-s*.035,.006]],6,'gilt',ivory)
 }
 coiffure(k,power,low,pose)
 for(let j=0;j<(low?6:14);j++){
  const y=.55+.195*sin(t*2.31+j),z=.021*(j-(low?2.5:6.5))
  path(ink,[[-.099,1.219,z*.58,.036],[-.287,1.098,z,.066],[-.868,y+.127,z*1.27,.054],
   [-1.43,y-.089,z*1.47,.034],[-1.88-.31*sin(j),y+.121,z*1.61,.002]],8,'mane',0x263348)
 }
 // Blades move around an inclined ellipse, alternating behind and in
 // front of the caster. At release they align with the casting hand.
 const n=pose&&fire===0?0:3
 for(let i=0;i<n;i++){
  const a=t*1.264+i*tau/n
  const x=1.878*cos(a),y=.21+1.138*sin(a),z=1.32*cos(a+.688)
  const angle=(1-power)*(.93+.369*sin(a)),length=.655*(pose?fire:1)
  sword(k,i%2?blue:trim,x+power*.358,y,z,angle,length)
 }
 // A fan of blades opens behind the casting shoulder. It folds back into
 // the hilt instead of leaving floating weapons after the volley.
 if(fire>.035)for(let i=-2;i<=2;i++){
  const a=2.736+i*.446*fire,c=cos(a),d=sin(a)
  const r=.732+.21*fire,x=-.269+c*r,y=.242+d*r,z=-.459+i*.142
  const l=fire*(.979-.094*Math.abs(i))
  k.shine(0x68eeff,x,y,z,.339,.65)
  path(0xa1f0f4,[[x,y,z,.017],[x+c*.17*l,y+d*.17*l,z,.089*l,.038*l],
   [x+c*.81*l,y+d*.81*l,z,.047*l,.026*l],[x+c*l,y+d*l,z,.001]],7,'gilt',ivory,2)
  line(0xe5ffff,x,y,z+.032*l,x+c*l,y+d*l,z,.014*l)
  flare(gold,x-d*.15*l,y+c*.15*l,z,x+d*.15*l,y-c*.15*l,z,.048*l)
 }
}
