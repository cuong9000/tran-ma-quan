import * as T from 'three'
import {Forge,cache,gilt,gold,black,cyan,ember,plume,type Point} from './meshForge'
import {heaven} from './balance.json'
import {carve} from './beastCarving'
import {iris} from './p21ModelRelief'
import type {Enemy} from './game'

const ruby=0xb51139,pearl=0xfff6df,deep=0x142455,azure=0x0e77ad
const ring=(f:Forge,p:Point,r:number,t:number,color:number)=>
 f.add(new T.TorusGeometry(r,t,6,48).translate(...p),color)

// Set the vulnerable lens in front of the chest, separately from its decorative bezel.
function jewel(f:Forge,y:number,z:number,r:number){
 ring(f,[0,y,z-.15*r],1.05*r,.13*r,gold)
 f.oval([0,y,z-.15*r],[r,r,r*.63],deep)
 iris(f,[0,y,z+.29*r],.8*r,.32*r,'azure')
 for(const [radius,depth,c] of [[1,.33,0xf77c03],[.81,.54,0xffc611],[.48,.71,0xfff69b]]){
  f.oval([0,y,z+depth*r],[radius*r,radius*r,r*.4],c,2)
 }
}

function sword(){
 const blade=cache.get('sky_blade')
 if(blade)return blade
 const f=new Forge()
 f.rod([0,1,0],[0,2.08,0],.135,deep)
 for(let i=0;i<4;i++)f.rod([0,1.21+.187*i,0],[0,1.246+.187*i,0],.144,gold,.142,6)
 f.rod([0,1.86,0],[0,2.21,0],.203,gold,.079)
 f.add(new T.TorusGeometry(.142,.036,4,12).translate(0,2.251,0),gilt)
 f.box([0,-.15,0],[.49,2.45,.135],azure)
 f.rod([0,-1.35,0],[0,-2.17,0],.29,cyan,0,4)
 for(const s of [-1,1]){
  f.rod([s*.235,1.16,0],[s*.234,-1.35,0],.05,cyan,.034)
  f.rod([s*.236,-1.35,0],[0,-2.22,0],.044,cyan,.015)
  carve(f,[0,1.13,0],[s*.47,1.328,0],[s*1.041,.874,0],.205,gold,gilt,.67,.82,5)
  carve(f,[s*.232,1.12,.044],[s*.753,1.297,.064],[s*.776,1.673,.05],.128,deep,gold,.85,.79,4)
  carve(f,[s*.094,1.032,.1],[s*.19,.704,.12],[s*.052,.315,.089],.082,gold,gilt,.48,.56,4,4)
 }
 f.rod([0,.89,.101],[0,-1.85,.101],.09,pearl,.006)
 f.oval([0,1.13,.088],[.25,.32,.19],ember)
 return f.finish('sky_blade')
}

function seal(){
 const f=new Forge()
 f.oval([0,1.4,0],[1.89,1.89,.58],deep)
 for(const r of [1.66,1.96,2.86,3.09])ring(f,[0,1.4,.34],r,.063,r===2.86?cyan:gold)
 for(let i=0;i<12;i++){
  const a=i*Math.PI/6,x=Math.sin(a),y=Math.cos(a)
  carve(f,[x*1.864,1.4+y*1.864,.31],[x*2.41+y*.295,1.4+y*2.41-x*.295,.54],
   [x*2.914,1.4+y*2.914,.31],.356,i%2?azure:deep,i%2?pearl:gilt,.38,.37,5)
  f.box([x*3.087,1.4+y*3.087,.359],[.26,.26,.111],gold,0,.785-a)
  f.box([x*3.087,1.4+y*3.087,.454],[.145,.145,.092],azure,0,.785-a)
  f.oval([x*1.58,1.4+y*1.58,.66],[.12,.12,.12],cyan)
 }
 jewel(f,1.4,.77,1.18)
 return f.finish('sword_circle')
}

function fox(){
 const f=new Forge(true),tail=new Forge(true)
 f.oval([0,1.46,-.54],[.74,.76,1.54],pearl)
 f.oval([0,1.96,.68],[.95,.87,.85],pearl)
 f.rod([0,1.97,1.04],[0,1.77,1.95],.51,pearl,.21)
 f.oval([0,1.81,1.95],[.19,.14,.13],black)
 for(const s of [-1,1]){
  carve(f,[s*.54,2.28,.68],[s*.86,2.78,.55],[s*1.19,3.68,.12],.52,pearl,ruby,.49,.94)
  carve(f,[s*.59,2.4,.925],[s*.86,2.9,.79],[s*1.09,3.48,.3],.303,deep,ruby)
  f.rod([s*.13,2.22,1.56],[s*.85,2.56,1.26],.094,ruby,.035)
  f.add(new T.SphereGeometry(1,8,6).scale(.308,.14,.102).rotateZ(s*.48).translate(s*.449,2.1,1.42),black)
  f.oval([s*.43,2.11,1.5],[.086,.114,.052],cyan)
  for(let j=0;j<6;j++){
   const y=2.04-.14*j
   carve(f,[s*.42,y,1.28],[s*.94,y-.24,1.29],[s*(1.38-.084*j),y+.24-.14*j,.69],
    .2,j===2?ruby:0x95b5d0,j===2?0xff763e:pearl,.51,.66,4)
  }
  f.curve([[s*.21,1.85,1.8],[s*.77,1.78,1.68],[s*1.27,1.85,1.34],[s*1.63,2.08,.94]],.014,gilt,8)
  carve(f,[s*.08,2.25,1.58],[s*.25,2.38,1.57],[s*.54,2.83,1.18],.059,gold,gilt)
  for(let i=0;i<3;i++){
   f.rod([s*.58,1.97-i*.17,1],[s*(1.42-i*.1),2.33-i*.36,.36],.24,i===1?ruby:pearl,0)
   plume(f,[s*.53,1.71-i*.21,-.1],[s*(3.65-i*.48),2.98-i*.76,-2.34],.52,i===1?azure:pearl)
   f.rod([s*.55,1.78-i*.18,-.14],[s*(3.72-i*.48),3.04-i*.76,-2.4],.095,gold,.02)
  }
  f.rod([s*.48,1.27,.26],[s*.67,.35,.97],.24,ruby,.145)
  f.oval([s*.68,.38,1.1],[.231,.215,.35],deep)
  for(let j=-1;j<=1;j++){
   f.oval([s*.68+j*.117,.356,1.36],[.081,.12,.117],pearl)
   f.rod([s*.68+j*.117,.36,1.436],[s*.68+j*.12,.245,1.573],.045,gold,.005,4)
  }
  f.rod([s*.616,.579,.782],[s*.635,.486,.848],.193,gold,.22)
  f.rod([s*.38,1.13,-1.04],[s*.71,.38,-2.19],.24,pearl,.15)
  f.oval([s*.72,.37,-2.15],[.23,.24,.35],ruby)
  for(const i of [0,1]){
   const x=s*(1.56+i*1.04),h=3.61-i*1.05
   carve(tail,[0,0,0],[x*1.57,h*.42,-2.48],[x*1.06,h+.84,-2.69],
    .74,0xa4c2de,pearl,.72,.15,10,8)
   for(let k=-1;k<=1;k++){
    carve(tail,[x*.86+k*.081,h*.52,-1.89],[x*1.31+k*.34,h*.88,-1.67],
     [x*1.06+k*.23,h+.84-.51*Math.abs(k),-2.69],.287,pearl,k?0xffb8a4:ruby,.84,.03)
   }
  }
 }
 f.oval([0,2.56,1.38],[.111,.226,.08],ruby)
 jewel(f,1.04,1.21,.51)
 const body=f.finish('cloud_fox'),tails=tail.finish('fox-tails')
 tails.name='tails'
 tails.position.set(0,1.26,-1.31)
 body.add(tails)
 return body
}

function phoenix(){
 const f=new Forge(),wing=new Forge(),primaries=new Forge(),tail=new Forge()
 const wine=0x63113b,scarlet=0xf03613,orange=0xff8520
 f.oval([0,2.72,-.75],[2.45,2.79,3.42],wine)
 f.oval([0,4.84,.81],[1.64,2.37,1.73],scarlet)
 f.oval([0,6.12,1.74],[1.34,1.25,1.53],ruby)
 carve(f,[0,6.21,2.91],[0,6.15,5],[0,5.09,4.37],.64,gold,0x6a2a10,.82,.99,9,9)
 carve(f,[0,5.78,2.97],[0,5.35,3.74],[0,5.49,4.31],.48,0xb24409,gold,.52,.92)
 carve(f,[0,6.77,3.13],[0,7.52,2.94],[0,9.56,1.22],.36,0xff9816,gilt)
 for(const r of [5.21,5.59])ring(f,[0,4.5,-3.6],r,.071,gold)
 for(let i=0;i<24;i++){
  const a=i*Math.PI/12,x=Math.cos(a),y=Math.sin(a)
  f.rod([x*5.5,4.5+y*5.5,-3.6],[x*6.13,4.5+y*6.13,-3.6],.18,i%2?gold:ember,0,4)
 }
 for(const s of [-1,1]){
  // Down feathers descend from the throat round the dark blue breastplate.
  for(let j=0;j<7;j++){
   const u=j/6,x=1.41+.61*Math.sin(Math.PI*u),y=4.01-3.19*u
   carve(f,[s*x,y,2.13],[s*(x+.6),y-.381,2.82],[s*(x+.851),y-.97,2.13],.393,wine,j%2?orange:gold,.53,.42)
   carve(f,[s*(x-.046),y-.014,2.29],[s*(x+.55),y-.343,2.99],[s*(x+.8),y-.9,2.28],.081,scarlet,gilt,.44,.55,4,4)
  }
  f.add(new T.SphereGeometry(1,14,8).scale(.529,.263,.2).rotateZ(.34*s).translate(s*.766,6.36,2.94),black)
  f.oval([s*.74,6.36,3.1],[.194,.181,.106],cyan)
  f.oval([s*.72,6.345,3.197],[.072,.123,.023],deep)
  carve(f,[s*.18,6.41,3.31],[s*1.21,6.73,3.32],[s*2.13,7.81,1.7],.253,gold,gilt,.51)
  carve(f,[s*.75,6,3.03],[s*1.28,6.14,3.09],[s*1.8,6.65,2.11],.106,gilt,gold)
  for(let j=0;j<5;j++){
   const h=5.94-j*.332
   carve(f,[s*.53,h,2.74],[s*1.81,h-.51,2.51],[s*(2.46+j*.28),6.94-j*.74,.09],
    .493,j%2?ruby:scarlet,j%2?orange:gilt)
   carve(f,[s*.26,6.77,2.2],[s*(.44+j*.29),8.98-j*.7,2.11],[s*(.58+j*.58),9.89-j*.49,-1.31],
    .328,j%2?ruby:gold,j%2?orange:gilt)
   carve(f,[s*2.16,4.13-j*.49,.82],[s*1.67,3.35-j*.46,2.82],[s*.57,2.56-j*.46,2.88],
    .59,j%2?wine:ruby,j%2?orange:gold)
  }
  f.rod([s*.95,1.32,-.21],[s*1.75,-.61,.81],.49,gold,.32)
  for(let j=-1;j<2;j++){
   const x=s*1.75+j*.47
   f.rod([s*1.75,-.61,.81],[x,-.81,1.69],.19,gold,.11)
   carve(f,[x,-.81,1.69],[x,-1,2],[x,-1.53,1.74],.133,deep,black,.89,.92)
  }
 }
 jewel(f,2.45,2.92,1.55)
 // A bowed leading edge, flame-tipped primaries and two rows of coverts.
 // Vary the distance from the camera as well as the fan angle on each tier.
 carve(wing,[0,0,-.46],[4.8,5.29,.27],[9.93,3.28,-.91],1.65,wine,ruby,.63,.93,10)
 for(let i=0;i<15;i++){
  const u=i/14,x=14.6-11.7*u**1.34,y=6.46-10.95*Math.sin(1.54*u),z=-1.04-u*3.8
  const h=2.82-3.67*u
  const mid:Point=[x*.87,y*.47-.75,z*.41]
  const fan=i<8?primaries:wing
  carve(fan,[6.61*(1-u),h,-.78],mid,[x,y,z],1.21,i%2?wine:ruby,i%3?scarlet:orange,.373,.22,9)
  carve(fan,[x*.52,h,-.23],[mid[0],mid[1]-.13,mid[2]+.43],[x*.99,y+.09,z+.048],.121,orange,gilt,.63,.21,8,4)
  if(i<8){
   // Teardrop-shaped ocelli, each embedded in its own flight feather.
   const a=.04*6.61*(1-u)+.32*mid[0]+.64*x,b=h*.04+.32*mid[1]+.64*y
   const c=.04*(-.78)+.32*mid[2]+.64*z+.388
   const angle=Math.atan2(y-mid[1],x-mid[0])
   for(const [k,hue] of [[1,gold],[.84,wine],[.55,azure],[.27,pearl]]){
    fan.add(new T.SphereGeometry(1,8,4).scale(.603*k,.342*k,.144)
      .rotateY(.18).rotateZ(angle).translate(a,b,c+.19*(1-k)),hue)
   }
  }
 }
 for(let row=0;row<3;row++){
  for(let j=0;j<11;j++){
   const u=j/10,x=(10.26-row*2.51)*(1-.8*u**1.41),y=(4.01-row*.49)-u*(7.21-row*1.17)
   const z=.42*row
   carve(wing,[0,.4,z],[x*.68,y*.25+1.44,z+1.29],[x,y,z-.19],
    1.04-row*.155,row===1?wine:ruby,(row+j)%3?orange:gilt,.39,.43)
  }
 }
 carve(wing,[0,.55,1.47],[3.6,4.91,1.62],[8.77,3.83,-.31],.225,gold,gilt,.87)
 for(let j=0;j<7;j++){
  const x=.42+j*.63,y=.84+j*.46
  carve(wing,[x,y,1.26],[x+.13,y+1.56,.82],[x+1.89,y+1.91,.03],.4,ruby,orange)
 }
 for(let j=-4;j<=4;j++){
  const h=9-Math.abs(j)*.78,x=j*2.15
  carve(tail,[0,0,0],[x*.27,-h*.93,-3.57],[x,-h,-6.24],1.34,j%2?wine:ruby,j%2?scarlet:orange,.53,.23,10)
  const eye:Point=[x*.615,-h*.87,-3.86]
  carve(tail,[0,-.27,.19],[x*.26,-h*.72,-2.26],eye,.12,gold,gilt)
  tail.oval(eye,[.479,.684,.22],gold)
  tail.oval([eye[0],eye[1],eye[2]+.18],[.36,.52,.12],wine)
  tail.oval([eye[0],eye[1],eye[2]+.26],[.205,.32,.09],ember)
 }
 const body=f.finish('sky_phoenix'),fan=wing.finish('phoenix-wing'),train=tail.finish('phoenix-train')
 // Both wrists pivot under the coverts, sharing one mesh and one material.
 const pivot=new T.Vector3(5.6,2.28,-.68)
 for(const group of primaries.parts)for(const part of group)part.translate(-pivot.x,-pivot.y,-pivot.z)
 const wrist=primaries.finish('phoenix-flight')
 wrist.name='primaries'
 wrist.position.copy(pivot)
 fan.add(wrist)
 for(const side of [-1,1]){
  const part=fan.clone()
  part.name='wing'+side
  part.scale.x=side
  part.position.set(side*1.76,3.87,-.88)
  body.add(part)
 }
 train.position.set(0,1,-1.86)
 train.name='tails'
 body.add(train)
 return body
}

export function celestialModel(id:string){
 if(id==='cloud_fox')return fox()
 if(id==='sky_blade')return sword()
 const boss=id==='sky_phoenix'
 const group=boss?phoenix():seal()
 const count=boss?heaven.bossBlades:heaven.blades
 for(let i=0;i<count;i++){
  const blade=sword().clone()
  blade.name='blade'+i
  group.add(blade)
 }
 return group
}

export function celestialPose(m:T.Group,e:Enemy,reduced:boolean){
 const t=reduced?0:e.age
 const boss=!!e.def.isBoss
 if(e.id==='sky_blade'){
  m.rotation.z=-e.track*.24+Math.cos(t*4)*.06
  m.rotation.x=-.51
  m.scale.setScalar(.51+Math.min(.54,-e.z*.023))
  return
 }
 m.getObjectByName('weak')!.visible=e.weak
 if(e.id==='cloud_fox'){
  m.rotation.z=.17*Math.sin(t*3.1)
  m.rotation.x=.09*Math.sin(t*4.6)
  const tails=m.getObjectByName('tails')!
  tails.rotation.z=.2*Math.sin(t*3)
  tails.rotation.x=.11*Math.sin(t*4.6-.7)
  return
 }
 if(boss){
  const tails=m.getObjectByName('tails')!
  tails.rotation.z=.14*Math.sin(t*2)
  tails.rotation.x=.17*Math.sin(t*3.14-1.23)
  const flare=e.critical&&!reduced?T.MathUtils.smoothstep(e.attack,.12,.81):0
  for(const s of [-1,1]){
   const w=m.getObjectByName('wing'+s)!
   w.rotation.z=s*(.104+.218*Math.sin(t*3.14)+.13*flare)
   w.rotation.y=s*(.218*Math.cos(t*3.14)-.11*flare)
   w.rotation.x=.11*Math.sin(t*3.14-.71)
   // Lag the outer fan behind the shoulder and spread at the warning beat.
   const wrist=w.getObjectByName('primaries')!
   wrist.rotation.z=reduced?0:.162*Math.sin(t*3.14-1.243)+.115*flare
   wrist.rotation.y=reduced?0:.109*Math.cos(t*3.14-1.243)-.074*flare
  }
 }else m.rotation.x=.23
 const n=boss?heaven.bossBlades:heaven.blades
 for(let i=0;i<n;i++){
  const sword=m.getObjectByName('blade'+i)!
  const angle=i*2*Math.PI/n+(reduced?.36:t*.67)
  const radius=boss?9:e.critical?4.8:4.15
  // The raycaster checks the struck mesh, not its parent's visibility.
  const active=e.critical?i<(e.blades??0):!boss&&e.age-(e.lastSurge??-10)>heaven.flightTime
  for(const part of sword.children)part.visible=active
  sword.position.set(radius*Math.sin(angle),(boss?2.45:1.4)+radius*Math.cos(angle),boss?3.53:1)
  sword.rotation.z=e.critical?.23*Math.sin(angle):-angle
  sword.scale.setScalar(boss?1.27:.76)
 }
}
