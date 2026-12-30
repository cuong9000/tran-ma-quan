import * as T from 'three'
import type {Game} from './game'
import {flightTime} from './garrison'
import {fortressStage} from './fortressFx'
import {arrayFx,type DefencePost} from './arrayFx'
import {sentry} from './sentry'
import {compactPosts} from './compactPosts'
import {watchtower} from './watchtower'
import {towerSlot} from './spiritTower'
import {ramparts,sightWindow,rampartPosition,wingScale,wingTurn,padRise,buildingScale} from './rampart'
import {postFoundation} from './bastionPost'
import {towerProjectiles} from './towerProjectiles'
import {bastionPulse} from './bastionPulse'
import {aimHeight} from './campaigns'
import type {Formation,Tower} from './command'
import {wardSlot} from './spiritWard'

const gold=0xffbc54,brass=0x9d582c,ink=0x17233d
const bone=0xffd6a2,armour=0x4d304a,coal=0x21162a,red=0xa12b35
const tau=Math.PI*2
const sides=[-1,1]
const enamel={
 arrow:{core:0x32efa6,edge:0xcaffdf},
 thunder:{core:0xaf6bff,edge:0xe7ebff},
 ice:{core:0x4dcdff,edge:0xc0ffff},
 flame:{core:0xff5619,edge:0xffe166}
}

// The six shared impact/raider batches remain independent of the detailed
// projectile geometry and the short-lived casting effects.
export function defenceFx(scene:T.Scene,camera:T.PerspectiveCamera,post?:DefencePost,sight?:T.Vector3){
 const field=arrayFx(scene,post)
 const root=new T.Group()
 scene.add(root)
 const mat=new T.MeshStandardMaterial({roughness:.58,metalness:.39,flatShading:true})
 const lit=new T.MeshBasicMaterial({toneMapped:false})
 const meshes:T.InstancedMesh[]=[]
 const base=new T.Object3D(),part=new T.Object3D(),color=new T.Color()
 function batch(geo:T.BufferGeometry,bright=false,name=''){
  const mesh=new T.InstancedMesh(geo,bright?lit:mat,bright?512:128)
  mesh.name=name
  mesh.frustumCulled=false
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  meshes.push(mesh)
  root.add(mesh)
  return (c:number,x:number,y:number,z:number,w:number,h:number,d:number,rz=0,rx=0,ry=0)=>{
   if(mesh.count>=mesh.instanceMatrix.count)return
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
 const glow=batch(new T.OctahedronGeometry(.55),true,'garrison-bolts')
 const band=batch(new T.BoxGeometry(),true)
 const start=new T.Vector3(),tip=new T.Vector3(),aim=new T.Vector3(),up=new T.Vector3(0,1,0)
 const projectiles=towerProjectiles(scene,post),pulses=bastionPulse(scene,post)
 const socket=new T.Vector3(),source=new T.Vector3()
 const stations=new T.Group()
 stations.name='watchtowers'
 scene.add(stations)
 type Shot=Game['garrison']['volleys'][number]
 const origins=new WeakMap<Shot,T.Vector3>()
 const swordOrigins=new WeakMap<Target,T.Vector3>()
 type Target=Game['command']['swordTargets'][number]
 // All four sockets, including vacant ones, sit on the same paved deck.
 const plinth=postFoundation()
 const pads=new T.InstancedMesh(plinth.geometry,plinth.material,4)
 pads.name='fortification-bases'
 pads.visible=false
 scene.add(pads)
 sightWindow(pads,sight)
 let padZone:Game['campaign']|undefined
 function arrangePads(zone:Game['campaign']){
  if(zone===padZone)return
  padZone=zone
  const scale=wingScale(zone)
  for(let j=0;j<4;j++){
   const p=rampartPosition(zone,j)
   base.position.set(p.x,p.y-padRise*scale,p.z)
   base.rotation.set(0,(j<2?1:-1)*wingTurn,0)
   base.scale.setScalar(scale)
   base.updateMatrixWorld()
   pads.setMatrixAt(j,base.matrixWorld)
  }
  pads.instanceMatrix.needsUpdate=true
  pads.computeBoundingSphere()
 }
 function crew(s:number,index:number){
  const node=new T.Group(),guard=sentry(s)
  node.add(guard.root)
  return {s,index,node,guard,direction:new T.Vector3(),fired:-Infinity,active:false,pavilion:false}
 }
 function emplacement(s:number,index:number){
  const team=crew(s,index),tower=watchtower(s)
  team.node.name='defence-site-'+index
  team.node.add(tower.root)
  const fit=(root:T.Group)=>sightWindow(root,sight)
  return {...team,tower,mechanism:towerSlot(team.node,fit),shrine:wardSlot(team.node,fit)}
 }
 const wings=sides.map(s=>{
  const outer=emplacement(s,s<0?0:3),inner=emplacement(s,s<0?1:2),bow=crew(s,-1)
  bow.node.name='wall-sentry'
  const mount=new T.Group()
  mount.add(outer.node)
  stations.add(mount)
  // These can be detached when idle to keep the bounds of the flank tight.
  sightWindow(inner.node,sight)
  sightWindow(bow.node,sight)
  return {s,outer,inner,bow,mount}
 })
 type Post=ReturnType<typeof crew>|ReturnType<typeof emplacement>
 const posts=wings.flatMap<Post>(({outer,inner,bow})=>[outer,inner,bow])
 const compact=compactPosts(posts)
 stations.add(compact.mesh)
 sightWindow(stations,sight)
 const pivot=new T.Vector3()
 let previous:Game['garrison']|undefined,lastTime=0,health=0,hit=-Infinity
 function aimStation(station:Post,g:Game,level:number,kind:Tower,reduced:boolean,low:boolean,ease:number){
  const {s,index,node,guard,direction}=station
  const clock=g.run.seconds,d=g.garrison
  let shot:Shot|undefined
  for(const v of d.volleys){
   // Unindexed arrows from older captures are still anchored to the outer gun.
   const outer=s<0?0:3,pad=d.sites[outer]
   const from=v.site??(pad&&(!v.tower||pad.kind==='ward')?-1:outer)
   if(v.side===s&&from===index){shot=v;break}
  }
  node.getWorldPosition(pivot)
  const size=wingScale(g.campaign)*buildingScale
  pivot.y+=level?2.81*(1+.15*(level-1))*size:1.08
  if(shot){
   station.fired=clock-shot.age
   aim.set(shot.x,shot.y,shot.z)
  }else{
   const target=(level?d.target(g,true,false,index,true):undefined)??d.target(g,!!level)
   if(target)aim.set(target.x,target.y+('uid' in target?aimHeight(target):0),target.z)
   else aim.set(0,pivot.y-.88,pivot.z-21)
  }
  direction.lerp(aim.sub(pivot).normalize(),shot&&!origins.has(shot)?1:ease).normalize()
  if(level&&'mechanism' in station){
   const rig=station.mechanism.show(kind,level)
   rig.root.scale.setScalar(size)
   rig.root.rotation.y=-s*Math.PI/2
   const yaw=Math.atan2(direction.x,direction.z)-rig.root.rotation.y
   const age=clock-station.fired
   rig.update(clock,reduced,low,age,yaw)
   if(!reduced&&age<.73){
    rig.root.getWorldPosition(socket)
    rig.muzzle.getWorldPosition(source)
    pulses.emit(kind,socket,source,wingScale(g.campaign),age,low)
   }
   // Snapshot both rails on release. Subsequent tracking must never drag an
   // already airborne bolt, even if the first target dies before impact.
   for(const v of d.volleys){
    if(!v.tower||v.side!==s||(v.site??(s<0?0:3))!==index||origins.has(v))continue
    const point=rig.muzzle.localToWorld(new T.Vector3((v.rail??0)*.235,0,0))
    origins.set(v,point)
   }
   return
  }
  guard.update(level,kind,direction,clock-station.fired,clock-hit,clock,reduced,low)
  if(shot&&!origins.has(shot))origins.set(shot,guard.muzzle.getWorldPosition(new T.Vector3()))
 }
 function updatePosts(g:Game,reduced:boolean,low:boolean){
  const site=ramparts[g.campaign],d=g.garrison
  const stage=fortressStage(g.hp,g.maxHp)
  const clock=g.run.seconds
  const reset=previous!==d||lastTime>clock
  if(reset)hit=-Infinity
  else if(g.hp<health)hit=clock
  const ease=reset||reduced?1:1-Math.exp(-12*(clock-lastTime))
  previous=d;lastTime=clock;health=g.hp
  const size=wingScale(g.campaign)
  const built=d.sites.some(Boolean)
  pads.visible=built
  if(built)arrangePads(g.campaign)
  for(const {s,outer,inner,bow,mount} of wings){
   mount.position.set(s*site.x,site.y,site.z)
   const occupied=!!d.sites[outer.index]
   if(occupied){
    const p=rampartPosition(g.campaign,outer.index)
    outer.node.position.set(p.x,p.y,p.z).sub(mount.position)
   }else outer.node.position.set(0,0,0)
   if(d.sites[inner.index]){
    const p=rampartPosition(g.campaign,inner.index)
    inner.node.position.set(p.x,p.y,p.z).sub(mount.position)
    if(!inner.node.parent)mount.add(inner.node)
   }else inner.node.removeFromParent()
   // The sentry stays in the same recess even when a tower replaces its roof.
   bow.active=occupied
   if(occupied){
    if(!bow.node.parent)mount.add(bow.node)
   }else bow.node.removeFromParent()
  }
  for(const station of posts){
   const {index,s}=station
   if(reset)station.fired=-Infinity
   if(!('tower' in station)){
    if(station.active)aimStation(station,g,0,'arrow',reduced,low,ease)
    continue
   }
   const pad=d.sites[index],outer=index===0||index===3
   // Before the first build both sentries have their old lookout. After
   // that, bare stone and a guard clearly distinguish an empty flank.
   station.active=!pad&&outer
   station.pavilion=station.active&&!built
   if(pad?.kind!=='ward')station.shrine.clear()
   if(pad?.kind==='tower'){
    aimStation(station,g,pad.level,pad.art as Tower,reduced,low,ease)
    continue
   }
   station.mechanism.clear()
   if(pad?.kind==='ward'){
    const art=pad.art as Formation
    const ward=station.shrine.show(art,pad.level)
    ward.root.scale.setScalar(size*buildingScale)
    ward.root.rotation.y=-s*Math.PI/2
    const age=art==='ward'?d.shieldAge:art==='blades'&&!g.command.swordTargets.length?Infinity:g.command.fieldAge
    ward.update(clock,reduced,low,age)
    if(!reduced&&age<1.4){
     const tier=1+.15*(pad.level-1)
     const gem=art==='ward'?1.64:art==='lotus'?2.008:.53
     ward.root.getWorldPosition(socket)
     ward.root.localToWorld(source.set(0,(2+gem)*tier,art==='ward'?.32*tier:0))
     pulses.emit(art,socket,source,size,age,low)
    }
    if(art==='blades'&&age>.14&&age<.95){
     // Duplicate sites pool their damage. Split the six actual contacts
     // across them, without inventing extra strikes or chasing recycled foes.
     const pads=d.sites.filter(p=>p?.art==='blades')
     const n=pads.length
     for(let j=pads.indexOf(pad);j<g.command.swordTargets.length;j+=n){
      // Release the inner pair first, in step with the crown's wind-up.
      const rank=j<3?2-j:j-3
      const u=(age-.14-(reduced?0:rank*.048+(j>=3?.021:0)))/.365
      if(u<0)continue
      const p=g.command.swordTargets[j]
      let origin=swordOrigins.get(p)
      if(!origin){
       origin=ward.swords[j].localToWorld(new T.Vector3(0,1.609,0))
       swordOrigins.set(p,origin)
      }
      start.copy(origin)
      tip.set(p.x,p.y,p.z)
      projectiles.fire('blades',start,tip,u,low,reduced,j)
      if(!reduced&&u>=1&&u<1.9)swordHit(u,j)
     }
    }
   }else if(station.active){
    station.tower.root.rotation.y=-s*site.angle
    if(station.pavilion)station.tower.update(g.campaign,0,'arrow',stage,clock,reduced,low)
    aimStation(station,g,0,'arrow',reduced,low,ease)
   }
  }
 }
 type Impact=Game['command']['towerImpacts'][number]
 const branchA=new T.Vector3(),branchB=new T.Vector3()
 // Follow the actual contacts, so a miss never paints a chain through empty space.
 function connect(impact:Impact,kind:Tower,low:boolean){
  const {core,edge}=enamel[kind],width=.106*(1-impact.age/.58)
  if(width<=0)return
  const strike=kind==='thunder'&&impact.level===3
  const pts=impact.splashes
  const count=(pts?.length??0)+Number(strike)
  const steps=kind==='thunder'?(low?4:7):1
  for(let i=0;i<count;i++){
   const sky=strike&&i===count-1
   const a=!strike&&i>0?pts![i-1]:impact,b=sky?impact:pts![i]
   const high=sky?16:0
   branchA.set(a.x,a.y+high,a.z)
   for(let k=1;k<=steps;k++){
    const u=k/steps,off=k<steps?.37*Math.sin(43*i+5*k+impact.age*51):0
    branchB.set(a.x+(b.x-a.x)*u+off,a.y+(b.y-a.y)*u+high*(1-u)+off*.51,a.z+(b.z-a.z)*u-off*.82)
    const len=branchA.distanceTo(branchB)
    base.position.lerpVectors(branchA,branchB,.5)
    base.scale.setScalar(1)
    base.quaternion.setFromUnitVectors(up,aim.subVectors(branchB,branchA).normalize())
    base.updateMatrixWorld()
    band(k%2?core:edge,0,0,0,width*1.35,len+.033,width*1.35)
    branchA.copy(branchB)
   }
  }
 }
 function burst(impact:Impact,kind:Tower,low:boolean){
  if(impact.splashes||kind==='thunder'&&impact.level===3)connect(impact,kind,low)
  const {x,y,z,age}=impact
  const u=Math.min(1,age/.85)
  const out=1-u,reach=1-out*out*out
  const power=Math.min(1,u*9+.17)*out
  const {core,edge}=enamel[kind]
  const count=kind==='arrow'?(low?4:7):kind==='thunder'?(low?9:17):kind==='ice'?(low?8:15):low?7:13
  base.position.set(x,y,z)
  base.scale.setScalar(1)
  base.quaternion.copy(camera.quaternion)
  base.updateMatrixWorld()
  for(let j=0;j<count;j++){
   const a=tau*j/count
   const c=Math.cos(a),s=Math.sin(a)
   const len=.8+.39*Math.cos(11*a)
   if(kind==='arrow'){
    // Small jade splinters mark the leading edge of the bolt on impact.
    const r=len*reach*1.65
    glow(j%2?core:edge,r*c,r*s,.08,power*.104,power*.93,power*.104,a-Math.PI/2)
   }else if(kind==='flame'){
    const r=reach*len*3.73
    const h=power*1.92*len
    glow(j%3?core:edge,c*r,h*(.7+u)+s*r*.49,s*r*.7,power*.83,h*2,power*.7,-c*.41)
   }else if(kind==='ice'){
    const r=reach*(impact.radius??2.12)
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
 function statuses(g:Game,reduced:boolean,low:boolean){
  base.rotation.set(0,0,0)
  base.scale.setScalar(1)
  const t=reduced?0:g.run.seconds
  for(const f of g.garrison.fires){
   base.position.set(f.x,f.y-.52,f.z)
   base.updateMatrixWorld()
   const count=reduced?8:low?16:29
   const strength=Math.min(1,(f.duration-f.age)*3)
   for(let j=0;j<count;j++){
    const a=j*2.39996,r=f.radius*(j%2?.94:.36+.35*Math.sin(j*18.4))
    const h=(.78+.37*Math.sin(t*9+j*71))*strength
    glow(j%3?0xff5212:0xffc15d,Math.cos(a)*r,h*.52,Math.sin(a)*r,.61,h*2.05,.71,.23*Math.cos(a+t*2))
   }
  }
  function mark(e:{x:number,y:number,z:number,slowed?:number,towerBurn?:number},y:number){
   if(!e.slowed&&!e.towerBurn)return
   base.position.set(e.x,y,e.z)
   base.updateMatrixWorld()
   for(let j=0;j<4;j++){
    const a=t*1.46+j*Math.PI*.5,x=.81*Math.cos(a),z=.81*Math.sin(a)
    if(e.slowed)glow(0x60e4ff,x,-.36,z,.16,.84,.2,-.31*x)
    if(e.towerBurn)glow(j%2?0xff750d:0xffcd65,x,.21+.35*Math.sin(t*5+j),z,.29,1.24,.25,.15*x)
   }
  }
  for(const e of g.enemies)if((e.slowed||e.towerBurn)&&!e.hidden&&e.hp>0)mark(e,e.y+aimHeight(e))
  const tRaider=g.breach.target
  if(tRaider)mark(tRaider,tRaider.y)
 }
 function swordHit(t:number,index:number){
  base.scale.setScalar(1)
  base.position.copy(tip)
  base.quaternion.copy(camera.quaternion)
  base.updateMatrixWorld()
  const w=.18*(1-(t-1)/.9)
  for(let k=0;k<3;k++)glow(k?0x56ccff:0xf7faff,0,0,0,w,w*21,w,k*1.047+index)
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
   stations.visible=root.visible=!clear&&g.unified&&(g.state==='combat'||g.state==='paused')
   field.update(g,root.visible,reduced,low)
   projectiles.begin()
   pulses.begin()
   if(!root.visible){
    pads.visible=false;previous=undefined
    projectiles.end();pulses.end()
    return
   }
   for(const m of meshes)m.count=0
   updatePosts(g,reduced,low)
   compact.update(low)
   for(const v of g.garrison.volleys){
    const u=v.age/flightTime
    const origin=origins.get(v)
    if(!origin)continue
    start.copy(origin)
    tip.set(v.x,v.y,v.z)
    base.position.lerpVectors(start,tip,u)
    const travel=start.distanceTo(tip)*u
    base.scale.set(1,Math.min(1,travel/(v.tower?3.7:1.32)),1)
    base.quaternion.setFromUnitVectors(up,aim.subVectors(tip,start).normalize())
    base.updateMatrixWorld()
    const kind=v.art??g.command.towerType
    if(v.tower)projectiles.fire(kind,start,tip,u,low,reduced,v.site)
    const w=v.tower?.032:.043
    glow(v.tower?enamel[kind].core:0x48ffd5,0,-.51,0,w,1.57,w)
    band(0xfffed2,0,-.19,0,w*.56,.79,w*.56)
   }
   projectiles.end()
   pulses.end()
   if(!reduced)for(const impact of g.command.towerImpacts)burst(impact,impact.art??g.command.towerType,low)
   statuses(g,reduced,low)
   raider(g,reduced)
   for(const m of meshes){
    m.visible=m.count>0
    if(m.visible)m.instanceMatrix.needsUpdate=m.instanceColor!.needsUpdate=true
   }
  },
  dispose(){
   field.dispose()
   pulses.dispose()
   projectiles.dispose()
   stations.removeFromParent()
   pads.removeFromParent()
   pads.dispose();pads.geometry.dispose();pads.material.dispose()
   compact.dispose()
   for(const post of posts){
    post.guard.dispose()
    if('tower' in post){post.mechanism.clear();post.tower.dispose();post.shrine.clear()}
   }
   root.removeFromParent()
   for(const m of meshes){m.geometry.dispose();m.dispose()}
   mat.dispose();lit.dispose()
  }
 }
}
