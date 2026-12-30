import * as T from 'three'
import {carve} from './beastCarving'
import {attach} from './bossMount'
import {brass,cyan,gilt,gold,type Forge,type Point} from './meshForge'
import type {Enemy} from './game'
import {gathering,aftermath} from './bossMotion'

const jade=0x008c89,night=0x082944,foam=0x91fff2,pearl=0xfff8cb
const wine=0x73142d,ruby=0xea2811,flame=0xff9715
const sides=[-1,1]

// Keep the river pearl visible between the two rising rows of enamel scales.
// All measurements are relative to the skull, including the antler sockets.
function tideCrown(f:Forge){
  carve(f,[0,3,1.45],[0,5.3,1.24],[0,7.92,-.62],1.13,brass,gilt,.46,.24,10,8)
  carve(f,[0,3.26,1.91],[0,5.29,1.67],[0,7.59,-.16],.86,night,foam,.47,.21,10,8)
  carve(f,[0,3.58,2.1],[0,5.26,2.02],[0,7.06,.48],.42,jade,pearl,.51,.29,8)
  f.curve([[0,3.69,2.23],[0,4.66,2.1],[0,5.59,1.75],[0,6.79,.82]],.079,cyan,10)
  for(const s of sides){
    carve(f,[0,3.45,2.23],[s*1.55,5.42,2.34],[0,7.71,-.1],.172,brass,gilt,.87,.65,10)
    carve(f,[0,4.41,2.21],[s*.86,5.39,2.13],[0,6.63,1.03],.133,gold,pearl,.87,.45,8)
    // Outriggers extend the fork so the jade remains visible past the mane.
    carve(f,[s*7.06,4.76,-1.96],[s*8.28,4.78,-1.82],[s*9.64,5.97,-.89],.226,gold,gilt,.79,.84,8)
    carve(f,[s*8.13,5.02,-1.62],[s*8.27,5.71,-1.37],[s*8.06,6.31,-1.26],.193,gold,pearl,.81,.66)
    // The two side tines curve back in, leaving daylight under the points.
    carve(f,[s*.32,3.1,1.69],[s*2.96,4.59,1.41],[s*2.74,6.98,-.61],.62,brass,gilt,.44,.44,9)
    carve(f,[s*.41,3.17,1.92],[s*2.93,4.58,1.65],[s*2.75,6.58,.04],.44,night,foam,.41,.42,9)
    carve(f,[s*1.72,4.21,1.54],[s*2.12,5.74,1.18],[s*1.73,6.19,.73],.24,gold,pearl)
    for(let i=0;i<4;i++){
      const x=.74+i*.51,y=2.54+i*.38,z=2.32-i*.47
      carve(f,[s*x,y,z],[s*(x+.33),y+.93,z-.04],[s*(x+1.39),y+1.22,z-.84],.55,night,gold,.54,.29)
      carve(f,[s*x,y+.06,z+.07],[s*(x+.4),y+.78,z+.27],[s*(x+1.21),y+1.09,z-.47],.41,jade,foam,.36,.21)
      carve(f,[s*x,y,z+.11],[s*(x+.52),y+.51,z+.44],[s*(x+1.19),y+1.09,z-.41],.094,gold,gilt,.48,.12,5,4)
    }
    carve(f,[s*.33,2.49,2.8],[s*.75,3.31,2.68],[s*.09,4.14,2.02],.16,gold,pearl,.82)
  }
}

// Hinged under the outside fork of each antler, clear of the gills and jaw.
function jadePendant(f:Forge){
  f.add(new T.TorusGeometry(.37,.109,6,14).translate(0,-.22,.05),gold)
  f.rod([0,-.42,.05],[0,-1.03,.13],.073,gilt)
  f.oval([0,-1.44,.13],[.5,.68,.23],brass)
  f.oval([0,-1.4,.26],[.422,.565,.18],jade)
  f.oval([0,-1.43,.35],[.23,.43,.15],foam,1)
  f.oval([0,-2.07,.13],[.26,.19,.27],gold)
  for(let j=-1;j<=1;j++){
    const x=j*.24
    carve(f,[x*.38,-2.06,.13],[x,-3.29,.2],[x*3+.32,-4.72+.46*Math.abs(j),-.41],
      .28,night,j?jade:foam,.65,.42,7)
    carve(f,[x*.38,-2.14,.24],[x,-3.25,.41],[x*3+.32,-4.67+.46*Math.abs(j),-.29],
      .077,gilt,j?foam:pearl,.52,.43,5,4)
  }
}

function sunCrown(f:Forge){
  // Separate the flame fan from the flat solar ring with a dark garnet rim.
  for(const s of sides){
    for(let j=0;j<3;j++){
      const x=1.05+j*1.05,y=11.55-j*1.19
      const base:Point=[s*(.18+j*.15),6.93,2.77-j*.09]
      const bow:Point=[s*(.26+j*.39),y-1.34,2.39-j*.16]
      carve(f,base,bow,[s*x,y,-.21],.81,wine,gold,.49,.23,8)
      carve(f,[base[0],7,base[2]+.27],[bow[0],bow[1],bow[2]+.48],[s*x,y-.18,.16],.55,ruby,flame,.41,.27,8)
      carve(f,[base[0],7.06,base[2]+.42],[bow[0],bow[1],bow[2]+.76],[s*x,y-.21,.28],.102,gold,pearl,.48,.15,8,4)
    }
    // A gilded half-mask, swept around the eye instead of across the pupil.
    carve(f,[0,6.48,3.33],[s*.98,7.62,3.41],[s*2.69,7.57,2.12],.397,wine,gilt,.58,.31)
    carve(f,[0,6.44,3.37],[s*.98,7.47,3.65],[s*2.65,7.56,2.21],.167,gold,pearl,.58,.32)
    carve(f,[s*.69,5.97,3.04],[s*1.41,5.6,3.24],[s*2.32,6.4,2.04],.271,wine,flame,.48,.14)
    carve(f,[s*.71,5.99,3.12],[s*1.44,5.76,3.29],[s*2.34,6.4,2.12],.092,gold,gilt)
  }
  carve(f,[0,6.58,3.4],[0,8.61,3.87],[0,10.06,2.24],.638,gold,pearl,.47,.16,9)
  carve(f,[0,6.78,3.53],[0,8.6,4.18],[0,9.56,2.98],.43,wine,flame,.39,.19,8)
  f.oval([0,7.87,3.78],[.205,.47,.136],pearl,1)
}

// Both leading edges already use the same local axes (mirrored by wing-1).
function fireMantle(f:Forge){
  carve(f,[.19,.62,1.68],[3.31,4.79,1.89],[8.19,4.13,.63],.99,wine,gold,.51,.36,10)
  for(let i=0;i<5;i++){
    const x=.63+i*1.19,y=1.11+i*.86-i*i*.085,z=1.93-i*.13
    const end:Point=[x+2.21+i*.41,y+3.66-i*.32,z-1.73]
    carve(f,[x,y,z],[x+.45,y+2.32,z+.09],end,.78,wine,gilt,.43,.29,8)
    carve(f,[x,y,z+.11],[x+.55,y+2.07,z+.44],[end[0]-.16,end[1]-.14,end[2]+.16],.59,ruby,flame,.42,.26,8)
    carve(f,[x,y,z+.19],[x+.61,y+1.89,z+.74],[end[0]-.21,end[1]-.17,end[2]+.29],.12,gold,pearl,.62,.32,7,4)
    // Short, downward counter-feathers overlap the root of each blade.
    carve(f,[x-.06,y+.38,z+.3],[x+.58,y-.88,z+.73],[x+2.05,y-.34,z+.24],.53,brass,gilt,.43,.26,5)
    carve(f,[x,y+.32,z+.45],[x+.58,y-.68,z+.98],[x+1.8,y-.39,z+.43],.36,night,0x2977af,.47,.24,5)
    f.add(new T.SphereGeometry(1,6,3).scale(.217,.126,.085).translate(x+.61,y-.21,z+.86),pearl,1)
  }
}

type Pose=(e:Enemy,reduced:boolean,low:boolean)=>void
const rigs=new WeakMap<T.Group,Pose>()
export function beastCrown(root:T.Group,id:string):Pose|undefined{
  const sea=id==='hai_long_vuong'
  if(!sea&&id!=='sky_phoenix')return
  const existing=rigs.get(root)
  if(existing)return existing
  const head=sea?root.getObjectByName('skull'):root
  const left=sea?head:root.getObjectByName('wing-1')
  const right=sea?head:root.getObjectByName('wing1')
  if(!head||!left||!right)return
  attach(head,sea?'tideCrown':'sunCrown',sea?tideCrown:sunCrown)
  const pair=[left,right].map((socket,i)=>{
    const part=attach(socket,(sea?'jadePendant':'fireMantle')+i,sea?jadePendant:fireMantle)
    if(sea){
      part.scale.x=sides[i]
      part.position.set(sides[i]*8.83,5.32,-1.4)
    }
    return part
  })
  const pose:Pose=(e,reduced,low)=>{
    const still=reduced||low
    const swell=still?0:T.MathUtils.smoothstep(gathering(e),0,.84)
    const release=still?0:T.MathUtils.smoothstep(aftermath(e),0,1)
    for(let i=0;i<2;i++){
      const part=pair[i],side=sides[i]
      part.visible=!low
      const sway=still?0:Math.sin(e.age*3.4+side*.38)
      if(sea)part.rotation.set(.21*sway-.58*swell+.34*release,0,side*(.12*sway+.28*swell))
      else part.rotation.set(.036*sway+.12*swell,0,.025*sway+.122*swell-.099*release)
    }
  }
  rigs.set(root,pose)
  return pose
}
