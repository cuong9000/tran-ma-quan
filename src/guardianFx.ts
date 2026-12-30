import * as T from 'three'
import type {Game} from './game'
import {guardianBattle,type GuardianPost} from './guardianBattle'
import type {SummonId} from './command'
import {empowered} from './guardianCombat'
import {guardianStations} from './guardianFormation'
import {guardianKit,dragon,tiger,phoenix,turtle,immortal} from './guardianModels'
import {foreClaw,fangs} from './guardianTiger'
import {stance,survivalArt} from './guardianArts'

const actors={dragon,tiger,phoenix,turtle,immortal}
const light={dragon:0x4affda,tiger:0xffbc55,phoenix:0xff9733,turtle:0x55caff,immortal:0x87ffff}
const sockets:Record<SummonId,[number,number,number]>={
 dragon:[2.5,.22,.14],tiger:[...foreClaw],phoenix:[1.96,.78,.12],
 turtle:[2.34,1.17,0],immortal:[1.352,.845,-.22]
}
const smooth=T.MathUtils.smoothstep
const {sin,cos}=Math

const height={dragon:.296,tiger:.169,phoenix:.22,turtle:.035,immortal:.203}
const yaw={dragon:-.59,tiger:-.36,phoenix:-.92,turtle:-.39,immortal:.42}

// Paired wisps underneath the paws distinguish a summoned ally from the
// ground troops. Local coordinates keep them attached through a parry.
function footing(k:ReturnType<typeof guardianKit>,tiger:boolean,t:number,weight:number,low:boolean){
 if(weight<.01)return
 const n=low?16:32,h=tiger?-1.21:-1.4
 const hue=tiger?0xff9e2f:0x349fff,radius=tiger?1.07:1.73
 for(let i=0;i<n;i++){
  const a=i*2*Math.PI/n,b=(i+1)*2*Math.PI/n
  const x=2.17*cos(a),z=radius*sin(a),u=2.17*cos(b),v=radius*sin(b)
  const w=.5+.5*sin(3*a+t*1.7),rise=.085*cos(4*a-t)
  k.ribbon(hue,x,h,z,u,h,v,.21,.21,weight*(.32+.44*w))
  k.ribbon(hue,x,h,z,u,h,v,.43,.43,weight*.25,cos(a),0,sin(a))
  if(i%(n/8)===0){
   k.flare(tiger?0xffedaf:0xc4ffff,x,h,z,u,h,v,.037*weight)
  }else if(!low){
   k.ribbon(hue,x*1.08,h-.15+rise,z*1.08,u*1.08,h-.15+.085*cos(4*b-t),v*1.08,
    .031,.026,weight*w)
  }
 }
}

export function guardianFx(scene:T.Scene,camera:T.PerspectiveCamera,post?:GuardianPost){
 const group=new T.Group(),rig=new T.Object3D()
 group.name='Celestial guardian'
 group.visible=false
 scene.add(group)
 const battle=guardianBattle(scene,camera,post)
 const k=guardianKit(group,post),source=new T.Vector3()
 const goal=new T.Vector3(),anchor=new T.Vector3(),socket=new T.Vector3(),flight=new T.Vector3()
 const rotation=new T.Euler(),landing=new T.Quaternion()
 const marker=new T.Vector3(),center=new T.Vector3(),bolt=new T.Vector3()
 return {
  transform:k.space,marker,
  update(g:Game,clear:boolean,reduced:boolean,low:boolean){
   const exit=g.command.departure
   const since=exit?g.run.seconds-exit.at:Infinity
   const s=g.command.active??(!reduced&&since<.86?exit?.ally:undefined)
   const fallen=exit?.reason==='fallen',out=exit?smooth(since,0,.86):0
   group.visible=!!s&&g.unified&&!clear&&(g.state==='combat'||g.state==='paused')
   if(!group.visible||!s){battle.clear();k.clearArt();return}
   const id=s.id,t=reduced?.11:s.age+(exit?since:0),energy=light[id]
   const hitAgo=t-s.hurtAt
   const flash=reduced?0:1-smooth(hitAgo,.025,.26)
   const skill=empowered(s),artTime=skill&&!exit&&!reduced?t-s.skillAt:-1
   const art=stance(id,artTime),burst=artTime<0?0:1-smooth(artTime,.21,1.27)
   const release=reduced||exit?0:1-smooth(s.pulse,.075,.53)
   const entry=reduced?1:smooth(t,0,.43)*(1-smooth(out,.34,1))
   // Gather at the actual mouth, paw or hand. Hold the compressed glow for
   // the last 70 ms before the simulation issues an instantaneous strike.
   const left=s.nextStrike-s.age
   const charge=reduced||!s.aim?0:1-smooth(left,.07,.43)
   const leap=id==='tiger'
   const recovery=leap&&skill ? .36 : .66
   const hit=s.pulse<recovery&&s.strikes>0
   const move=(s.strikes+(hit?0:1))%3
   const bite=leap&&move===0&&!reduced&&(hit||s.aim!==undefined)
   const jaw=bite?(hit?1-smooth(s.pulse,.085,recovery):1-smooth(left,.035,.36)):0
   const push=Math.max(release,charge*(1-smooth(left,0,.26)))
   // The summoning flare settles into a low steady glow. Wind-up opens the
   // armour before the reaching limb moves; flash and close on actual hits.
   const arrival=entry*(1-smooth(t,.32,.86))
   const awaken=reduced?.34:.16+.84*Math.max(arrival,charge,release,burst,skill?.67:0)
   k.begin(awaken*(s.hp<s.maxHp*.5&&!skill?.75:1),energy,art,jaw)
   k.wound(s.hp<s.maxHp*.5?.86:0,flash*(skill ? .39 : .78))
   const lunge=push*(leap?.124:.048)-.024*charge
   // Orient both right-hand guardians into the field by turning the rig,
   // not by inverting an instanced mesh (which reverses face culling).
   const side=id==='phoenix'||id==='immortal'?1:-1
   const depth=8.4+lunge*9+1.42*(1-entry)
   const half=depth*Math.tan(camera.fov*Math.PI/360)
   const scale=half*Math.min(low?.153:.181,camera.aspect*.121)*(.14+.86*entry)
   const hover=reduced?0:.026*sin(t*2.12)
   const x=side*(.568-lunge)
   const y=height[id]*(low?.62:1)+hover-.08*(1-entry)+(leap?.113*charge-.054*release:-.036*push)
   rig.position.set(x*half*camera.aspect,y*half,-depth)
   const angle=yaw[id]+.23*push
   rig.rotation.set(.104,side===1?Math.PI-angle:angle,.034*(reduced?0:sin(t*2))-.183*push,'YXZ')
   rig.scale.setScalar(scale)
   rig.updateMatrix()
   k.space.multiplyMatrices(camera.matrixWorld,rig.matrix)
   // Fly down from the wall to the same world position used by the AI.
   // Movement during an attack is a short excursion from that position.
   const arrive=reduced?1:smooth(t,.08,.68)
   const station=guardianStations[g.campaign][id]
   const baseScale=T.MathUtils.clamp(-s.position.z*(low?.055:.066)*station.scale,.65,2.21)
   k.space.decompose(rig.position,rig.quaternion,rig.scale)
   anchor.copy(s.position)
   if(!reduced){
    anchor.y+=hover*6+(id==='phoenix'||id==='dragon'?.5*sin(t*2.31):0)
    if(id==='phoenix')anchor.y+=art*(3.3*smooth(artTime,.17,.8)-1.6)
    if(id==='immortal')anchor.y+=art*1.58
    if(id==='turtle')anchor.y-=art*.34
    if(!exit)anchor.y+=sin(Math.PI*arrive)*2.9
    if(flash&&s.source){
     // Recoil away from the actual attacker, even when the camera turns.
     flight.subVectors(s.position,s.source).normalize()
     flight.y*=.36
     anchor.addScaledVector(flight,flash*.63)
    }
    anchor.y+=out*(fallen?-1.51:5.48)
   }
   rig.position.lerp(anchor,arrive)
   rig.scale.lerp(flight.setScalar(baseScale*entry),arrive)
   const bank=reduced?0:id==='phoenix'?.21*cos(t*1.36):id==='dragon'?.14*sin(t*1.36):
    id==='immortal'?.34*(1-smooth(t-s.blinkAt,0,.5)):0
   landing.setFromEuler(rotation.set(.05+bank,side===1?Math.PI-.39:.39,
    flash*.163+(fallen?-.77:.51)*out-.063*push,'YXZ'))
   rig.quaternion.slerp(landing,arrive)
   k.space.compose(rig.position,rig.quaternion,rig.scale)
   const p=bite?fangs:sockets[id]
   // Leave the rampart on the actual wind-up. The foot follows an arc
   // ending at the world-space impact, even if the view turns mid-pounce.
   const target=hit?s:s.aim
   let support=entry
   if(!reduced&&target&&!exit){
    const u=hit?1-smooth(s.pulse,.08,recovery):1-smooth(left,0,skill&&leap?.34:.47)
    if(leap)support*=1-smooth(u,.01,.24)
    goal.set(target.x,target.y,target.z)
    const distance=goal.distanceTo(camera.position)
    if(distance>1&&u>0){
     const forward=leap?u:u*(id==='turtle'?.18-.11*art:id==='phoenix'?.69-.44*art:.59)
     k.space.decompose(rig.position,rig.quaternion,rig.scale)
     const size=T.MathUtils.clamp(distance*(low?.044:.052),.56,2.32)*station.scale
     const heading=Math.atan2(s.position.z-goal.z,goal.x-s.position.x)
     const angle=leap?heading:side===1?Math.PI-.33:.33
     const roll=leap?(bite?-.11:move===2?-.47:-.32):id==='phoenix'?-.36:-.15
     landing.setFromEuler(rotation.set(leap&&move===2?.48:.03,angle,roll,'YXZ'))
     rig.quaternion.slerp(landing,forward)
     rig.scale.lerp(flight.setScalar(size),forward)
     anchor.copy(goal)
     if(leap){
      socket.fromArray(p).multiplyScalar(size).applyQuaternion(landing)
      anchor.sub(socket)
     }else{
      anchor.x+=side*size*(id==='turtle'?3.1:4.2)
      anchor.y+=size*(id==='turtle'?1:id==='dragon'?3.8:3)
      anchor.z+=size*1.8
     }
     rig.position.lerp(anchor,forward)
     const arc=Math.sin(Math.PI*u)*size
     rig.position.y+=arc*(leap?(bite?.57:move===2?1.07:1.82):id==='phoenix'?1.26:.48)
     if(leap&&move===2)rig.position.x+=arc*.91
     if(!leap){
      // Keep the casting hand and head inside the side lanes, below the
      // wave ticker even if the marked target is flying or off screen.
      flight.copy(rig.position).applyMatrix4(camera.matrixWorldInverse)
      const h=Math.max(1,-flight.z)*Math.tan(camera.fov*Math.PI/360)
      // Ease into the casting pose. At the end of recovery the actor must
      // meet its own patrol point, including on the lower land cameras.
      const pose=smooth(u,0,.46)
      flight.y=T.MathUtils.lerp(flight.y,T.MathUtils.clamp(flight.y,.015*h,(low?.177:.303)*h),pose)
      flight.x=T.MathUtils.lerp(flight.x,side*T.MathUtils.clamp(side*flight.x,.365*h*camera.aspect,.636*h*camera.aspect),pose)
      rig.position.copy(flight).applyMatrix4(camera.matrixWorld)
     }
     k.space.compose(rig.position,rig.quaternion,rig.scale)
    }
   }
   actors[id](k,t,push,low)
   if(leap||id==='turtle')footing(k,leap,t,support,low)
   if(art>0)survivalArt(k,id,artTime,low)
   if(!reduced){
    for(let i=0;i<(low?7:16);i++){
     const f=i*2.4+t*.67,x=2.61*cos(f),z=1.49*sin(f)
     const u=(t*.69+i*.382)%1,y=2.83*u-1.43
     const w=(.036+.073*(1-entry))*sin(u*Math.PI)
     k.flare(i%3?energy:0xfff7cb,x,y,z,x-.138,y+.136,z,w)
    }
    const power=charge+release
    if(power>0)for(let i=0;i<(low?5:10);i++){
     const f=i*2.4+t*4.2,r=.89-.67*charge-.35*release
     const x=cos(f)*r,y=sin(f)*r
     k.flare(i%3?energy:0xfff7cb,p[0]+x*.16,p[1]+y*.16,p[2],
      p[0]+x,p[1]+y,p[2]+.08,.058*power)
    }
   }
   center.setFromMatrixPosition(k.space)
   marker.copy(center)
   marker.y+=k.space.getMaxScaleOnAxis()*(leap?1.66:2.18)
   marker.project(camera)
   source.fromArray(p).applyMatrix4(k.space)
   const size=Math.max(.5,k.space.getMaxScaleOnAxis())
   const placement=rig.matrix.copy(k.space)
   k.space.identity()
   if(!reduced){
    for(const enemy of s.threats){
     if(enemy.left>.44)continue
     const u=1-enemy.left/.44
     const color=enemy.kind==='boss'?0xff3558:enemy.kind==='melee'?0xffb64f:0xff5b44
     bolt.copy(enemy).lerp(center,u)
     const x=bolt.x,y=bolt.y,z=bolt.z
     bolt.copy(enemy).lerp(center,Math.max(0,u-.24))
     k.line(color,bolt.x,bolt.y,bolt.z,x,y,z,.063*size)
     k.flare(0xfff4bc,bolt.x,bolt.y,bolt.z,x,y,z,.124*size)
    }
    // Sparks scatter on impact. Defeat falls into embers, voluntary
    // withdrawal and expiry send streams upwards from the old patrol point.
    const lift=exit?out:Math.max(flash,burst)
    if(lift>0)for(let i=0;i<(low?13:30);i++){
     const a=i*2.4,r=(exit?out:1-lift)+.54+(i%7)*.095
     const x=center.x+cos(a)*r*size,z=center.z+sin(a)*r*size
     const y=center.y+size*(sin(i*7.2)+.91)+(exit?out*(fallen?1:3):0)
     k.flare(fallen||flash>burst?0xff6b26:i%3?energy:0xffffcf,
      x,y,z,x+.25*cos(a),y+(exit&&!fallen?.77:.27),z+.27*sin(a),.077*size*(exit?1-out:lift))
    }
   }
   k.space.copy(placement)
   k.end()
   if(exit)battle.clear()
   else battle.update(s,source,entry,release,reduced,low)
  },
  dispose(){battle.dispose();group.removeFromParent();k.dispose()}
 }
}
