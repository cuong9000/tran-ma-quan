import * as T from 'three'
import type {Formation} from './command'
import {Finish,cos,sin,PI,local,polar,type Pt,type Section} from './towerCrownKit'

const roofs={
 ward:   [0x124757,0x34798a,0xbeffec],
 blades: [0x1a326e,0x527bb6,0xbdeaff],
 lotus:  [0x0d4c3f,0x439268,0xa0ffd3]
}
const sector=PI/4,half=sector/2,slope=Math.tan(half)
const stone=0x747581,light=0xb3b0ab,dark=0x474559,basalt=0x323040,wood=0x452a23

// One stave per face of the octagon. Course radii are distances to the
// centre of a flat face. The stepped entry is cut out of the forward stave.
export function wardPavilion(art:Formation,level:number){
 const root=new T.Group(),masonry=new Finish(),metal=new Finish(),tile=new Finish(),lamp=new Finish()
 root.name='Ward pavilion · '+art
 const [glaze,rib,thread]=roofs[art]
 const silver=art==='blades'
 const trim=silver?0xc9d9ed:level===1?0xc68c4e:0xf2b660
 const gleam=silver?0xf8fcff:0xffe7a3,shadow=silver?0x58678a:0x85502a

 function side(i:number){
  const angle=i*sector
  const pt=(x:number,y:number,r:number)=>local([x,y,r],angle)
  const radial=(r:number,y:number)=>polar(r,y,angle+half)
  function band(m:Finish,y:number,r:number,Y:number,R:number,color:number,gap=0){
   const k=.97+.084*cos(i*4.726+y*1.21)
   const w=r*slope,v=R*slope
   if(i||!gap)m.quad(pt(-w,y,r),pt(w,y,r),pt(v,Y,R),pt(-v,Y,R),color,k*.76,k*1.18)
   else for(const s of [-1,1])m.quad(pt(s*gap,y,r),pt(w*s,y,r),pt(v*s,Y,R),pt(s*gap,Y,R),color,k*.77,k*1.09)
  }
  // Dressed limestone, cut blocks and a second inset course below the hall.
  band(masonry,0,1.674,.046,1.72,basalt,.386)
  band(masonry,.046,1.72,.173,1.72,stone,.386)
  band(masonry,.173,1.72,.215,1.68,light,.386)
  band(masonry,.215,1.68,.215,1.373,0x93909a,.386)
  band(masonry,.215,1.373,.25,1.373,basalt,.386)
  band(masonry,.25,1.373,.383,1.326,stone,.386)
  band(masonry,.383,1.326,.419,1.301,light,.386)
  band(masonry,.419,1.301,.419,1.051,0x83818b,.386)
  band(masonry,.419,1.051,.494,1.041,dark,.386)
  band(masonry,.494,1.041,.537,1.023,light,.386)
  band(masonry,.537,1.023,.537,.81,0x99969e)
  for(const s of [-1,1]){
   const x=.62*s
   masonry.quad(pt(x-.008,.048,1.721),pt(x+.008,.048,1.721),pt(x+.008,.175,1.721),pt(x-.008,.175,1.721),dark)
   masonry.quad(pt(x-.008,.175,1.721),pt(x+.008,.175,1.721),pt(x+.008,.216,1.681),pt(x-.008,.216,1.681),stone)
   const a=.556*s
   metal.tri(pt(a,.183,1.725),pt(a+.076*s,.18,1.725),pt(a+.062*s,.101,1.725),level===1?dark:trim,.91,1.55,.75)
  }
  // A sloped raised rest braces each column. The hardware is inset into
  // the outward facing side, so it reads as a copper plaque from above.
  const f=(x:number,y:number,r:number)=>local([x,y,r],angle+half)
  const buttress=(y:number,r:number,w:number,Y:number,R:number,W:number,col:number)=>{
   masonry.quad(f(-w,y,r),f(w,y,r),f(W,Y,R),f(-W,Y,R),col,.65,1.16)
   for(const s of [-1,1])masonry.quad(f(s*w,y,r-.275),f(s*w,y,r),f(s*W,Y,R),f(s*W,Y,R-.275),col,.62,.81)
  }
  buttress(.214,1.565,.122,.258,1.537,.112,light)
  buttress(.258,1.537,.112,.518,1.381,.089,stone)
  buttress(.518,1.381,.089,.57,1.38,.105,light)
  masonry.quad(f(-.105,.57,1.38),f(.105,.57,1.38),f(.105,.57,1.03),f(-.105,.57,1.03),light)
  if(level>1){
   metal.quad(f(-.072,.269,1.534),f(.072,.269,1.534),f(.064,.515,1.39),f(-.064,.515,1.39),shadow,.64,1.5)
   metal.line([f(0,.287,1.53),f(.048,.39,1.47),f(0,.49,1.412),f(-.048,.39,1.47),f(0,.287,1.53)],.011,trim,4)
  }
  band(masonry,.537,.966,.582,.969,dark)
  band(masonry,.582,.969,.624,.931,light)
  band(masonry,.624,.931,.649,.931,basalt)
  band(masonry,.649,.931,.681,.887,stone)
  band(masonry,.681,.887,1.303,.879,0x807985)
  band(masonry,1.303,.879,1.353,.943,light)
  band(metal,1.353,.943,1.381,.968,trim)
  band(masonry,1.381,.968,1.464,1.035,wood)
  band(metal,1.464,1.035,1.508,1.129,shadow)
  masonry.rod(radial(.95,.56),radial(.95,1.316),.111,light,.085,8)
  masonry.rod(radial(.95,.539),radial(.95,.683),.13,stone,.114,8)
  masonry.rod(radial(.95,1.279),radial(.95,1.354),.112,stone,.136,8)
  metal.rod(radial(.95,1.339),radial(.95,1.367),.137,trim,.135,8)
  if(level>1)metal.rod(radial(.95,.648),radial(.95,.679),.12,trim,.113,8)
  // A pointed inset and a backlit emblem for the entry. Rear and side
  // staves carry the same scroll carving as the parapet stones.
  if(i===0||i===4){
   const arch=(w:number,r:number,y:number):Pt[]=>[
    pt(-w,.586,r),pt(-w,1.126,r),pt(-w*.78,1.203+y,r),
    pt(0,1.291+y,r),pt(w*.78,1.203+y,r),pt(w,1.126,r),pt(w,.586,r)
   ]
   const outer=arch(.253,.946,.009),inside=arch(.216,.96,-.02)
   for(let j=1;j<outer.length;j++){
    masonry.quad(outer[j-1],outer[j],inside[j],inside[j-1],light,.64,1.16)
    metal.tri(inside[j-1],inside[j],pt(0,.922,.961),0x77320b,.42,.93,2.1)
   }
   metal.tri(inside[0],inside[6],pt(0,.922,.961),0x77320b,.5,.5,2.1)
   metal.line(outer,.022,shadow)
   metal.line(inside,.017,trim)
   lamp.line(arch(.192,.965,-.051),.009,0xffbf54,4)
   const emit=(points:number[][],width=.012)=>lamp.line(points.map(([x,y])=>pt(x,y,.98)),width,0xffe799,5)
   for(const s of [-1,1]){
    if(art==='lotus'){
     emit([[0,.751],[.117*s,.842],[.167*s,.988],[.073*s,.931],[0,.751]])
     emit([[0,1.121],[.063*s,.966],[0,.786]],.016)
    }else if(art==='ward'){
     emit([[0,.748],[.112*s,.872],[.148*s,1.012],[0,1.121]])
     emit([[0,.814],[.064*s,.903],[.052*s,.967],[0,.992]],.009)
    }else{
     emit([[0,1.139],[.039*s,.996],[.021*s,.856],[0,.815]])
     emit([[0,.833],[.135*s,.884]],.018)
    }
   }
   lamp.jewel(...pt(0,.708,.98),.043,.064,0xffe292)
  }else if(level>=2){
   const scroll=[[-.27,.782],[-.14,.775],[-.071,.796],[.036,.756],[.165,.798],[.214,.89],[.182,.951],[.111,.969],[.031,.925],[.006,.836]]
   const curl=[[-.251,.859],[-.199,.942],[-.109,.959],[-.097,1.022],[-.023,1.096],[.089,1.105],[.146,1.05],[.129,1.009],[.078,1.023]]
   for(const path of [scroll,curl]){
    masonry.line(path.map(([x,y])=>pt(x,y-.017,.89)),.032,dark,5)
    masonry.line(path.map(([x,y])=>pt(x,y,.906)),.024,light,5)
   }
  }
  // Radial tile courses curve in two directions. The entire tile gutter
  // is sculpted so its side profile is still scalloped in silhouette.
  const length=1.31+.047*level
  function roof(u:number,t:number,lift=0){
   const radius=.5+t*(length-.5)
   const h=1.487+.411*Math.max(0,1-t)**2.54+(.053+.031*level)*t*t*Math.abs(u)**2.82
   return pt(radius*slope*u,h+lift,radius)
  }
  const n=level===1?6:8
  for(let l=0;l<n;l++){
   const a=l*2/n-1,b=(l+1)*2/n-1,m=(a+b)/2,offset=.027
   for(let k=0;k<5;k++){
    const t=k/5,v=(k+1)/5
    const col=(k+l+i)%3===0?rib:glaze
    const bright=.92+.15*cos(2.32*l+3*i+k*.52)
    tile.quad(roof(a,t),roof(m,t,offset),roof(m,v,offset),roof(a,v),glaze,bright*.84,bright*1.12)
    tile.quad(roof(m,t,offset),roof(b,t),roof(b,v),roof(m,v,offset),glaze,.53,.73)
    tile.quad(roof(a,v),roof(m,v,offset),roof(m,v-.023,offset+.006),roof(a,v-.023,.003),col,.61,1.56)
    if(level>1)tile.quad(roof(m-.025,t,offset),roof(m+.018,t,offset),roof(m+.018,v,offset),roof(m-.025,v,offset),rib,.75,1.28)
   }
   tile.quad(roof(a,1,-.071),roof(b,1,-.071),roof(b,1),roof(a,1),glaze,.52,.83)
   tile.quad(roof(a,1,-.07),roof(a,.37,-.2),roof(b,.37,-.2),roof(b,1,-.07),wood,.98,.48)
   tile.rod(roof(m,.974,-.012),roof(m,1.015,-.012),.041,rib,.042,7)
   const A=roof(m,1.015,-.012)
   tile.jewel(...A,.037,.031,rib,6)
   metal.quad(roof(a,1,-.082),roof(b,1,-.082),roof(b,1,-.063),roof(a,1,-.063),trim,.54,1.68)
  }
  const ridge:Section[]=[]
  for(let k=0;k<=7;k++)ridge.push([...roof(1,k/7,.02),.043+.013*cos(k*.91),.059])
  const r=length/cos(half),tip=roof(1,1,.017)[1]
  ridge.push([...radial(r+.091,tip+.039),.069],[...radial(r+.144,tip+.108),.048],
             [...radial(r+.139,tip+.171),.038],[...radial(r+.098,tip+.197),.022],
             [...radial(r+.074,tip+.166),.001])
  metal.sweep(ridge,[cos(angle+half),0,-sin(angle+half)],trim,gleam,shadow)
  if(level===3){
   const middle=roof(0,.966,.039)
   metal.jewel(...middle,.059,.096,trim)
   metal.jewel(...roof(0,1.01,.038),.031,.051,thread)
  }
  if(level>=2){
   const pendant=(y:number)=>radial(r-.049,tip-y)
   metal.rod(pendant(.076),pendant(.203),.012,trim,.013,5)
   metal.jewel(...pendant(.215),.045,.06,gleam)
   metal.rod(pendant(.263),pendant(.41),.032,trim,.052,7)
   lamp.rod(pendant(.257),pendant(.394),.034,thread,.043,5)
  }
 }
 for(let i=0;i<8;i++)side(i)
 // Five independent treads, with narrow slabs overhanging their risers.
 for(let j=0;j<5;j++){
  const z=1.78-.193*j,y=.111*(j+1)
  const f=(x:number,h:number,d:number):Pt=>[x,h,z+d]
  const slab=(x:number,w:number,Y:number,H:number,b:number,d:number,col:number)=>{
   masonry.quad(f(x-w,Y,b),f(x+w,Y,b),f(x+w,H,b),f(x-w,H,b),col,.61,.91)
   masonry.quad(f(x-w,H,b),f(x+w,H,b),f(x+w,H,d),f(x-w,H,d),col,.99,1.15)
   for(const s of [-1,1])masonry.quad(f(x+s*w,Y,d),f(x+s*w,Y,b),f(x+s*w,H,b),f(x+s*w,H,d),col,.48,.76)
  }
  slab(0,.34,0,y-.031,.081,-.119,dark)
  slab(0,.351,y-.036,y,.104,-.124,j%2?0x9996a2:0xa59f98)
  for(const s of [-1,1])slab(s*.367,.043,0,y+.049,.069,-.138,light)
 }
 metal.drum(1.854,.585,.055,shadow,.611,16)
 metal.drum(1.909,.612,.044,trim,.577,16)
 metal.drum(1.953,.578,.047,shadow,.605,16)
 for(let k=0;k<8;k++){
  const a=k*sector
  metal.jewel(...polar(.605,1.895,a),.07,.1,trim)
  lamp.jewel(...polar(.643,1.898,a),.035,.054,thread)
 }
 const stonework=masonry.mesh(root,'Carved stair, cloud reliefs and buttresses',false,.061)
 if(stonework.material instanceof T.MeshStandardMaterial)stonework.material.roughness=.79
 const tiles=tile.mesh(root,'Curved glazed pan tiles and rafters',false,.22)
 if(tiles.material instanceof T.MeshStandardMaterial)tiles.material.roughness=.391
 metal.mesh(root,'Folded ridge caps and eave pendants',false,.58)
 lamp.mesh(root,'Backlit spirit door',true)
 return root
}
