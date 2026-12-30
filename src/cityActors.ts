import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {Surface} from './gateCitadel'
import {plots} from './cityCourt'
import {pulse} from './cityHallsKit'

type Role='merchant'|'porter'|'guard'|'smith'|'villager'
type Point=[number,number,number]
const sides=[-1,1],{sin,cos,PI}=Math
const brass=0xe9a74c,wood=0x814722,ink=0x211932,red=0xb62924,cream=0xffe3ab
const skin=0xd48b5e,leather=0x633320,steel=0x446078,jade=0x116f72

// One skin per actor and a shared batch of soft shadows; integer weights let the layered
// tunics, lacquered scales and carried loads keep their crisp silhouettes.
function rig(material:T.MeshStandardMaterial){
 const bones:T.Bone[]=[],pieces:T.BufferGeometry[]=[]
 function part(name:string,x:number,y:number,z:number,draw:(s:Surface)=>void){
  const b=new T.Bone(),s=new Surface()
  b.name=name;b.position.set(x,y,z)
  draw(s)
  const g=s.mesh(name,material).geometry.translate(x,y,z)
  const count=g.attributes.position.count
  const idx=new Uint16Array(count*4),weights=new Float32Array(count*4)
  for(let i=0;i<count;i++){idx[4*i]=bones.length;weights[4*i]=1}
  g.setAttribute('skinIndex',new T.Uint16BufferAttribute(idx,4))
  g.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
  pieces.push(g);bones.push(b)
  return b
 }
 function bake(name:string){
  const geometry=mergeGeometries(pieces)
  pieces.forEach(g=>g.dispose())
  const person=new T.SkinnedMesh(geometry,material)
  person.name=name;person.add(...bones)
  const skel=new T.Skeleton(bones)
  person.bind(skel)
  geometry.addEventListener('dispose',()=>skel.dispose())
  person.boundingSphere=new T.Sphere(new T.Vector3(0,.94,0),1.18)
  person.receiveShadow=true
  return person
 }
 return {part,bake}
}

function face(s:Surface,role:Role){
 const band=(h:number,r:number,y:number,w:number,color:number)=>s.rod([0,h,0],[0,y,0],r,color,w,10)
 band(-.117,.067,-.066,.061,skin)
 band(-.098,.054,-.053,.094,skin)
 band(-.054,.094,.053,.106,skin)
 if(role!=='guard'){
  band(.046,.109,.109,.074,ink)
  band(.109,.074,.13,.003,ink)
 }
 s.block(0,.002,-.064,.159,.161,.072,ink)
 for(const d of sides){
  s.block(.045*d,-.001,.092,.031,.011,.016,ink)
  s.block(.092*d,-.011,.007,.034,.054,.042,skin)
 }
 if(role==='guard'){
  band(-.031,.154,.029,.123,steel)
  s.block(0,-.031,.141,.124,.047,.023,ink)
  for(const d of sides)s.block(.031*d,-.032,.154,.032,.009,.009,cream)
  band(.019,.141,.044,.14,brass)
  band(.044,.14,.147,.064,steel)
  band(.147,.064,.182,.016,brass)
  s.rod([0,.169,0],[0,.264,-.074],.012,red,.05)
  s.rod([0,.264,-.074],[0,.187,-.261],.05,red,.003)
  s.block(0,.051,.132,.034,.095,.021,brass)
 }else if(role==='porter'||role==='merchant'){
  band(.035,.264,.209,.011,0xeeb570)
  band(.027,.269,.04,.268,wood)
  band(.027,.264,.028,.001,0xc18542)
  for(let i=0;i<10;i++){
   const a=PI*i/5
   s.rod([.26*cos(a),.04,.26*sin(a)],[0,.215,0],.005,0xc68b4e,.002,3)
  }
 }else{
  band(.03,.116,.074,.115,role==='smith'?red:jade)
  band(.119,.049,.172,.068,ink)
  band(.172,.068,.211,.002,ink)
  band(.126,.06,.143,.061,brass)
  if(role==='villager'){
   s.rod([-.133,.129,.016],[.114,.158,0],.01,brass)
   s.rod([0,.065,-.106],[0,-.383,-.17],.079,ink,.046)
   s.rod([0,-.375,-.17],[0,-.412,-.178],.048,red,.036)
  }else{
   band(-.044,.101,-.144,.039,0x311f22)
   s.block(0,-.043,.095,.103,.017,.021,ink)
  }
 }
}

function costume(s:Surface,role:Role,coat:number){
 const guard=role==='guard',smith=role==='smith'
 const width=smith?.18:.153
 s.rod([0,.38,0],[0,.665,0],.187,coat,.122,9)
 s.rod([0,.38,0],[0,.401,0],.191,guard?brass:cream,.187,9)
 s.rod([0,.632,0],[0,.933,0],.119,coat,width,9)
 s.rod([0,.933,0],[0,.989,0],width,coat,.073,9)
 for(const d of sides){
  s.rod([d*.081,.977,.068],[d*.052,.904,.151],.019,guard?brass:cream,.019)
  s.rod([d*.052,.904,.151],[-d*.081,.763,.119],.019,guard?brass:cream,.015)
 }
 s.rod([0,.609,0],[0,.689,0],.142,guard?red:leather,.137,9)
 s.block(0,.651,.137,.07,.053,.021,brass)
 if(guard){
  for(let j=0;j<4;j++){
   const h=.682+j*.062,r=.153+j*.006
   s.rod([0,h,0],[0,h+.061,0],r,steel,r-.008,10)
   s.rod([0,h,0],[0,h+.012,0],r+.003,brass,r+.003,10)
  }
  s.rod([0,.87,.163],[0,.87,.193],.059,brass,.047,8)
  s.rod([0,.87,.19],[0,.87,.21],.041,jade,.002,8)
  for(const d of sides)for(let i=0;i<3;i++){
   const x=.17*d,h=.859+i*.048
   s.rod([x,h,0],[x,h+.053,0],.104-i*.015,i===1?brass:steel,.093-i*.02,7)
   if(i===2)s.rod([x,h+.053,0],[x,h+.076,0],.053,brass,.002,7)
  }
  // Back cloak and two scarf tails flaring clear of the armour.
  s.quad([-.154,.936,-.087],[.154,.936,-.087],[.187,.379,-.223],[-.196,.441,-.239],red)
  s.rod([0,.967,0],[0,1.016,0],.158,red,.101,10)
 }else if(smith){
  s.quad([-.115,.402,.182],[.115,.402,.182],[.099,.936,.155],[-.099,.936,.155],leather)
  s.block(0,.661,.182,.236,.042,.017,wood)
  for(const d of sides)s.block(d*.081,.873,.169,.019,.024,.03,brass)
 }else{
  s.rod([-.084,.639,.133],[-.109,.351,.177],.034,red,.018)
  s.block(.113,.593,.107,.108,.142,.079,wood)
  s.block(.113,.598,.149,.109,.017,.02,brass)
  if(role==='porter'){
   s.block(0,.754,-.204,.246,.454,.177,wood)
   for(const d of sides){
    s.block(0,.754+.157*d,-.204,.263,.031,.19,brass)
    s.block(d*.101,.742,-.299,.032,.45,.026,leather)
   }
   s.rod([-.197,1.006,-.21],[.197,1.006,-.21],.062,cream)
  }
 }
}

function yoke(s:Surface){
 s.rod([-.762,.973,-.037],[.762,.973,-.037],.022,wood)
 for(const d of sides){
  const x=d*.628
  for(const z of [-.164,.094]){
   s.rod([x,.976,-.037],[x,.544,z],.009,cream)
  }
  s.rod([x,.336,-.037],[x,.558,-.037],.115,0xab5d29,.17,9)
  for(const y of [.369,.453,.539])s.rod([x,y,-.037],[x,y+.019,-.037],.13+(y-.33)*.227,brass,.132+(y-.33)*.227,9)
  for(let j=0;j<6;j++){
   const a=j*PI/3,u=x+.084*cos(a),z=-.037+.084*sin(a)
   s.rod([u,.516,z],[u,.588,z],.059,d<0?0xf17421:0x65a34b,.037)
   s.rod([u,.588,z],[u,.609,z],.037,d<0?red:0xb2d573,.002)
  }
 }
}

const up=new T.Vector3(0,1,0)
type BuildRig=ReturnType<typeof rig>
function workingArm(rig:BuildRig,d:number){
 const joint=new T.Vector3(d*.183,.939,.023)
 const arm=rig.part('Upper arm',0,0,0,s=>{
  s.rod([0,-.069,0],[0,-.043,0],.004,leather,.077,8)
  s.rod([0,0,0],[0,.26,0],.066,skin,.054,8)
  s.rod([0,-.043,0],[0,.074,0],.077,leather,.083,8)
  s.rod([0,.071,0],[0,.092,0],.084,red,.081,8)
 })
 const forearm=rig.part('Grip',0,0,0,s=>{
  s.rod([0,-.036,0],[0,.207,0],.049,skin,.043,8)
  s.rod([0,.087,0],[0,.198,0],.058,leather,.049,8)
  for(const h of [.084,.18])s.rod([0,h,0],[0,h+.014,0],.059,brass,.057,8)
  s.rod([0,.193,0],[0,.289,0],.063,0x8d4d2a,.057,8)
 })
 // Two 0.25-unit links meet at an elbow pushed down and out. The wrist follows
 // the actual handle angle, including the faster demo and level-up strikes.
 const wrist=new T.Vector3(),axis=new T.Vector3(),bend=new T.Vector3(),elbow=new T.Vector3()
 return (angle:number,dy:number)=>{
  const reach=d<0?.136:-.019
  wrist.set(0,(1.34-.229-reach*sin(angle))/1.09,(.275+reach*cos(angle))/1.09)
  joint.y=.939+dy
  axis.subVectors(wrist,joint)
  const length=axis.length()
  axis.normalize()
  bend.set(d,-1.52,0)
  bend.addScaledVector(axis,-bend.dot(axis)).normalize()
  elbow.lerpVectors(joint,wrist,.5).addScaledVector(bend,Math.sqrt(Math.max(0,.0625-length**2*.25)))
  arm.position.copy(joint)
  arm.quaternion.setFromUnitVectors(up,axis.subVectors(elbow,joint).normalize())
  forearm.position.copy(elbow)
  forearm.quaternion.setFromUnitVectors(up,axis.subVectors(wrist,elbow).normalize())
 }
}

function arm(rig:BuildRig,role:Role,d:number,coat:number){
 const guard=role==='guard',spear=guard&&d<0,balance=role==='merchant'&&d>0
 const bone=rig.part('Sleeve',d*.169,.905,0,s=>{
  const joint:Point=[d*.04,-.211,.024]
  const hand:Point=balance?[d*.216,.07,-.031]:[d*.053,spear?-.239:-.371,spear?.205:.099]
  s.rod([0,.068,0],[0,.031,0],.003,coat,.066,8)
  s.rod([0,.031,0],joint,.066,coat,.087,8)
  s.rod(joint,hand,.062,guard?steel:coat,.069,8)
  const cuff:Point=[hand[0]-.018*d,hand[1],hand[2]]
  s.rod(cuff,hand,.079,brass,.082,8)
  s.rod(hand,[hand[0],hand[1]-.082,hand[2]+.023],.054,skin,.039,6)
  if(spear){
   const [x,,z]=hand
   s.rod([x,-.765,z],[x,.663,z],.018,wood,.017,7)
   s.rod([x,.567,z],[x,.613,z],.04,brass,.03,7)
   s.rod([x,.618,z],[x,.852,z],.061,0xe0edff,.001,4)
   s.rod([x,.581,z],[x-.038,.409,z-.093],.063,red,.011)
  }
 })
 return (stride:number,rise:number)=>{
  bone.position.y=.905+rise
  if(!spear&&!balance)bone.rotation.x=d*stride*.36
 }
}

function leg(rig:BuildRig,d:number,role:Role){
 const guard=role==='guard',x=(role==='smith'?.094:.078)*d
 const thigh=rig.part('Thigh',x,.53,0,s=>{
  s.rod([0,0,0],[0,-.26,0],.073,ink,.058,7)
  if(role==='smith'){
   s.rod([0,0,0],[0,-.205,0],.079,0x9c402a,.075,7)
   s.rod([0,-.19,0],[0,-.218,0],.076,wood,.074,7)
  }
 })
 const shin=rig.part('Shin',x,.307,0,s=>{
  s.rod([0,.012,0],[0,-.244,0],.062,guard?steel:ink,.039,7)
  s.rod([0,-.087,0],[0,-.23,0],.069,leather,.046,7)
  s.rod([0,-.08,0],[0,-.105,0],.071,guard?brass:wood,.069,7)
 })
 const boot=rig.part('Boot',x,.072,0,s=>{
  s.block(0,-.019,.03,.103,.082,.164,ink)
  s.block(0,-.059,.03,.107,.024,.173,leather)
  s.block(0,-.028,.107,.094,.052,.055,guard?brass:leather)
 })
 return (phase:number,weight:number,rise:number)=>{
  // Straight stance stroke, raised return arc. Solve the knee from hip and
  // planted heel so the supporting boot stays fixed along the street.
  const u=(phase+(d>0?.5:0))%1,stroke=(u-.5)*2*PI
  const lift=u<.5?0:.101*weight*sin(stroke)**2
  const z=role==='smith'?d*.094:.163*weight*(u<.5?1-u*4:-cos(stroke))
  const h=.452+rise-lift
  const flex=Math.acos(Math.min(1,Math.hypot(h,z)/.492)),pitch=-Math.atan2(z,h)
  thigh.position.y=.524+rise
  thigh.rotation.x=pitch-flex
  shin.position.set(x,.524+rise-.246*cos(pitch-flex),-.246*sin(pitch-flex))
  shin.rotation.x=pitch+flex
  boot.position.set(x,.072+lift,z)
  boot.rotation.x=lift*2.4
 }
}

function figure(role:Role,coat:number,material:T.MeshStandardMaterial){
 const body=rig(material)
 const chest=body.part('Coat',0,0,0,s=>costume(s,role,coat))
 const head=body.part('Head',0,1.098,0,s=>face(s,role))
 const pole=role==='merchant'?body.part('Bamboo yoke',0,0,0,yoke):undefined
 const legs=sides.map(d=>leg(body,d,role))
 const arms=role==='smith'?sides.map(d=>workingArm(body,d)):sides.map(d=>arm(body,role,d,coat))
 const root=body.bake(role)
 root.scale.setScalar(role==='smith'?1.09:role==='villager'?.913:role==='guard'?1.066:1)
 return {root,pose(t:number,distance:number,speed:number,angle=0){
  const phase=distance/.652%1,stride=cos(2*PI*phase)*speed
  const rise=.005*speed-.019*stride*stride+.004*sin(t*2.37)+(role==='smith'?-.034*cos(angle):0)
  chest.position.y=rise
  chest.rotation.y=.126*stride
  head.position.y=1.098+rise
  head.rotation.x=role==='smith'?.35+.22*angle:.045+.043*cos(3*t)
  head.rotation.y=role==='smith'?.05:.224*sin(.749*t)
  if(pole){pole.position.y=rise;pole.rotation.z=stride*.049}
  for(const foot of legs)foot(phase,speed,rise)
  for(const hand of arms)hand(role==='smith'?angle:stride,rise)
 }}
}

function shadows(capacity:number){
 const geometry=new T.CircleGeometry(1,16).rotateX(-PI/2)
 const rgba=new Float32Array(4*geometry.attributes.position.count)
 rgba[3]=.65
 geometry.setAttribute('color',new T.BufferAttribute(rgba,4))
 const material=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false})
 const batch=new T.InstancedMesh(geometry,material,capacity)
 batch.frustumCulled=false
 batch.instanceMatrix.setUsage(T.DynamicDrawUsage)
 const matrix=new T.Matrix4().makeScale(.34,1,.404)
 return {batch,place(i:number,x:number,y:number,z:number){
  batch.setMatrixAt(i,matrix.setPosition(x,y,z))
 }}
}

export function cityActors(){
 const root=new T.Group()
 root.name='Inhabitants'
 const cloth=new T.MeshStandardMaterial({vertexColors:true,roughness:.74,side:T.DoubleSide})
 let count=0
 function route(role:Role,color:number,x:number,z:number,dx:number,dz:number,pace:number,offset:number){
  const actor=figure(role,color,cloth),index=count++
  root.add(actor.root)
  const radius=Math.hypot(dx,dz),yaw=Math.atan2(dx,dz)
  return (t:number,quiet:boolean)=>{
   const a=t*pace/radius+offset,u=sin(a),v=cos(a)
   const px=x+dx*u,pz=z+dz*u
   const floor=Math.max(0,1-Math.hypot(px,pz+.6)/1.55)*.104
   actor.root.position.set(px,floor,pz)
   actor.root.rotation.y=yaw+Math.atan2(.002+.058*u*u,v)
   const lap=Math.floor((a+PI/2)/PI)
   const travelled=radius*(2*lap+1+(lap%2?-u:u))
   actor.pose(t,travelled,quiet?0:Math.min(1,Math.abs(v)*3.4))
   shadow.place(index,px,floor+.013,pz)
  }
 }
 const walks=[
  route('merchant',0xa73623,0,-.973,9.17,0,1.075,.441),
  route('villager',jade,-4.754,.267,4.324,0,1.16,1.037),
  route('porter',0x973e28,.274,5.11,0,3.385,1.02,.144),
  route('guard',0x223564,-10.697,3.91,0,2.43,1.27,.934),
  route('guard',0x223564,10.675,-5.39,0,2.45,1.27,4.02),
  route('guard',0x223564,-5.884,-9.86,2.97,0,1.22,3.786)
 ]
 const smith=figure('smith',0x9c402a,cloth),shadow=shadows(walks.length+1)
 smith.root.position.set(plots.repair[0]-.371,.229,plots.repair[2]+1.483)
 smith.root.rotation.y=-PI/2
 const pos=smith.root.position
 shadow.place(walks.length,pos.x,pos.y+.01,pos.z)
 root.add(smith.root,shadow.batch)
 function update(time:number,quiet:boolean,repairRank:number,building:boolean,hammerAngle?:number){
  const t=quiet?0:time
  for(const walk of walks)walk(t,quiet)
  smith.root.visible=repairRank>0&&!building
  shadow.batch.count=walks.length+Number(smith.root.visible)
  shadow.batch.instanceMatrix.needsUpdate=true
  const fallback=-1.093*pulse(quiet?.57:t*.55%1,.059,.634,.848)
  if(smith.root.visible)smith.pose(t,0,0,quiet?fallback:hammerAngle??fallback)
 }
 update(0,true,0,false)
 return {root,update}
}
