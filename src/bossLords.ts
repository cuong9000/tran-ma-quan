import * as T from 'three'
import {Forge,brass,gold,gilt,iron,type Point} from './meshForge'
import {attach} from './bossMount'
import {carve} from './beastCarving'
import {gathering,aftermath} from './bossMotion'
import type {Enemy} from './game'

const wine=0x7a1229,obsidian=0x21152f,ivory=0xffeed0
const bark=0x532034,leaf=0x006354,sap=0x70ef91,dew=0x88ffcf

// Closed, bevelled insets. Only the inset itself is unlit, so the rim
// still picks up the level lighting and the changing angle of the hinge.
function jewel(f:Forge,p:Point,w:number,h:number,c:number,roll=0){
 const [x,y,z]=p
 for(let i=0;i<3;i++){
  const t=[1,.8,.56][i]
  f.add(new T.SphereGeometry(1,6,4).scale(w*t,h*t,w*.52*t)
   .rotateZ(roll).translate(x,y,z+i*.18*w),[gold,obsidian,c][i],i===2?1:0)
 }
}

// The brow slides with the battering ram. Its long, concave centre ridge
// comes down between the eyes, well above the exposed mouth.
function visor(f:Forge){
 carve(f,[0,.45,4.23],[0,1.76,4.18],[0,2.68,3.6],.58,iron,wine,.7,.17,9,8)
 carve(f,[0,.49,4.31],[0,1.69,4.67],[0,2.68,3.61],.158,brass,gilt,.7,.3,9)
 for(const s of [-1,1]){
  carve(f,[0,.56,4.26],[s*.88,1.28,4.3],[s*.84,2.27,3.54],.27,wine,0xff6633,.52,.43)
  carve(f,[s*.045,.51,4.33],[s*.78,1.19,4.52],[s*.84,2.27,3.57],.084,gold,ivory,.68,.63)
  // A second row of cheek armour protects the tusks on either side.
  for(let i=0;i<3;i++){
   const x=.77+.241*i,y=-.21-.13*i,z=4.25-.11*i
   carve(f,[s*x,y,z],[s*(x+.12),y-.83,z+.34],[s*(x-.15),y-1.29+.21*i,z+.08],
    .24,iron,i===1?wine:brass,.79,.82,6)
   carve(f,[s*x,y,z+.12],[s*(x+.12),y-.78,z+.54],[s*(x-.15),y-1.29+.21*i,z+.1],
    .063,brass,gilt,.81,.53,5,4)
  }
 }
 jewel(f,[0,1.28,4.45],.34,.53,0xff4121)
}

// Splayed roof fins cast in the shape of stepped mountain peaks. Their
// bridge is bolted to the chassis, independent of the ram's piston stroke.
function battlement(f:Forge){
 carve(f,[0,0,0],[1.18,-.03,-.14],[2.03,1.98,-.48],.43,iron,brass,.81,.89,8)
 for(let i=0;i<3;i++){
  const x=.08+.55*i,y=.07+.172*i,z=.015-.058*i
  const tip:Point=[x+.46+.32*i,2.49-.29*i,z-.45]
  carve(f,[x,y,z],[x+.92,y+1,z+.19],tip,.414,i===1?wine:iron,i===1?0xff472b:0xa23820,.63,.66,8)
  carve(f,[x-.14,y,z+.13],[x+.61,y+1,z+.55],tip,.106,brass,gilt,.7,.51,8)
  carve(f,[x+.15,y+.16,z+.14],[x+1.01,y+.72,z+.54],tip,.076,brass,ivory,.67,.75)
  for(let j=0;j<3;j++){
   const dx=x+.17+j*.135,dy=y+.33+j*.203
   f.box([dx,dy,z+.25+j*.016],[.225,.087,.086],j===2?gilt:gold,0,.42)
  }
 }
 carve(f,[0,-.02,.14],[1.58,-.09,.49],[2.23,1.18,-.2],.238,wine,gold,.72,.93,8)
 carve(f,[.01,-.15,.21],[1.58,-.19,.56],[2.23,1.18,-.18],.093,gold,ivory,.67,.8,8)
 jewel(f,[.32,.165,.344],.266,.314,0xff6022,-.47)
}

function canopy(f:Forge){
 // The open whorl grows from the forehead, between the existing blossoms.
 carve(f,[0,2.52,.61],[0,3.28,.18],[0,4.24,.03],.34,leaf,sap,.62,.21,9,8)
 carve(f,[0,2.56,.72],[0,3.28,.6],[0,4.24,.04],.064,gold,dew,.6,.33,8)
 for(const s of [-1,1]){
  // Raised ivory rim and a short row of thorn-shaped cheek plates.
  carve(f,[s*.047,2.38,.747],[s*.43,2.43,.85],[s*.69,2.87,.54],.116,bark,ivory,.63,.46)
  carve(f,[s*.18,2.39,.76],[s*.43,2.48,.94],[s*.69,2.87,.55],.039,leaf,sap)
  for(let j=0;j<3;j++){
   const y=2.32-.102*j
   carve(f,[s*.355,y,.635],[s*.65,y-.05,.83],[s*(.902-.064*j),y+.215-.17*j,.438],
    .12,leaf,j===1?sap:0xe8d293,.58,.61,6,5)
  }
  // Dark outer branches curl inwards around an open centre.
  carve(f,[s*.058,2.52,.59],[s*.779,3.35,.35],[s*.092,3.87,.19],.146,bark,0xffbf65,.87,.95,9)
  carve(f,[s*.059,2.53,.669],[s*.779,3.35,.58],[s*.092,3.87,.192],.041,leaf,dew,.64,.81,9)
  for(let i=0;i<4;i++){
   const x=.19+.102*i,y=2.66+.091*i,z=.42-.068*i
   const tip:Point=[s*(.5+.18*i),3.96-.112*i,-.173-.066*i]
   carve(f,[s*x,y,z],[s*(x+.39),y+.44,z+.18],tip,
    .221,i%2?0x073350:leaf,i%2?sap:0x00cec2,.58,.31,7)
   carve(f,[s*x,y,z+.08],[s*(x+.39),y+.49,z+.323],tip,
    .036,leaf,0xdfff78,.78,.89,6,5)
  }
 }
 jewel(f,[0,3.12,.541],.184,.31,dew)
}

function briar(f:Forge){
 // A knotted taproot curls back to form a hook with a clear interior.
 carve(f,[0,0,0],[.674,-.94,.606],[1.346,-.365,.24],.273,bark,0xdb886d,.91,.97,9)
 carve(f,[.708,-.5,.303],[1.592,-.552,.38],[1.32,.478,.171],.177,bark,0xffaf6a,.91,.99,8)
 carve(f,[.952,-.317,.29],[1.26,-.195,.19],[1.055,.086,.254],.133,leaf,sap,.78,.92)
 carve(f,[.02,.021,.176],[.665,-.91,.854],[1.38,-.33,.253],.081,leaf,sap,.67,.88,8)
 for(let j=0;j<5;j++){
  const u=j/4,x=.054+.835*u,y=-.051-.458*Math.sin(u*1.864),z=.151+.212*u
  carve(f,[x,y,z],[x+.301,y+.166,z+.22],[x+.19+.22*u,y+.512-.073*u,z+.082],
   .141,j%2?bark:leaf,j%2?ivory:sap,.65,.53)
  carve(f,[x,y,z],[x+.161,y-.16,z+.37],[x+.221,-.66,z+.552],
   .134,bark,j%2?0xcd6544:ivory,.89,.74)
 }
 f.curve([[.04,-.06,.115],[.27,-.167,.486],[.61,-.409,.491],[.88,-.461,.511],[1.22,-.395,.469],[1.362,.048,.297]],.028,gold)
 jewel(f,[.726,-.396,.519],.155,.202,0x9bff59,-.51)
}

function eclipse(f:Forge){
 const amethyst=0x903aaf
 // Broken aureole behind the mask. Leave its lower third open above the
 // shoulders, and keep the cutouts between the five swords transparent.
 const arc=Math.PI*1.2,offset=(Math.PI-arc)*.5
 for(const [radius,thickness,z,color] of [[.948,.083,-.332,obsidian],[1.01,.022,-.284,gold],[.89,.019,-.264,gilt]]){
  f.add(new T.TorusGeometry(radius,thickness,5,24,arc).rotateZ(offset).translate(0,2.627,z),color)
 }
 for(let i=-2;i<=2;i++){
  const a=i*.628,x=Math.sin(a),y=Math.cos(a)
  const radial=(r:number,z:number,w=0):Point=>[r*x+w*y,2.627+r*y-w*x,z]
  const point=radial(i===0?1.66:1.436,-.41)
  carve(f,radial(.826,-.313),radial(1.131,-.229),point,.208,wine,amethyst,.61,.24,6,8)
  for(const s of [-1,1]){
   carve(f,radial(.89,-.285,.051*s),radial(1.172,-.199,.237*s),point,.044,brass,gilt,.71,.89,6,5)
  }
  jewel(f,radial(.963,-.16),.083,.134,0xff3549,-a)
  if(i!==2){
   const b=a+.314
   for(let j=0;j<3;j++){
    const angle=b+.087*(j-1),r=.948
    f.box([r*Math.sin(angle),2.627+r*Math.cos(angle),-.254],[.036,j===1?.179:.116,.044],j===1?gilt:brass,0,-angle)
   }
  }
 }
 for(const s of [-1,1]){
  // A cutaway cheek guard ends beside the jaw, below the red eye slit.
  carve(f,[s*.164,2.486,.465],[s*.472,2.56,.593],[s*.603,2.842,.191],.098,obsidian,amethyst,.74,.46)
  carve(f,[s*.171,2.469,.498],[s*.466,2.564,.719],[s*.603,2.842,.193],.027,gold,ivory)
  carve(f,[s*.23,2.469,.452],[s*.404,2.384,.562],[s*.29,2.207,.519],.096,wine,0xff7a42,.71,.76)
  carve(f,[s*.226,2.461,.507],[s*.404,2.386,.64],[s*.29,2.207,.523],.032,brass,gilt)
 }
}

function tasset(f:Forge){
 const velvet=0x52144f
 // Split ceremonial skirt. Overlapping metal scales and tassels fan out
 // from each hip as the emperor raises his hands.
 carve(f,[0,0,0],[.455,-.465,.163],[.684,-1.139,-.204],.297,velvet,wine,.54,.51,8)
 for(let i=0;i<4;i++){
  const x=.034+.098*i,y=-.053-.158*i,z=.019+.032*Math.sin(i)
  const tip:Point=[x+.465,y-.083-.056*i,z-.12]
  carve(f,[x,y,z],[x+.221,y-.166,z+.226],tip,.155,obsidian,0x87324e,.52,.93)
  carve(f,[x-.033,y-.056,z+.06],[x+.233,y-.314,z+.298],tip,.039,brass,gilt,.68,.92)
 }
 for(const s of [-1,1]){
  carve(f,[s*.101,-.053,.035],[.383+s*.24,-.567,.364],[.683,-1.139,-.202],.057,brass,gilt,.66,.96,8)
 }
 for(let i=0;i<3;i++){
  const x=.212+i*.093,y=-.61-.071*i
  f.rod([x,y,.125],[x+.075,y-.216,.13],.017,gold)
  carve(f,[x+.075,y-.216,.13],[x+.164,y-.398,.143],[x+.075,y-.527,.073],.071,wine,0xff4632,.82,.34)
 }
 jewel(f,[.061,-.077,.179],.094,.152,0xff3549,.61)
}

type Pose=(e:Enemy,reduced:boolean,low:boolean)=>void
const rigs=new WeakMap<T.Group,Pose>()
const smooth=T.MathUtils.smoothstep

export function lordCrown(root:T.Group,id:string):Pose|undefined{
 const ram=id==='mountain_king',tree=id==='grove_lord'
 if(!ram&&!tree&&id!=='demon_emperor')return
 const existing=rigs.get(root)
 if(existing)return existing
 const head=ram?root.getObjectByName('ram'):root
 if(!head)return
 attach(head,ram?'visor':tree?'canopy':'eclipse',ram?visor:tree?canopy:eclipse)
 const [x,y,z]=ram?[.42,4.31,2.73]:tree?[.35,.82,.38]:[.305,1.287,.39]
 const pair=[-1,1].map(side=>{
  const part=attach(root,(ram?'battlement':tree?'briar':'tasset')+side,ram?battlement:tree?briar:tasset)
  part.scale.x=side
  part.position.set(side*x,y,z)
  return part
 })
 const pose:Pose=(e,reduced,low)=>{
  const still=reduced||low
  const wind=still?0:smooth(gathering(e),0,.81)
  const release=still?0:smooth(aftermath(e),0,1)
  const lift=wind+(still||e.phase!==2?0:.12)
  for(const part of pair){
   part.visible=!low
   const side=part.scale.x
   const sway=still?0:Math.sin(e.age*2.83+side*.39)
   if(ram)part.rotation.set(-.24*lift+.17*release,0,side*(-.246*lift+.085*release))
   else if(tree)part.rotation.set(-.12*lift,.074*side*sway,side*(.393*lift-.063*release+.04*sway))
   else part.rotation.set(-.124*lift+.052*sway,0,side*(.471*lift-.14*release+.055*sway))
  }
 }
 rigs.set(root,pose)
 return pose
}
