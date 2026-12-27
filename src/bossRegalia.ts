import * as T from 'three'
import {Forge,brass,gilt,gold,iron,type Point} from './meshForge'
import {carve} from './beastCarving'
import {boss,siege,grove,heaven,abyss} from './balance.json'
import type {Enemy} from './game'

// One articulated pair per final boss. Coordinates are local to the moving
// socket, not to the battlefield. Both sides reference the same baked mesh.
const ivory=0xffefd1,wine=0x8e1831
function hinge(f:Forge,r:number,stone:number){
 f.rod([0,0,-.38*r],[0,0,.21*r],r,iron,.95*r,12)
 f.add(new T.TorusGeometry(.77*r,.13*r,5,12).translate(0,0,.22*r),gold)
 f.add(new T.SphereGeometry(.68*r,4,2).scale(.83,1,.54).translate(0,0,.26*r),stone)
}

// The ram's hooked cheek shears are driven by the same sliding piston as
// its face. The cut-out between the two blades stays visible near the gate.
function shears(f:Forge){
 const lacquer=0x461935
 carve(f,[0,0,0],[1.5,-.55,-.38],[2.22,1.28,-1.04],.42,iron,brass,.66,.98,9)
 carve(f,[0,.12,.15],[1.55,-.26,-.2],[2.22,1.28,-1.01],.132,brass,ivory,.72,.95,9)
 carve(f,[.17,-.08,.03],[1.27,-.17,.15],[1.61,.93,-.35],.198,brass,gilt,.76,.84)
 for(let i=0;i<4;i++){
  const x=.16+i*.35,y=-.17+.49*x*(x-.63)
  carve(f,[x,y,.09],[x+.12,y-.52,.24],[x+.67,y-.85+.07*i,.11],.27,lacquer,i%2?wine:brass,.51,.72)
  carve(f,[x,y,.19],[x+.22,y-.5,.39],[x+.65,y-.86+.07*i,.12],.076,gold,gilt,.5,.68,5,4)
  f.oval([x+.16,y-.16,.31],[.072,.072,.039],gilt)
 }
 hinge(f,.346,0xf24c36)
}

// Swept, ribbed gill covers flare past the dragon's mane as it inhales.
function gill(f:Forge,low=false){
 const blue=0x093660,jade=0x20a5bd,foam=0xbaffee
 for(let i=0;i<7;i++){
  const t=i/6,x=5.99+.87*Math.sin(t*Math.PI)-1.87*t+(i%2?-.68:0),y=3.12-5.71*t,z=-2.1+1.38*t
  const mid:Point=[x*.64,y*.28-.44,.59]
  carve(f,[0,.38-t,.04],mid,[x,y,z],.88,i%2?blue:0x083453,i%2?jade:foam,.45,.16,low?4:9,low?4:6)
  carve(f,[.12,.53-t,.28],[mid[0],mid[1]+.37,1.03],[x,y+.09,z],.156,i%2?brass:jade,i%2?gilt:foam,.66,.76,low?4:8,low?4:5)
  if(!low)carve(f,[0,.31-t,.26],[2.03,.69-1.61*t,1.28],[3.42+.89*t,1.48-3.04*t,.33],.43,blue,jade,.61,.3)
 }
 carve(f,[0,.2,.27],[1.71,-1.48,1.3],[3.22,-2.63,.15],.351,gold,ivory)
 hinge(f,.71,0x57ffd3)
}

// The grove lord uncurls a poisonous flower on either side of its crown.
// A hooked stem and pendulous seeds keep the silhouette open below the bud.
function blossom(f:Forge){
 const bark=0x572634,moss=0x067161,pollen=0xdfff73
 carve(f,[0,0,0],[.36,.64,.05],[1.08,.35,.03],.148,bark,0xefa568,.74,.95,8)
 carve(f,[0,0,.052],[.38,.61,.193],[1.08,.35,.052],.031,moss,pollen)
 for(let j=0;j<3;j++){
  const x=.21+.157*j,y=.2+.088*j
  carve(f,[x,y,0],[x+.18,y+.42,.025],[x+.011,y+.57-.115*j,-.052],.112,moss,0x9ae146,.32,.14)
  f.curve([[x,y,.04],[x+.04,.18,.14],[x+.012,-.075*j,.11]],.014,brass,6)
  f.oval([x+.012,-.075*j,.11],[.041,.072,.045],pollen)
 }
 for(let i=0;i<8;i++){
  const a=i*Math.PI/4,x=Math.cos(a),y=Math.sin(a),r=i%2?.39:.58
  carve(f,[.87,.375,.049],[.87+.29*x-.079*y,.375+.29*y+.079*x,.24],
   [.87+r*x,.375+r*y,-.146],.162,i%2?0x6f1a72:0x55213d,i%2?0x9a46b7:0xff798f,.45,.31)
  carve(f,[.87+.143*x,.375+.143*y,.17],[.87+.195*x,.375+.195*y,.38],
   [.87+.119*x-.035*y,.375+.119*y+.035*x,.38],.047,0xa23c59,ivory,.78,.83,4,5)
 }
 f.oval([.87,.375,.115],[.18,.18,.116],0x210c29)
 f.oval([.87,.375,.231],[.088,.127,.056],pollen)
 f.oval([.87,.375,.274],[.028,.106,.029],0x391438)
}

// A pair of long, blue-green eye feathers sweep out from the red train.
// Each trailing barb curls back into the shaft at a different depth.
function streamers(f:Forge){
 const teal=0x055675,azure=0x46f2e5,red=0xe33228
 carve(f,[0,0,0],[3.19,-8.91,.38],[9.62,-8.25,-1.97],.72,wine,red,.48,.43,11)
 carve(f,[0,0,.22],[3.25,-9.14,.77],[9.67,-8.25,-1.91],.148,gold,gilt,.52,.97,11)
 for(let i=0;i<6;i++){
  const t=.15+i*.101,x=6.38*t+3.24*t*t,y=-17.82*t+9.57*t*t,z=.76*t-2.73*t*t
  carve(f,[x,y,z],[x+1.72,y-.53,z+.53],[x+2.31,y+.71,z-.72],.446,wine,i%2?gold:red,.45,.31)
  carve(f,[x,y,z],[x+.38,y-1.58,z+.19],[x+1.59,y-1.7,z-.71],.403,red,i%2?gilt:gold,.45,.31)
 }
 carve(f,[5.36,-7.31,-.81],[9.79,-9.46,-.82],[11.6,-6.65,-2.04],1.64,teal,azure,.35,.15,10)
 carve(f,[6.12,-8.03,-.46],[9.24,-8.82,-.22],[11.45,-6.88,-1.68],.75,gold,gilt,.41,.19,9)
 f.oval([9.05,-8.23,-.31],[.85,.56,.31],teal)
 f.oval([9.16,-8.15,-.08],[.47,.34,.21],azure)
 carve(f,[7.1,-8.78,-.23],[11.22,-9.91,-.58],[12.31,-6.72,-2.16],.146,red,gilt)
}

// Lamellar mantle attached to the emperor's wing spars. The upper crescent
// splits in two at the point, above an inset garnet and three scale plates.
function mantle(f:Forge){
 const basalt=0x281838,amethyst=0xa642c1
 carve(f,[0,.04,-.081],[.84,.22,-.221],[.89,1.26,-.42],.213,basalt,amethyst,.63,.91,9)
 carve(f,[.025,.027,.016],[.89,.17,-.109],[.909,1.29,-.409],.061,brass,gilt,.48,.74,9)
 carve(f,[.21,.133,.014],[.46,.48,.098],[.334,.836,-.146],.104,wine,0xff8c47,.72,.93)
 for(let i=0;i<3;i++){
  const x=.164-i*.037,y=.071-.163*i,z=-.071+.028*i
  carve(f,[x,y,z],[.594,y-.127,.093],[1.002-.121*i,y+.344-.084*i,-.316],.162,basalt,wine,.64,.86)
  carve(f,[x,y,.084],[.63,y-.066,.155],[1.002-.121*i,y+.344-.084*i,-.304],.046,gold,gilt,.68,.76)
  carve(f,[x,y-.045,.078],[.61,y-.144,.141],[.89-.116*i,y+.206-.081*i,-.147],.025,wine,0xff5852,.68,.71,4,4)
 }
 hinge(f,.195,0xe93752)
}

type Crest={
 socket:(side:number)=>string
 anchor:Point
 warning:number
 sculpt:(f:Forge)=>void
 swing:number
 pitch:number
 beat:number
}
const designs:Record<string,Crest>={
 mountain_king:{socket:()=>'ram',anchor:[1.18,.07,4.02],warning:siege.warning,sculpt:shears,swing:.52,pitch:.09,beat:0},
 hai_long_vuong:{socket:()=>'skull',anchor:[2.28,.81,2.23],warning:boss.warning,sculpt:gill,swing:.31,pitch:.26,beat:.054},
 grove_lord:{socket:()=>'',anchor:[.78,2.85,.12],warning:grove.warning,sculpt:blossom,swing:-.59,pitch:.32,beat:.132},
 sky_phoenix:{socket:()=>'tails',anchor:[1.22,-.13,.56],warning:heaven.warning,sculpt:streamers,swing:.49,pitch:-.21,beat:.137},
 demon_emperor:{socket:s=>'wing'+s,anchor:[.93,.797,.03],warning:abyss.warning,sculpt:mantle,swing:.47,pitch:.19,beat:.052}
}
const templates=new Map<string,T.Mesh>()
const rigs=new WeakMap<T.Group,{design:Crest,parts:T.Mesh[]}>()
const noHit=()=>{}

export function adornBoss(m:T.Group,id:string){
 if(!Object.hasOwn(designs,id)||rigs.has(m))return
 const design=designs[id]
 let base=templates.get(id)
 if(!base){
  const f=new Forge(true)
  design.sculpt(f)
  base=f.finish().children[0] as T.Mesh
  templates.set(id,base)
 }
 const [x,y,z]=design.anchor
 const parts=[-1,1].map(side=>{
  const name=design.socket(side)
  const socket=name?m.getObjectByName(name)!:m
  const part=base.clone()
  part.name='crest'+side
  part.userData.ornament=true
  part.raycast=noHit
  part.position.set(x*side,y,z)
  part.scale.x=side
  socket.add(part)
  return part
 })
 rigs.set(m,{design,parts})
}

const smooth=T.MathUtils.smoothstep
export function animateBoss(m:T.Group,e:Enemy,reduced:boolean,low=false){
 const rig=rigs.get(m)
 if(!rig)return
 const {design,parts}=rig
 if(e.id==='hai_long_vuong'){
  const key=low?'gills-low':e.id
  let plate=templates.get(key)
  if(!plate){
   const f=new Forge(true)
   gill(f,true)
   plate=f.finish().children[0] as T.Mesh
   templates.set(key,plate)
  }
  parts[0].geometry=parts[1].geometry=plate.geometry
 }
 const warning=design.warning+(e.id==='grove_lord'&&e.phase===2?.8:0)
 const wind=e.critical?smooth(warning-e.attack,0,warning*.81)*smooth(e.attack,0,.22):0
 const release=e.lastSurge===undefined?0:1-smooth(e.age-e.lastSurge,0,.67)
 const action=reduced?0:wind-.48*release+(e.phase===2?.16:0)
 for(let i=0;i<parts.length;i++){
  const part=parts[i],side=part.scale.x
  const sway=reduced?0:design.beat*Math.sin(e.age*2.51+.36*side)
  part.rotation.set(design.pitch*action+sway*.55,side*(.12-.29*action-sway),side*(design.swing*action+sway),'ZXY')
 }
}
