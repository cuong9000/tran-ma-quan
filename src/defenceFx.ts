import * as T from 'three'
import type {Game} from './game'
import {flightTime} from './garrison'
import {fortressStage} from './fortressFx'
import {arrayFx,type DefencePost} from './arrayFx'
import type {Tower} from './command'

const gold=0xffbc54,brass=0x9d582c,roof=0x196361,ink=0x17233d,jade=0x39ac9f
const bone=0xffd6a2,armour=0x4d304a,coal=0x21162a,red=0xa12b35
const tau=Math.PI*2
const sides=[-1,1]
const enamel={
 arrow:{stone:ink,tile:roof,core:0xffb836,edge:0xfff6ba},
 thunder:{stone:0x231d48,tile:0x513080,core:0xaf6bff,edge:0xe7ebff},
 ice:{stone:0x0a2845,tile:0x28729b,core:0x4dcdff,edge:0xc0ffff},
 flame:{stone:0x3e1522,tile:0xb3311c,core:0xff5619,edge:0xffe166}
}

// All guard parts, opposing limbs and projectiles share the same six batches.
// Local matrices are composed in world space, so bolts travel from the
// parapet into the same depth buffer as the approaching creatures.
export function defenceFx(scene:T.Scene,camera:T.PerspectiveCamera,post?:DefencePost){
 const field=arrayFx(scene,post)
 const root=new T.Group()
 scene.add(root)
 const mat=new T.MeshStandardMaterial({roughness:.58,metalness:.39,flatShading:true})
 const lit=new T.MeshBasicMaterial({toneMapped:false})
 const meshes:T.InstancedMesh[]=[]
 const base=new T.Object3D(),part=new T.Object3D(),color=new T.Color()
 function batch(geo:T.BufferGeometry,bright=false){
  const mesh=new T.InstancedMesh(geo,bright?lit:mat,128)
  mesh.frustumCulled=false
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  meshes.push(mesh)
  root.add(mesh)
  return (c:number,x:number,y:number,z:number,w:number,h:number,d:number,rz=0,rx=0,ry=0)=>{
   part.position.set(x,y,z)
   part.scale.set(w,h,d)
   part.rotation.set(rx,ry,rz,'ZXY')
   part.updateMatrix()
   mesh.setMatrixAt(mesh.count,part.matrix.premultiply(base.matrixWorld))
   mesh.setColorAt(mesh.count++,color.setHex(c))
  }
 }
 const block=batch(new T.BoxGeometry())
 const plate=batch(new T.CylinderGeometry(.4,.5,1,8))
 const spike=batch(new T.ConeGeometry(.5,1,7))
 const rock=batch(new T.DodecahedronGeometry(.53))
 const glow=batch(new T.OctahedronGeometry(.55),true)
 const band=batch(new T.BoxGeometry(),true)
 const start=new T.Vector3(),tip=new T.Vector3(),aim=new T.Vector3(),up=new T.Vector3(0,1,0)
 const sockets=[new T.Vector3(),new T.Vector3(),new T.Vector3()]
 function station(s:number,aspect:number,scale:number,frustum:number,head:number){
  const depth=2.43
  base.position.set(s*(aspect-.152*scale),head,0).multiplyScalar(frustum*depth)
  base.position.z=-depth
  base.scale.setScalar(.153*scale*depth*frustum)
  base.rotation.set(0,s*.39,0)
  base.updateMatrix()
  base.matrixWorld.multiplyMatrices(camera.matrixWorld,base.matrix)
 }
 function guard(s:number,clock:number,draw:number){
  // Layered lamellar skirt, greaves, helmet ridge and two trailing ribbons.
  for(const a of sides){
   block(ink,a*.16,.24,0,.21,.51,.23,-a*.18)
   plate(brass,a*.18,.19,0,.242,.08,.245)
   rock(gold,a*.31,1,0,.36,.25,.42,a*.3)
   rock(roof,a*.32,.96,0,.37,.24,.44,a*.3)
  }
  plate(roof,0,.58,0,.78,.48,.63)
  plate(gold,0,.46,0,.757,.04,.63)
  plate(ink,0,.91,0,.64,.52,.52)
  for(let i=0;i<4;i++)plate(i===0?gold:jade,0,.71+i*.081,0,.66-.014*i,.035,.56)
  rock(ink,0,1.29,0,.5,.49,.48)
  plate(brass,0,1.39,0,.68,.081,.64)
  spike(roof,0,1.51,0,.65,.28,.62)
  spike(gold,0,1.67,0,.14,.28,.14)
  for(const a of sides)spike(jade,.04*a,1.57,.21,.13,.66,.14,.16*a,1.93+Math.sin(clock*4+s)*.14)
  block(brass,s*.27,.93,.21,.26,.84,.29,-s*.23)
  for(let i=0;i<3;i++)spike(bone,s*(.29+.075*i),1.42+i*.06,.2,.083,.45,.08,-s*.21)
  // The bow is canted outwards to keep the draw readable in silhouette.
  block(roof,-s*.32,1,-.29,.19,.2,.69,0,0,s*.24)
  block(ink,s*.12,1,-.2+.28*draw,.25,.25,.55,0,0,-s*.49)
  for(const a of sides){
   block(gold,-s*.48,1+a*.26,-.65,.063,.62,.08,s*.26,a*.42)
   spike(brass,-s*.48,1+a*.61,-.46,.082,.33,.099,s*.23+(a<0?Math.PI:0),a*.5)
   band(0xffe8ab,-s*.48,1+a*.36,-.29+.14*draw,.014,.79,.012,s*.17,-a*(.23+draw*.54))
  }
  sockets[s<0?0:1].set(-s*.48,1,-.69).applyMatrix4(base.matrixWorld)
 }
 function tower(clock:number,level:number,kind:Tower){
  const dye=enamel[kind]
  block(dye.stone,0,.56,0,.76,1.13,.76)
  for(let i=0;i<5;i++)block(i===4?gold:brass,0,i*.24+.07,0,.84,.055,.84)
  if(kind!=='arrow'){
   for(const a of sides){
    block(brass,a*.31,.55,.41,.063,.91,.038)
    block(gold,a*.31,.55,.442,.018,.91,.038)
   }
   block(dye.tile,0,.53,.432,.42,.42,.065,Math.PI/4)
   glow(dye.core,0,.53,.466,.28,.42,.12)
   glow(dye.edge,0,.53,.53,.12,.27,.08)
  }
  for(const a of sides)for(const b of sides){
   plate(brass,a*.42,1.49,b*.42,.096,1.16,.096)
   spike(gold,a*.57,2.01,b*.57,.11,.45,.11,-a*.6,b*.4)
  }
  for(let i=0;i<=level;i++){
   const r=1.68-.22*i
   plate(gold,0,1.95+i*.23,0,r,.06,r)
   spike(dye.tile,0,2.19+i*.23,0,r,.48,r)
   if(kind!=='arrow')for(const s of sides){
    const x=s*r*.401,y=2+i*.23
    block(brass,x,y,0,r*.33,.089,.18,s*.44)
    spike(dye.tile,x*1.17,y+.129,0,.18,.37,.15,-s*.48)
    glow(dye.edge,x,y-.1,0,.069,.177,.069)
   }
  }
  const y=2.28+level*.23
  spike(gold,0,y+.18,0,.21,.47,.21)
  glow(dye.core,0,1.49,0,.45,.73,.45,0,0,clock)
  glow(dye.edge,0,1.49,.14,.28,.51,.28,0,0,clock)
  if(kind==='ice'){
   // Branching, split ice fingers around a suspended icicle.
   for(let i=-2;i<=2;i++){
    const h=1.21-.28*Math.abs(i),a=-i*.26
    glow(dye.core,i*.215,y+.23+.15*h,.07,.24,h,.24,a)
    glow(dye.edge,i*.215-.027,y+.265+.15*h,.139,.103,h*.86,.11,a)
   }
  }else if(kind==='flame'){
   // A gilded flame bowl between two curled tips.
   plate(brass,0,y+.09,0,.84,.23,.84,Math.PI)
   plate(gold,0,y+.22,0,.89,.045,.89)
   for(let i=-2;i<=2;i++){
    const sway=Math.sin(clock*4.1+i*3)
    const h=.88+.16*sway-.174*Math.abs(i)
    glow(dye.core,i*.14,y+.18+.36*h,0,.32,h,.3,i*.22+.1*sway)
    glow(dye.edge,i*.12,y+.19+.19*h,.15,.17,h*.44,.13,i*.17)
   }
  }else if(kind==='thunder'){
   // Forked lightning collectors and the levitating storm seed.
   for(const a of sides){
    block(brass,a*.34,y+.16,0,.119,.63,.14,-a*1.02)
    spike(gold,a*.52,y+.49,0,.155,.6,.14,a*.45)
    glow(dye.edge,a*.41,y+.72,0,.07,.21,.09,a*.71)
    band(dye.core,a*.238,y+.58+.026*Math.sin(clock*7),0,.31,.045,.046,a*.29)
   }
   glow(dye.core,0,y+.56,0,.46,.59,.43,.24,0,clock)
   glow(dye.edge,0,y+.56,.14,.25,.37,.24,-.27)
  }
  sockets[2].set(0,kind==='arrow'?1.49:y+.55,0).applyMatrix4(base.matrixWorld)
 }
 // Local +Y points along the real projectile path. Use the existing bright
 // batches for the taper, forks and crystals, even on the mobile render path.
 function trail(kind:Tower,u:number,low:boolean){
  const {core,edge}=enamel[kind]
  const count=low?5:8
  if(kind==='thunder'){
   let x=0
   for(let i=0;i<count;i++){
    const to=Math.sin(i*4.12+u*7.47)*.19,dx=to-x
    const length=Math.sqrt(.19+dx*dx)
    const a=Math.atan2(dx,.43)
    band(core,.5*(to+x),-.43*(i+.5),0,.092,length,.092,a)
    band(edge,.5*(to+x),-.43*(i+.5),.045,.046,length,.052,a)
    if(i===2||i===4)glow(core,to*1.8,-.43*i-.49,.097,.059,.94,.061,to*3.6)
    x=to
   }
  }else if(kind==='flame'){
   glow(core,0,0,0,.55,.81,.5)
   for(let i=0;i<count;i++){
    const r=.33*(1-i/count),a=i*1.37+u*8
    glow(i%3?core:edge,r*Math.cos(a),-.34*i,r*Math.sin(a),r,1.19,r,.23*Math.sin(a))
   }
  }else if(kind==='ice'){
   for(let i=0;i<count;i++){
    const x=.2*Math.cos(i*2.4),z=.2*Math.sin(i*2.4)
    glow(i%2?edge:core,x,-.34*i,z,.14,1.36-.09*i,.13,x*.85)
   }
  }
 }
 function burst(g:Game,low:boolean){
  const impact=g.command.towerImpact,kind=g.command.towerType
  if(!impact||kind==='arrow')return
  const {x,y,z,age}=impact
  const u=Math.min(1,age/.85)
  const out=1-u,reach=1-out*out*out
  const power=Math.min(1,u*9+.17)*out
  const {core,edge}=enamel[kind]
  const count=low?7:13
  base.position.set(x,y,z)
  base.scale.setScalar(1)
  base.quaternion.copy(camera.quaternion)
  base.updateMatrixWorld()
  for(let j=0;j<count;j++){
   const a=tau*j/count
   const c=Math.cos(a),s=Math.sin(a)
   const len=.8+.39*Math.cos(11*a)
   if(kind==='flame'){
    const r=reach*len*3.73
    const h=power*1.92*len
    glow(j%3?core:edge,c*r,h*(.7+u)+s*r*.49,s*r*.7,power*.83,h*2,power*.7,-c*.41)
   }else if(kind==='ice'){
    const r=reach*2.12
    const h=power*2.79*len
    glow(j%2?core:edge,c*r,h*.5+s*.38,s*r,power*.55,h,power*.54,-c*.42,s*.46)
   }else{
    const radius=reach*3.4*len
    const angle=a-Math.PI/2
    band(core,c*radius*.64,s*radius*.64,.34,.158*power,radius*.62,.112*power,angle)
    band(edge,c*radius,s*radius,.38,.131*power,radius*.5,.112*power,angle+.75)
   }
  }
 }
 function ward(charge:number,clock:number){
  const c=charge?0x64ffeb:0x528284
  for(let j=0;j<16;j++){
   const a=tau*j/16+clock*.22
   band(c,.81*Math.cos(a),.81*Math.sin(a)+.69,.52,.318,.018,.026,a+Math.PI/2)
   if(j%2===0){
    glow(c,.94*Math.cos(a),.94*Math.sin(a)+.69,.52,.15,.26,.1,a+Math.PI/2)
    band(0xffd06d,.69*Math.cos(a),.69*Math.sin(a)+.69,.52,.19,.035,.03,a+Math.PI/2)
   }
  }
 }
 function raider(g:Game,reduced:boolean){
  const t=g.breach.target
  if(!t)return
  const side=t.side||1,phase=t.age/t.duration
  const swing=t.frozen||reduced?0:Math.sin(t.age*6)
  const core=t.frozen?0x62eaff:0xff4817
  base.position.set(t.x,t.y,t.z)
  base.scale.setScalar(t.radius)
  if(t.kind==='ram')base.rotation.set(0,Math.atan2(-t.x,-t.z),0)
  else base.lookAt(camera.position)
  base.updateMatrixWorld()
  if(t.kind==='ram'){
   // Bronze ram suspended from twin chains, dragon horns and iron tyres.
   block(0x542839,0,-.05,-1.69,1.35,1.15,4.3)
   for(const a of sides){
    block(ink,a*.86,-1.74,-1.12,.4,.36,4.6)
    block(brass,a*.86,-1.69,-1.12,.44,.08,4.64)
    block(gold,a*.55,.88,-.02,1.49,.047,2.7,-a*.5)
    block(armour,a*1.02,.04,-.61,.26,2.73,.25)
    for(let i=0;i<4;i++)rock(i%2?brass:gold,a*.73,.67+i*.19,-.21,.146,.26,.128)
    rock(coal,a*1.1,-1.22,-.48,.5,1.24,1.24)
    for(let j=0;j<4;j++)block(gold,a*1.11,-1.11,-.02,.06,.55,.06,j*.79)
    plate(brass,a*1.1,-1.22,-.36,1.1,.66,1.1,Math.PI/2)
    plate(brass,a*1.1,-1.22,-2.43,1.1,.66,1.1,Math.PI/2)
    block(brass,a*1.03,.19,-2.45,.24,2.68,.24)
    block(armour,a*1.02,-.26,-1.5,.16,.15,2.9)
    for(let j=0;j<4;j++)spike(bone,a*1.04,.88,-2.46+j*.77,.18,.62,.16,-a*.45)
    spike(bone,a*.8,.27,.55,.39,1.11,.4,-a*.55,.91)
    block(red,a*.54,.76,-.03,1.47,.21,2.5,-a*.5)
   }
   plate(brass,0,0,.31,1.85,.41,1.85,0,Math.PI/2)
  }else if(t.kind==='claw'){
   // A giant plated forearm extending from the attacking flank.
   const angle=t.side?-side*Math.PI/2:0
   for(let i=0;i<6;i++){
    const x=t.side*i*1.21,y=t.side?.34*i:i*1.21
    const z=-.64-i*.52
    rock(i%2?coal:armour,x,y,z,2.86,2.75,2.46,angle)
    plate(i%2?brass:red,x,y,z,3.07,.23,2.64,angle)
    plate(gold,x,y+.11,z,3.12,.051,2.72,angle)
    spike(bone,x,y+.88,z,1.04,1.92,.8,-side*.62)
    if(i>0)glow(core,x,y+.62,z+1.27,.18,.7,.18,angle)
   }
   for(let j=-2;j<=2;j++){
    const a=angle+Math.PI+j*.53
    const x=-Math.sin(a),y=Math.cos(a)
    const curl=phase*.8+swing*.06
    rock(armour,x*1.44,y*1.44,.5,.84,1.67,1,a)
    plate(brass,x*1.91,y*1.91,.73,.76,.36,.88,a)
    spike(bone,x*(2.33-.26*curl),y*(2.33-.26*curl),1.34,.69,1.89,.73,a,.56+curl)
   }
  }else{
   rock(coal,0,-.44,-.57,1.73,2.01,1.39)
   rock(armour,0,.54,-.14,1.47,1.27,1.14)
   for(const a of sides){
    spike(bone,a*.61,1.15,0,.4,1.35,.42,-a*.6)
    rock(armour,a*.33,.84,.29,.7,.46,.58,a*.33)
    glow(core,a*.37,.76,.61,.42,.12,.12,a*.33)
    spike(bone,a*.62,.47,.49,.15,.42,.23,Math.PI+a*.21)
    for(let k=0;k<3;k++){
     const y=.26-k*.57+a*swing*.23
     rock(armour,a*.96,y,-.32,.9,.51,.7,-a*.39)
     rock(red,a*1.35,y-.1,.04,.43,.56,.56)
     plate(brass,a*1.34,y-.24,.08,.48,.12,.58,a*.34)
     spike(bone,a*1.28,y-.52,.23,.26,.94,.28,Math.PI-a*.32,.22)
    }
   }
   if(t.kind==='climber'){
    for(const a of sides)block(coal,a*.92,-3.72,-1.19,.12,8.66,.12)
    for(let j=0;j<10;j++)block(brass,0,-.25-j*.85,-1.19,2.12,.105,.115)
   }else{
    for(const a of sides)spike(armour,a*.62,-1.29,-.6,.55,1.76,.6,Math.PI+a*.24)
   }
  }
  // The same central crystal is aimable before, during and after a freeze.
  rock(brass,0,0,.51,1.32,1.47,.78)
  rock(coal,0,0,.64,1.21,1.33,.75)
  glow(core,0,0,.96,.88,1.13,.52,0,0,phase*2.4)
  glow(0xffefa4,0,0,1.19,.39,.64,.28)
  for(let i=0;i<12;i++){
   const a=i*tau/12
   band(i/12<t.hp/t.maxHp?(t.frozen?0x67eaff:0xffc565):0x4e2732,
    .66*Math.cos(a),.66*Math.sin(a),1.03,.274,.044,.028,a+Math.PI/2)
  }
 }
 return {
  update(g:Game,clear:boolean,reduced:boolean,low=false){
   root.visible=!clear&&g.unified&&(g.state==='combat'||g.state==='paused')
   field.update(g,root.visible,reduced,low)
   if(!root.visible)return
   for(const m of meshes)m.count=0
   const frustum=Math.tan(camera.fov*Math.PI/360),aspect=camera.aspect
   const scale=Math.min(1,aspect*.76,.82/Math.max(.1,frustum))
   const stage=fortressStage(g.hp,g.maxHp)
   const clock=reduced?0:g.run.seconds
   const d=g.garrison
   for(const s of sides){
    const broken=stage>=(s>0?2:3)
    const head=-.154+T.MathUtils.clamp(-camera.rotation.x*.085,-.045,.058)+(broken?-.118:.067)*scale
    station(s,aspect,scale,frustum,head)
    let draw=1
    for(const v of d.volleys)if(!v.tower&&v.side===s&&!reduced)draw=v.age/flightTime
    if(s>0&&d.tower){
     tower(clock,d.tower,g.command.towerType)
     sockets[1].copy(sockets[2])
    }else guard(s,clock,draw)
    if(d.ward)ward(d.shield,clock)
   }
   for(const v of d.volleys){
    const u=v.age/flightTime
    start.copy(sockets[v.tower?2:v.side<0?0:1])
    tip.set(v.x,v.y,v.z)
    base.position.lerpVectors(start,tip,u)
    base.scale.setScalar(1)
    base.quaternion.setFromUnitVectors(up,aim.subVectors(tip,start).normalize())
    base.updateMatrixWorld()
    const w=v.tower?.085:.043
    if(v.tower&&!reduced)trail(g.command.towerType,u,low)
    glow(v.tower?enamel[g.command.towerType].core:0x48ffd5,0,-.51,0,w,1.57,w)
    band(0xfffed2,0,-.19,0,w*.56,.79,w*.56)
   }
   if(!reduced)burst(g,low)
   raider(g,reduced)
   for(const m of meshes){
    m.visible=m.count>0
    if(m.visible)m.instanceMatrix.needsUpdate=m.instanceColor!.needsUpdate=true
   }
  },
  dispose(){
   field.dispose()
   root.removeFromParent()
   for(const m of meshes){m.geometry.dispose();m.dispose()}
   mat.dispose();lit.dispose()
  }
 }
}
