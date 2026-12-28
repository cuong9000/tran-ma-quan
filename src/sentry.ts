import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import type {Tower} from './command'

type V=[number,number,number]
type Ring=[height:number,width:number,depth:number,z?:number]
const up=new T.Vector3(0,1,0),signs=[-1,1]
const iron=0x273041,steel=0x526074,ink=0x111727,flax=0xdca875,gilt=0xffd77b,brass=0xc17c30
const red=0xa31026,scarlet=0xef3621,teak=0x8a371a,wood=0x481e1d,boot=0x291822,trim=0x2e6571
const jewels:Record<Tower,number>={arrow:0xffc060,thunder:0xb898ff,flame:0xff5920,ice:0x7ffaff}
const smooth=T.MathUtils.smoothstep

// One rigid weight per vertex. All moving pieces share a draw and the
// ornament pass is a suffix of its index buffer, dropped on small devices.
function armourKit(){
 const bones:T.Bone[]=[],pieces:T.BufferGeometry[]=[],fine:T.BufferGeometry[]=[]
 // The compact index reuses the original skin weights and normals. Collapse
 // alternate radial segments, keeping the silhouettes and every joint.
 const compact:number[]=[]
 let offset=0
 function joint(parent:T.Object3D,name:string,x=0,y=0,z=0){
  const b=new T.Bone()
  b.name=name;b.position.set(x,y,z)
  parent.add(b)
  const id=bones.push(b)-1
  function add(geo:T.BufferGeometry,c:number,detail=false,ring=0){
   geo.deleteAttribute('uv')
   const n=geo.attributes.position.count,colors=new Float32Array(n*3)
   const ids=new Uint16Array(n*4),weights=new Float32Array(n*4)
   const rgb=new T.Color(c)
   for(let i=0;i<n;i++){rgb.toArray(colors,i*3);ids[i*4]=id;weights[i*4]=1}
   geo.setAttribute('color',new T.BufferAttribute(colors,3))
   geo.setAttribute('skinIndex',new T.BufferAttribute(ids,4))
   geo.setAttribute('skinWeight',new T.BufferAttribute(weights,4))
   if(!detail){
    const idx=geo.index!,cylinder=geo instanceof T.CylinderGeometry
    const count=cylinder?geo.groups[0].count:idx.count
    const step=ring+(cylinder?1:0)
    const point=(i:number)=>{
     const id=idx.getX(i)
     return offset+id-(ring>=6&&ring%2===0?(id%step)%2:0)
    }
    for(let i=0;i<count;i+=3){
     const a=point(i),b=point(i+1),c=point(i+2)
     if(a!==b&&a!==c&&b!==c)compact.push(a,b,c)
    }
    offset+=n
   }
   ;(detail?fine:pieces).push(geo)
  }
  function block(p:V,size:V,c:number,roll=0,tilt=0,detail=false){
   add(new T.BoxGeometry(...size).rotateZ(roll).rotateX(tilt).translate(...p),c,detail)
  }
  function rod(from:V,to:V,r:number,c:number,end=r,n=6,detail=false){
   const a=new T.Vector3(...from),v=new T.Vector3(...to).sub(a),p=a.addScaledVector(v,.5)
   const geo=new T.CylinderGeometry(end,r,v.length(),n)
   add(geo.applyQuaternion(new T.Quaternion().setFromUnitVectors(up,v.normalize())).translate(p.x,p.y,p.z),c,detail,n)
  }
  // Elliptical courses with offset centres contour the helmet, layered
  // cuirass and flared armour skirt without scaling individual spheres.
  function rings(c:number,profile:Ring[],n=10,detail=false,x=0){
   const pos:number[]=[],idx:number[]=[]
   profile.forEach(([y,w,d,z=0],k)=>{
    for(let j=0;j<n;j++){
     const a=j*2*Math.PI/n
     pos.push(x+w*Math.sin(a),y,z+d*Math.cos(a))
     if(k){
      const p=(k-1)*n+j,q=(k-1)*n+(j+1)%n
      idx.push(p,q,p+n,p+n,q,q+n)
     }
    }
   })
   const end=(profile.length-1)*n
   for(let j=1;j<n-1;j++)idx.push(0,j+1,j,end,end+j,end+j+1)
   const geo=new T.BufferGeometry()
   geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
   geo.setIndex(idx);geo.computeVertexNormals()
   add(geo,c,detail,n)
  }
  return {b,rod,block,rings}
 }
 function finish(){
  const geometry=mergeGeometries([...pieces,...fine])
  const cheap=pieces.reduce((a,g)=>a+g.index!.count,0)
  for(const g of [...pieces,...fine])g.dispose()
  const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.52,metalness:.31})
  const mesh=new T.SkinnedMesh(geometry,material)
  // Vertices are authored directly in their joint's local coordinates.
  mesh.bind(new T.Skeleton(bones,bones.map(()=>new T.Matrix4())),new T.Matrix4())
  mesh.boundingSphere=new T.Sphere(new T.Vector3(0,.94,0),1.83)
  mesh.name='watch-guard'
  mesh.receiveShadow=true
  return {mesh,cheap,compact}
 }
 return {joint,finish}
}

// The double-ended limbs recurve towards their string nocks. Each string
// half tracks the shared travelling nut through discharge and cocking.
export function sentry(side:number){
 const root=new T.Group(),{joint,finish}=armourKit()
 root.name=side<0?'west-gunner':'east-gunner'
 const pivot=joint(root,'traverse')
 pivot.rings(wood,[[0,.29,.29],[.1,.31,.31],[.18,.19,.19],[.77,.115,.115],[.93,.19,.19]],8)
 for(const y of [.12,.72,.84])pivot.rod([0,y,0],[0,y+.045,0],y<.2?.29:.17,brass,undefined,8)
 const deck=joint(pivot.b,'elevation',0,1.08)
 const gun=joint(deck.b,'bolt-guide')
 const muzzle=new T.Object3D()
 muzzle.name='muzzle';muzzle.position.z=-.94;gun.b.add(muzzle)
 gun.block([0,-.084,-.17],[.157,.125,1.32],wood)
 gun.block([0,-.036,-.17],[.18,.033,1.36],brass)
 gun.block([0,-.01,-.17],[.063,.024,1.36],ink)
 gun.rod([0,0,-.85],[0,0,-.95],.081,brass,.066,8)
 gun.rod([0,0,-.94],[0,0,-.961],.047,ink,undefined,8,true)
 for(const z of [-.7,-.36,.08,.36])gun.block([0,-.08,z],[.171,.151,.036],brass)
 const bolt=joint(gun.b,'quarrel')
 bolt.rod([0,0,.36],[0,0,-.86],.019,gilt)
 bolt.rod([0,0,-.81],[0,0,-1.04],.064,steel,0,5)
 const wires=signs.map(s=>{
  pivot.rod([s*.103,.84,0],[s*.136,1.08,0],.063,teak)
  pivot.rod([s*.07,1.08,0],[s*.164,1.08,0],.09,brass)
  gun.block([s*.16,-.082,.35],[.275,.07,.068],teak)
  gun.rod([s*.238,-.16,.35],[s*.238,.035,.35],.035,iron)
  const path:V[]=[[s*.06,-.071,-.51],[s*.305,-.023,-.477],[s*.62,.021,-.345],[s*.813,.04,-.201],[s*.89,.066,-.288]]
  for(let j=1;j<path.length;j++){
   const a=path[j-1],b=path[j]
   gun.rod(a,b,.083-.011*j,j===4?brass:teak,.074-.011*j,6)
   gun.rod([a[0],a[1]+.06,a[2]],[b[0],b[1]+.042,b[2]],.021,gilt,.014,4,true)
   gun.rod(b,[b[0]+s*.038,b[1],b[2]],.089-.011*j,brass)
  }
  gun.rod([s*.2,.015,-.48],[s*.36,.133,-.61],.051,brass,.005)
  bolt.block([s*.023,.017,.211],[.012,.061,.14],red,-s*.8,.16)
  const wire=joint(gun.b,'string',s*.87,.066,-.254)
  wire.rod([0,0,0],[0,1,0],.009,flax,undefined,3)
  return wire.b
 })
 // Distinct fork, flame and crystal silhouettes on the paired bow arms.
 const crystal=new T.MeshBasicMaterial({toneMapped:false})
 const charms:Record<Tower,T.BufferGeometry[]>={arrow:[],thunder:[],ice:[],flame:[]}
 for(const s of signs){
  const wing=(x:number,y:number,z:number,h:number,r:number,angle:number)=>
   new T.OctahedronGeometry().scale(r,h,r).rotateZ(-s*angle).translate(x*s,y,z)
  charms.arrow.push(wing(.29,.071,-.478,.104,.044,.73))
  for(let j=0;j<3;j++){
   charms.ice.push(wing(.31+.091*j,.071,-.47+.038*j,.194-j*.036,.048,.43+j*.19))
   charms.flame.push(wing(.38+.063*j,.075,-.42+.037*j,j===1?.186:.11,.066,.03+.22*j))
   charms.thunder.push(new T.BoxGeometry(.037,.149,.048).rotateZ((j%2?1.32:-.68)*s).translate((.335+j*.065)*s,.093+.046*j,-.447+j*.023))
  }
 }
 const gems={} as Record<Tower,T.BufferGeometry>
 for(const key of Object.keys(charms) as Tower[]){
  gems[key]=mergeGeometries(charms[key])
  for(const g of charms[key])g.dispose()
 }
 const inlay=new T.Mesh(gems.arrow,crystal)
 inlay.name='bow-seal';gun.b.add(inlay)
 const torso=joint(pivot.b,'cuirass',side*.09,.716,.842)
 torso.rings(ink,[[-.221,.243,.183],[-.075,.197,.143],[.092,.137,.119],[.347,.214,.139],[.44,.108,.091]])
 for(let j=0;j<4;j++){
  const y=.075+j*.076,w=.162+.014*j
  torso.rings(j%2?steel:iron,[[y,w,.142],[y+.031,w+.006,.144],[y+.092,w-.003,.129]])
  torso.rings(brass,[[y,w+.002,.144],[y+.013,w+.006,.145]],10,true)
 }
 torso.rings(brass,[[-.227,.245,.187],[-.204,.247,.189]])
 torso.rings(red,[[.018,.199,.147],[.047,.184,.145],[.098,.175,.143]])
 torso.rings(scarlet,[[.395,.137,.124],[.454,.149,.145],[.475,.096,.109]])
 torso.block([0,.289,.142],[.106,.106,.016],brass,.785)
 torso.block([0,.289,.153],[.076,.076,.012],trim,.785)
 const head=joint(torso.b,'helm',0,.459,-.021)
 head.rings(flax,[[-.015,.06,.066,-.032],[.065,.104,.133,-.026],[.181,.103,.109]])
 head.rings(iron,[[.008,.162,.139,.044],[.085,.131,.118,.046],[.19,.124,.094,.041]])
 head.rings(steel,[[.101,.146,.162],[.196,.128,.135],[.257,.066,.072],[.271,.024,.025]],12)
 head.rings(brass,[[.089,.153,.164],[.114,.154,.169],[.121,.142,.158]],12)
 head.rings(brass,[[.01,.165,.142,.044],[.028,.164,.143,.044]],10,true)
 head.block([0,.12,-.168],[.062,.062,.021],gilt,.785)
 head.block([0,.12,-.181],[.038,.038,.01],red,.785)
 for(const s of signs){
  head.rod([0,.259,0],[0,.196,s*.138],.014,brass,.01,4,true)
  head.rod([0,.196,s*.138],[0,.117,s*.167],.01,brass,.017,4,true)
 }
 head.rod([0,.242,0],[0,.342,0],.041,gilt,.012)
 head.block([0,.077,-.146],[.153,.038,.017],ink)
 head.rod([0,.306,.012],[side*.038,.334,.132],.025,red,.058)
 head.rod([side*.038,.334,.132],[side*.105,.229,.302],.059,scarlet,.009)
 const cape=joint(torso.b,'silk',side*.104,.411,.136)
 cape.rod([0,0,0],[side*.139,-.19,.112],.067,red,.079,5)
 cape.rod([side*.139,-.19,.112],[side*.291,-.42,.15],.08,red,.043,5)
 cape.rod([side*.291,-.42,.15],[side*.336,-.53,.199],.043,scarlet,.003,4)
 cape.rod([0,0,0],[side*.078,-.271,.132],.035,scarlet,.043,4)
 cape.rod([side*.078,-.271,.132],[side*.106,-.45,.221],.043,red,.012,4)
 cape.rod([side*.271,-.39,.145],[side*.283,-.408,.148],.054,brass,.049,5,true)
 const arms=signs.map(s=>{
  const x=side*.09+s*.161,z=.875+s*side*.152
  pivot.rod([x,.09,z],[x-s*.017,.344,z-.072],.079,boot,.063)
  pivot.rod([x-s*.017,.344,z-.072],[x-s*.048,.686,.851],.076,iron,.107)
  pivot.rings(boot,[[.017,.094,.155,z-.061],[.094,.093,.152,z-.061],[.158,.077,.088,z-.016]],8,false,x)
  pivot.rings(ink,[[.002,.096,.157,z-.061],[.035,.096,.157,z-.061]],8,true,x)
  pivot.rod([x,.283,z-.11],[x,.383,z-.124],.082,steel)
  for(let j=0;j<2;j++)pivot.rod([x,.142+j*.11,z-.017-j*.033],[x,.168+j*.11,z-.022-j*.033],.083,brass,undefined,6,true)
  // Diagonal harness and lapped shoulder guards read from the battlement.
  torso.rod([s*.158,.38,.088],[-s*.097,.112,.126],.026,wood)
  torso.rod([s*.158,.381,.095],[-s*.097,.113,.135],.018,brass,undefined,5,true)
  const shoulder=joint(torso.b,'pauldron',s*.194,.365,0)
  shoulder.rings(iron,[[-.119,.124,.121],[.004,.117,.131],[.086,.067,.087],[.094,.026,.031]],8)
  shoulder.rings(brass,[[-.108,.127,.126],[-.084,.131,.133]],8)
  shoulder.rings(steel,[[-.073,.14,.141],[.008,.119,.133],[.064,.101,.107]],8,true)
  shoulder.block([0,-.01,.139],[.056,.056,.013],gilt,.785,0,true)
  const upper=joint(pivot.b,'upper-arm'),lower=joint(pivot.b,'bracer')
  upper.rod([0,0,0],[0,1,0],.076,ink,.058)
  lower.rod([0,0,0],[0,1,0],.068,steel,.051)
  lower.rod([0,.17,0],[0,.25,0],.069,brass)
  lower.rod([0,.78,0],[0,.84,0],.06,brass,undefined,6,true)
  lower.rod([0,.864,0],[0,1.11,0],.057,boot)
  return {s,upper:upper.b,lower:lower.b,shoulder:shoulder.b}
 })
 const {mesh,cheap,compact}=finish()
 root.add(mesh)
 const hand=new T.Vector3(),jointPoint=new T.Vector3(),elbow=new T.Vector3(),delta=new T.Vector3()
 function link(part:T.Bone,from:T.Vector3,to:T.Vector3){
  part.position.copy(from)
  delta.subVectors(to,from)
  part.scale.y=delta.length()
  part.quaternion.setFromUnitVectors(up,delta.normalize())
 }
 function update(level:number,kind:Tower,aim:T.Vector3,sinceShot:number,sinceHit:number,clock:number,reduced:boolean,low:boolean){
  const t=reduced?0:clock
  const kick=reduced?0:smooth(sinceShot,0,.042)*(1-smooth(sinceShot,.042,.32))
  const dodge=reduced?0:smooth(sinceHit,0,.094)*(1-smooth(sinceHit,.14,.53))
  const cock=reduced?1:smooth(sinceShot,.18,.92)
  const wind=Math.sin(3.8*t+side)
  const pitch=Math.asin(T.MathUtils.clamp(aim.y,-1,1))
  mesh.geometry.setDrawRange(0,low?cheap:mesh.geometry.index!.count)
  pivot.b.rotation.y=Math.atan2(-aim.x,-aim.z)
  deck.b.rotation.x=pitch
  gun.b.position.z=.104*kick
  const nut=-.249+.619*cock
  for(const wire of wires)link(wire,wire.position,hand.set(0,0,nut))
  bolt.b.scale.setScalar(.0001+.9999*smooth(cock,.74,1))
  inlay.visible=level>0
  if(level){
   inlay.geometry=gems[kind]
   crystal.color.setHex(jewels[kind]).multiplyScalar(1.03+.12*level+1.96*kick+.08*wind)
  }
  torso.b.rotation.x=-.172+.099*kick-.235*dodge+.021*wind-.082*(1-cock)
  torso.b.rotation.z=-side*(.049+.167*dodge)
  head.b.rotation.x=.106+.57*pitch-.11*dodge
  cape.b.rotation.set(.237*wind,.24*Math.sin(t*2.65),side*(.19*wind+.51*kick))
  for(const {s,upper,lower,shoulder} of arms){
   // Solve from the shoulder to the rotating stock, bending each elbow
   // outwards as recoil shortens the reach. Hands track the crank on reload.
   jointPoint.copy(shoulder.position).applyQuaternion(torso.b.quaternion).add(torso.b.position)
   const crank=s===side?Math.sin(cock*Math.PI):0
   hand.set(s*.238,-.052+.061*crank,.35+gun.b.position.z+.075*crank)
   hand.applyQuaternion(deck.b.quaternion).add(deck.b.position)
   const bend=Math.sqrt(Math.max(.002,.269**2-.25*jointPoint.distanceToSquared(hand)))
   elbow.lerpVectors(jointPoint,hand,.5)
   elbow.x+=s*(.041+.64*bend)
   elbow.y-=.067+.55*bend
   elbow.z+=.068
   link(upper,jointPoint,elbow)
   link(lower,elbow,hand)
  }
 }
 function dispose(){
  root.removeFromParent()
  mesh.geometry.dispose();mesh.material.dispose();mesh.skeleton.dispose()
  for(const g of Object.values(gems))g.dispose()
  crystal.dispose()
 }
 return {root,muzzle,update,dispose,mesh,compact,inlay}
}
