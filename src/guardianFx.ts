import * as T from 'three'
import type {Game} from './game'
import {guardianBattle,type GuardianPost} from './guardianBattle'
import {windup,interval,type SummonId} from './command'
import {guardianKit,dragon,tiger,phoenix,turtle,immortal} from './guardianModels'

const actors={dragon,tiger,phoenix,turtle,immortal}
const light={dragon:0x4affda,tiger:0xffbc55,phoenix:0xff9733,turtle:0x55caff,immortal:0x87ffff}
const sockets:Record<SummonId,[number,number,number]>={
 dragon:[2.5,.27,.15],tiger:[2.26,-.43,.41],phoenix:[1.96,.78,.12],
 turtle:[2.48,.06,.21],immortal:[1.4,.763,.24]
}
const tau=Math.PI*2,smooth=T.MathUtils.smoothstep
const {sin,cos}=Math

const height={dragon:.296,tiger:.169,phoenix:.22,turtle:.035,immortal:.203}
const yaw={dragon:-.59,tiger:-.36,phoenix:-.92,turtle:-.39,immortal:.42}

export function guardianFx(scene:T.Scene,camera:T.PerspectiveCamera,post?:GuardianPost){
 const group=new T.Group(),rig=new T.Object3D()
 group.name='Celestial guardian'
 group.visible=false
 scene.add(group)
 const k=guardianKit(group),source=new T.Vector3()
 const battle=guardianBattle(scene,camera,post)
 return {
  update(g:Game,clear:boolean,reduced:boolean,low:boolean){
   const s=g.command.active
   group.visible=!!s&&g.unified&&!clear&&(g.state==='combat'||g.state==='paused')
   if(!group.visible||!s){battle.clear();return}
   k.begin()
   const id=s.id,t=reduced?.11:s.age,energy=light[id]
   const release=reduced?0:1-smooth(s.pulse,.075,.53)
   const entry=reduced?1:smooth(t,0,.43)*smooth(s.duration-t,0,.48)
   // Gather at the actual mouth, paw or hand. Hold the compressed glow for
   // the last 70 ms before the simulation issues an instantaneous strike.
   const left=windup+s.strikes*interval-s.age
   const charge=reduced?0:1-smooth(left,.07,.43)
   const leap=id==='tiger'
   const push=Math.max(release,reduced?0:1-smooth(left,0,.16))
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
   actors[id](k,t,release,low)
   const p=sockets[id]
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
   source.fromArray(p).applyMatrix4(k.space)
   k.end()
   battle.update(s,source,entry,release,reduced,low)
  },
  dispose(){battle.dispose();group.removeFromParent();k.dispose()}
 }
}
