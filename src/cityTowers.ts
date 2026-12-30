import * as T from 'three'
import {arc,brass,cos,edge,gold,ink,PI,sin,smooth,sprinkle,stationKit,type Kit,type Point} from './trainingStationKit'

const stone=0x989398,cap=0xbdb5a7,rock=0x595768,tile=0x115365,ridge=0x398490
const cedar=0x632f24,light=0xffd480,aqua=0x5feaff,ice=0xdfffff
const sides=[-1,1],step=PI/4
const ringPoint=(r:number,y:number,a:number):Point=>[r*sin(a),y,r*cos(a)]
type Animate=(t:number,boost:number,quiet:boolean)=>void

// Both plots share the stepped stone courses, but the foundation is already
// legible at rank zero by its plan, carved emblem and materials on the rim.
function foot(k:Kit,mana:boolean,rank:number){
 const {root,drum,box,rod}=k,n=mana?8:48
 drum(root,rock,.073,3.59,.146,3.59,n)
 drum(root,stone,.18,3.56,.08,3.48,n)
 drum(root,ink,.246,3.31,.081,3.26,n)
 drum(root,cap,.332,3.29,.107,3.23,n)
 drum(root,stone,.441,3.08,.123,3.02,n)
 const count=mana?8:24
 for(let j=0;j<count;j++){
  const a=j*arc/count
  const z=mana?2.98:3.19
  box(root,rock,0,.327,z,.037,.13,.227,a)
  box(root,mana?tile:brass,0,.292,z-.021,mana?2.43:.839,.042,.073,a)
 }
 for(let j=0;j<4;j++){
  const y=.13+j*.125
  box(root,j%2?cap:stone,0,y/2,3.38-.159*j,1.17,y,.16)
  box(root,brass,0,y-.037,3.466-.159*j,1.134,.024,.024)
 }
 if(rank)return
 // Unlit carved-stone floor, split blocks, tied timber in two places.
 for(let j=0;j<8;j++){
  const a=step*j
  box(root,0x766f75,0,.503,1.97,.021,.004,1.56,a)
  for(const r of [2.56,2.7]){
   if(mana)box(root,r>2.6?ink:ridge,0,.51,r,r*.832,.016,.061,a)
   else if(!j)k.rim(root,gold,.513,r,.025)
  }
 }
 for(const s of sides){
  const a=s*1.517
  for(let j=-1;j<=1;j++){
   box(root,j===0?brass:0xaa7749,j*.194,.591,2.69,.18,.162,1.32,a)
   box(root,0xa37753,j*.194,.753,2.69,.18,.151,1.185,a)
   if(j)box(root,0xe9c386,0,.676,2.69+j*.34,.617,.342,.059,a)
  }
  for(let j=0;j<3;j++){
   const x=j%2?.091:0,y=.609+.204*j
   box(root,j===2?cap:stone,x,y,2.303,.599,.203,.429,a+.731*s)
  }
 }
 if(mana){
  // A lotus inlaid as seven turquoise cut-stone leaves.
  for(let j=-3;j<=3;j++){
   const a=j*.434,h=2.25-Math.abs(j)*.223
   const p=(u:number,v:number):Point=>[u*cos(a)+v*sin(a),.515,1.05+u*sin(a)-v*cos(a)]
   for(const s of sides){
    const line=[p(0,.077),p(s*.21,.39*h),p(s*.203,.67*h),p(0,h)]
    k.curve(root,0x22576b,line,.052,false,0,8)
    k.curve(root,aqua,line.map(([x,y,z])=>[x,y+.036,z]),.021,true,0,8)
   }
   rod(root,ridge,p(0,.15),p(0,h*.8),.055,.004)
  }
 }else dial(k,2.435,.519,true)
}

function dial(k:Kit,r:number,y:number,hands:boolean){
 const {root,box,rim,drum}=k
 rim(root,brass,y,r,.036)
 rim(root,gold,y+.016,r*.801,.02)
 for(let j=0;j<60;j++){
  const a=j*arc/60
  if(j%5)box(root,brass,0,y,r*.93,.04,.036,.13,a)
  else{
   box(root,ink,0,y,r*.896,.162,.046,.34,a)
   for(const s of sides)box(root,gold,s*.081,y+.019,r*.896,.025,.035,.375,a)
  }
 }
 if(hands){
  for(const a of [.77,2.93]){
   const l=a<1?1.77:1.29
   box(root,brass,0,y+.017,l/2,.111,.03,l,a)
   box(root,edge,0,y+.036,l/2,.049,.022,l,a)
  }
  drum(root,gold,y+.032,.302,.046,.242,24)
  drum(root,ink,y+.057,.215,.046,.212,24)
 }
}

function lamps(k:Kit,r:number,base:number,n:number){
 for(let j=0;j<n;j++){
  const a=(j+.5)*arc/n
  for(const [h,w,c,t,extent] of [
   [0,.164,rock,.127,.126],[.126,.087,brass,.068,.064],[.188,.129,gold,.105,.043],
   [.473,.18,ink,.069,.092],[.54,.079,gold,.007,.143]
  ]){
   k.rod(k.root,c,[0,base+h,r],[0,base+h+extent,r],w,t,false,a,8)
  }
  k.rod(k.root,light,[0,base+.229,r],[0,base+.485,r],.101,.11,true,a)
 }
}

// One continuous indexed ceramic roof surface for each storey. The corners
// curve upwards faster than the tile ridges as they reach the bronze eave.
function roof(k:Kit,y:number,outer:number,inner:number,rise:number){
 const {root,put,rod,curve}=k
 const count=8*30,rows=6,pos:number[]=[],faces:number[]=[]
 const pt=(i:number,v:number):Point=>{
  const a=(i/30-.5)*step,u=(i%30)/15-1
  const r=(inner+(outer-inner)*v)/cos(u*step/2)
  return ringPoint(r,y+rise*(1-v)**2+.245*u**6*v**2+.024*cos(i*PI),a)
 }
 for(let j=0;j<=rows;j++){
  for(let i=0;i<=count;i++){
   pos.push(...pt(i,j/rows))
   if(j&&i){
    const p=j*(count+1)+i,q=p-count-1
    faces.push(q-1,p-1,p,p,q,q-1)
   }
  }
 }
 const mesh=new T.BufferGeometry()
 mesh.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 mesh.setIndex(faces);mesh.computeVertexNormals()
 put(root,mesh,tile)
 for(let j=0;j<8;j++){
  const a=(j-.5)*step
  const peak=outer/cos(step/2)
  const line=[0,.26,.5,.8,1].map(v=>pt(j*30,v))
  line.push(ringPoint(peak+.092,y+.437,a))
  curve(root,gold,line,.059,false,0,11)
  rod(root,edge,line[4],line[5],.062,.015)
  curve(root,gold,[0,3,7,15,23,27,30].map(i=>pt(j*30+i,1)),.04,false,0,12)
  for(let i=0;i<30;i+=2){
   const p=pt(j*30+i,1),q=pt(j*30+i,.5)
   rod(root,ridge,q,p,.018,.022,false,0,4)
  }
 }
 k.drum(root,cedar,y-.064,outer*1.075,.082,outer*1.082,8)
 k.drum(root,brass,y-.116,outer*1.02,.052,outer*1.066,8)
}

function storey(k:Kit,floor:number,r:number,h:number,last:boolean){
 const {drum,root,box,rod}=k
 const z=r*cos(step/2),half=r*sin(step/2)
 drum(root,ink,floor+h/2,r,h,r,8)
 for(const dy of [.011,h-.064]){
  drum(root,brass,floor+dy,r+.114,.104,r+.115,8)
  drum(root,gold,floor+dy+.043,r+.145,.035,r+.145,8)
 }
 for(let i=0;i<8;i++){
  const a=i*step,b=a+step*.5
  rod(root,cedar,[0,floor,r],[0,floor+h,r],.105,.094,false,b)
  for(const off of [.09,h-.17])rod(root,gold,[0,floor+off,r],[0,floor+off+.091,r],.122,.125,false,b)
  box(root,tile,0,floor+h*.48,z,.93*half*2,h*.741,.05,a)
  const cy=floor+h*.49,d=h*.30
  box(root,brass,0,cy,z+.043,d*1.38,d*1.38,.042,a,PI/4)
  box(root,edge,0,cy,z+.071,d*1.21,d*1.21,.024,a,PI/4)
  box(root,ridge,0,cy,z+.094,d,d,.028,a,PI/4,true)
  box(root,aqua,0,cy,z+.117,d*.69,d*.69,.016,a,PI/4,true)
  for(const s of sides){
   box(root,light,s*half*.733,cy,z+.06,.082,h*.57,.029,a,0,true)
   for(const m of [-1,0,1])box(root,brass,s*half*.733,cy+m*h*.18,z+.079,.102,.038,.034,a)
   box(root,gold,s*half*.913,cy,z+.031,.04,h*.79,.067,a)
  }
 }
 roof(k,floor+h+.091,r*1.26,last?.166:r*.618,last?.707:.397)
}

function pagoda(k:Kit,n:number):Animate{
 const {root,drum,box,rod,group,put}=k
 drum(root,ink,.526,2.95,.048,2.94,8)
 drum(root,0x166b82,.555,2.902,.021,2.90,8)
 for(let i=0;i<8;i++){
  const a=i*step
  box(root,rock,0,.55,2.77,2.27,.192,.208,a)
  box(root,gold,0,.65,2.79,2.291,.039,.095,a)
  box(root,edge,0,.58,2.881,.239,.094,.03,a)
 }
 lamps(k,2.969,.604,8)
 drum(root,brass,.604,1.661,.138,1.48,8)
 for(let i=0;i<5;i++){
  box(root,stone,0,.594,1.51+i*.296,.931,.148,.294)
  for(const s of sides)box(root,gold,s*.44,.686,1.51+i*.296,.052,.058,.294)
 }
 let floor=.69
 for(let i=0;i<n;i++){
  const h=1.13-i*.112
  storey(k,floor,1.347-i*.218,h,i===n-1)
  floor+=h+.487
 }
 drum(root,gold,floor+.32,.261,.189,.197,8)
 drum(root,brass,floor+.452,.146,.134,.079,8)
 if(n<3)rod(root,edge,[0,floor+.47,0],[0,floor+1.081,0],.091,.004)
 const strands=n>1?4:0
 const ripples=group('Waterfall ripples')
 for(let i=0;i<strands;i++){
  const a=(i+.5)*PI*.5
  box(root,brass,0,1.844,1.728,.433,.097,.413,a)
  const waterfall=[[0,1.896,1.727],[0,1.831,2.095],[0,1.493,2.234],[0,.601,2.372]] as Point[]
  for(let j=-3;j<=3;j++){
   k.curve(root,j%3===0?ice:0x46c3fb,waterfall.map(([x,y,z])=>[x+j*.05,y,z+.02*cos(j*2)]),.034,true,a,9)
  }
  for(const r of [.221,.355]){
   put(ripples,new T.TorusGeometry(r,.014,4,24).rotateX(PI/2).translate(0,.575,2.352),ice,true,a)
  }
 }
 const crystal=group('Floating spirit crystal',0,floor+1.208,0)
 if(n===3){
  // Separate crown and pavilion facets keep the airborne shard crisp from
  // all angles. Hard bright facet edges frame a darker luminous interior.
  for(const s of sides){
   const height=s===1?.383:.67
   const shell=new T.ConeGeometry(.348,height,6,1,true)
   if(s<0)shell.rotateX(PI)
   put(crystal,shell.translate(0,s*height/2,0),s>0?0x9cffff:0x10a9ec,true)
   for(let i=0;i<6;i++){
    const q=ringPoint(.348,0,i*PI/3)
    rod(crystal,ice,q,[0,s*height,0],.019,.01,true)
    if(s>0)rod(crystal,ice,q,ringPoint(.348,0,(i+1)*PI/3),.014,.014,true)
   }
  }
  for(let i=0;i<2;i++){
   put(crystal,new T.TorusGeometry(.93-.187*i,.014,4,48).rotateX(PI/2+.119*(i?1:-1)).translate(0,-.173*i,0),aqua,true)
  }
 }
 const tint=k.halo(root,0x3bdfff,0,floor+(n===3?1.21:.491),.235,n===3?2.61:1)
 const spray=sprinkle(k,'Cascading water',78)
 return (t,boost,quiet)=>{
  crystal.position.y=floor+1.208+.079*sin(1.75*t)+.11*boost
  crystal.rotation.y=.46*t
  tint.material.opacity=.63+.1*sin(3*t)+.26*boost
  ripples.position.y=.009*sin(t*3)
  let count=0
  if(!quiet){
   for(let i=0;i<strands;i++){
    const a=(i+.5)*PI*.5
    for(let j=0;j<11;j++){
     const f=(j*.721+t*1.48)%1
     const r=2.27+.26*f+.161*sin(j*6.7+t),q=a+.078*cos(j*2)
     spray.point(count++,j%3?aqua:ice,r*sin(q),.622+.35*f*(1-f)+.067*sin(j)**2,r*cos(q),.022*(1-f),.058*(1-f))
    }
   }
   for(let i=0;i<32;i++){
    const f=(t*.42+i*.381)%1,a=t*.54+i*2.4
    const r=2.349-.44*f+boost*.23
    const size=(.016+.035*boost)*sin(f*PI)
    spray.point(count++,i%3?aqua:ice,r*sin(a),.57+f*(.55+boost*(floor-.267)),r*cos(a),size,size*1.8)
   }
  }
  spray.show(count)
 }
}

function observatory(k:Kit,n:number):Animate{
 const {root,group,box,rod,drum,rim,put}=k
 dial(k,2.861,.522,false)
 drum(root,ink,.542,1.67,.083,1.564,32)
 drum(root,gold,.619,1.561,.093,1.48,32)
 drum(root,0x713619,.735,.924,.158,.71,16)
 drum(root,edge,.834,.726,.06,.747,16)
 drum(root,ink,1.049,.578,.393,.34,16)
 drum(root,gold,1.291,.369,.117,.419,16)
 rim(root,edge,1.334,.446,.044)
 lamps(k,3.018,.438,8)
 // Open front approach, high galleries behind the clockwork. The broad
 // ring is supported only by the rear colonnade so the dial stays clear.
 const radius=2.69
 for(let j=1;j<=11;j++){
  const a=j*PI/6
  const tall=n>1&&j>=3&&j<=9&&(n===3||j%2===1)
  const y=tall?(n===3?2.783:2.11):1.01
  rod(root,brass,[0,.49,radius],[0,y,radius],.108,.089,false,a)
  if(tall)rod(root,cedar,[0,.86,radius],[0,y-.217,radius],.144,.122,false,a,12)
  for(const h of [.514,y-.104]){
   rod(root,rock,[0,h,radius],[0,h+.137,radius],tall?.212:.146,tall?.174:.119,false,a)
   rod(root,gold,[0,h+.116,radius],[0,h+.152,radius],tall?.184:.131,tall?.191:.13,false,a)
  }
  if(!tall)k.orb(root,edge,0,y+.117,radius,.087,false,a)
 }
 const segment=(y:number,r:number,thickness:number,c:number,start:number,end:number)=>{
  put(root,new T.TorusGeometry(r,thickness,6,52,end-start).rotateX(-PI/2).rotateY(start-PI/2).translate(0,y,0),c)
 }
 for(const y of [.633,.994])segment(y,radius,.052,gold,PI/6,PI*11/6)
 if(n>1){
  const y=n===3?2.81:2.14
  segment(y,radius,.145,brass,PI*.451,PI*1.549)
  segment(y+.116,radius,.052,gold,PI*.448,PI*1.552)
  segment(y-.014,radius+.139,.035,edge,PI*.455,PI*1.545)
 }
 const rad=[0,.954,1.375,1.896][n],h=1.328+rad
 const axis=group('Astronomical clock',0,h,0)
 axis.rotation.x=-.192
 put(axis,new T.TorusGeometry(rad,.118,8,72),brass)
 for(const d of sides)put(axis,new T.TorusGeometry(rad+d*.103,.034,5,72).translate(0,0,.065),gold)
 for(let i=0;i<48;i++){
  const a=i*arc/48
  box(axis,edge,rad*cos(a),rad*sin(a),.126,i%4?.084:.171,i%4?.023:.046,.033,0,a)
  if(i%4===0)box(axis,light,rad*cos(a),rad*sin(a),.146,.069,.069,.014,0,a+PI/4,true)
 }
 // Three independently precessing bronze orbits, lit beads and an eight-ray star.
 const orbits=Array.from({length:n},(_,i)=>{
  const ring=group('Orbital band '+(i+1),0,h,0)
  const r=rad*(.717+i*.153)
  put(ring,new T.TorusGeometry(r,.049,6,64),gold)
  for(const s of sides){
   k.orb(ring,edge,r*s,0,0,.094)
   k.orb(ring,s<0?light:0xff9b49,0,r*s,0,.072)
  }
  return ring
 })
 const star=group('Polar star',0,h,0)
 const size=n===3?.59:n===2?.391:.231
 put(star,new T.OctahedronGeometry(size*.46),light,true)
 for(let i=0;i<8;i++){
  const a=i*PI/4,l=i%2?size*.65:size
  rod(star,i%2?gold:0xffc556,[0,0,0],[l*cos(a),l*sin(a),0],size*.252,.003,true,0,4)
 }
 const flash=k.halo(star,0xff9127,0,0,.059,2*rad)
 const comet=sprinkle(k,'Stardust',27)
 return (t,boost,quiet)=>{
  star.rotation.z=boost*PI*.75+t*.092
  star.scale.setScalar(1+.082*sin(2*t)+boost*.26)
  flash.material.opacity=.53+.17*sin(2*t)+boost*.25
  for(let i=0;i<n;i++){
   const sign=i%2?1:-1
   orbits[i].rotation.set(1.304-.391*i+sin(t*.486+i)*.219,.359*i,sign*(.471+t*.27+boost*1.344),'ZXY')
  }
  if(quiet){comet.show(0);return}
  for(let i=0;i<27;i++){
   const a=t*1.15+i*2.4,q=(.611+.214*sin(i))*rad,w=.019+.017*sin(i+t)
   comet.point(i,i%2?light:edge,q*cos(a),h+.61*q*sin(a*2),q*sin(a),w*(1+boost),w*(1+2*boost))
  }
  comet.show(27)
 }
}

export function cityTower(key:'mana'|'haste',rank:number){
 const k=stationKit(),{root}=k,mana=key==='mana'
 root.name=(mana?'Spirit pagoda ':'Sky observatory ')+rank
 foot(k,mana,rank)
 const animate=!rank?undefined:mana?pagoda(k,rank):observatory(k,rank)
 k.bake()
 function pose(time:number,demo:number,success:number,quiet:boolean){
  if(!animate)return
  const p=success>=0?success:demo
  const boost=quiet||p<0?0:smooth(p,.027,.37)*(1-smooth(p,.6,.972))
  animate(quiet?0:time,boost,quiet)
 }
 pose(0,-1,-1,false)
 return {root,pose,dispose:k.dispose}
}
