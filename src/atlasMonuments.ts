import * as T from 'three'
import {Surface} from './gateCitadel'
import {craft,gem,line,ring,sides,tau,type Shop,type Point} from './cityHallsKit'

const {cos,sin,abs,PI}=Math
const gold=0xf3b75c,ivory=0xffefc8,sun=0xffcc69,red=0xb42316,wood=0x5a1d16,slate=0x758191
const crimson=[red,0x283755,gold,0xffbe56] as const
const jade=[0x943825,0x138582,0xffc165,0x9bffff] as const
const celestial=[ivory,0x397fa0,0xffc157,0xfff0aa] as const
const shadow=[0x492041,0x552a6d,0xb1e1ba,0x59ffe5] as const
type Palette=readonly [number,number,number,number]

// A gently sagging hip roof. All four curved edges share the same corner profile.
function roof(k:Shop,x:number,y:number,z:number,w:number,d:number,h:number,p:Palette){
 const {masonry:m,brass:b}=k
 const n=w>.7?14:8
 for(const s of sides)for(const side of [false,true]){
  function at(i:number,j:number):Point{
   const u=i*2/n-1,v=j/4
   const a=(w*(.16+.84*v)+Math.max(w-d,0)*.62*(1-v))*(side?1:u)
   const c=d*(.16+.84*v)*(side?u:1)
   return [x+a*s,y+h*((1-v)**2+.42*u**6*v**2),z+c*s]
  }
  for(let i=0;i<n;i++){
   for(let j=0;j<4;j++){
    m.quad(at(i,j),at(i+1,j),at(i+1,j+1),at(i,j+1),p[1],(.86+.25*(i%2))*(1-j*.07))
    if(i>0)m.rod(at(i,j),at(i,j+1),h*.036,p[1],h*.043,4)
   }
   const a=at(i,4),c=at(i+1,4)
   b.rod(a,c,h*.054,p[2],h*.054,5)
   m.quad(a,c,[c[0],c[1]-.08*h,c[2]],[a[0],a[1]-.08*h,a[2]],wood)
  }
  const idx=side?0:n,corner=at(idx,4)
  line(b,[at(idx,0),at(idx,1),at(idx,2),at(idx,3),corner,
   [corner[0]+s*.07*h,corner[1]+.24*h,corner[2]+(side?-s:s)*.07*h]],h*.065,p[2],.002)
 }
 const crest=w*.16+Math.max(w-d,0)*.62
 b.block(x,y+h,z,crest*2.3,.1*h,d*.34,p[2])
 for(const s of sides)gem(b,x+crest*s,y+h*1.07,z,.09*h,.19*h,p[2])
}

function tier(k:Shop,x:number,y:number,z:number,w:number,d:number,h:number,p:Palette){
 const {masonry:m,brass:b,lit:l}=k
 const a=w*.70,c=d*.69
 m.block(x,y+h/2,z,2*a,h,2*c,p[0])
 b.block(x,y+.05*h,z,2.12*a,.075*h,c*2.14,p[2])
 for(const s of sides){
  for(const t of sides){
   const xx=x+s*a,zz=z+t*c
   m.rod([xx,y,zz],[xx,y+h,zz],.105*h,p[0],.085*h,6)
   for(const v of [.13,.82])b.block(xx,y+v*h,zz,.22*h,.06*h,.22*h,p[2])
   l.block(x+s*a*.4,y+.48*h,zz,.54*a,h*.54,.012,p[3])
   m.block(x+s*a*.4,y+.48*h,zz+t*.01,.055*a,h*.58,.024,wood)
   l.block(xx,y+.48*h,z+t*.4*c,.012,h*.54,.55*c,p[3])
   m.block(xx+s*.01,y+.48*h,z+t*.4*c,.024,h*.58,c*.06,wood)
  }
  m.block(x,y+h*.61,z+s*(c+.01),a*2,h*.052,.028,wood)
  m.block(x+s*(a+.01),y+h*.61,z,.028,h*.055,c*2,wood)
 }
 m.block(x,y+.93*h,z,a*2.36,h*.18,c*2.4,wood)
 b.block(x,y+h,z,a*2.4,h*.048,c*2.45,p[2])
 roof(k,x,y+h,z,w,d,d*.54,p)
}

// Staggered stone faces over a darker mortar core. Only the outer face and the
// bevel along the top of each stone need geometry at the map camera angles.
function stoneCourses(m:Surface,x:number,y:number,z:number,w:number,h:number,cols:number,rows:number,side=0){
 const point=(u:number,v:number,out:number):Point=>side?[x+out*side,y+v,z-u*side]:[x+u,y+v,z+out]
 for(let row=0;row<rows;row++){
  const offset=(row%2)*.5
  for(let col=0;col<cols+offset;col++){
   const lo=w*(Math.max(0,col-offset)/cols-.5)+.005
   const hi=w*(Math.min(cols,col+1-offset)/cols-.5)-.005
   const bottom=h*row/rows+.005,top=h*(row+1)/rows-.005
   const shade=.8+.234*sin(17*col+row*3.85+x)
   const a=point(lo,top-.016,.014),b=point(hi,top-.016,.014)
   m.quad(point(lo,bottom,.014),point(hi,bottom,.014),b,a,0x9298a0,shade)
   m.quad(a,b,point(hi,top,0),point(lo,top,0),0xc0b9ac,shade)
  }
 }
}

// Main portal with bracketed parapets, gilded double doors, stair and votive lamps.
function arch(k:Shop,p:Palette,z:number,base:number){
 const {masonry:m,brass:b,lit:l}=k
 const stone=p===celestial?0xe1d7c6:slate
 for(let i=0;i<5;i++)m.block(0,base+i*.059,z+.99-i*.116,.93,.13,.155,stone,.79+.055*i)
 m.block(0,base+.64,z,1.81,.93,.84,p===celestial?stone:0x41414a)
 m.block(0,base+.11,z,1.92,.26,1.01,stone,.8)
 m.block(0,base+.73,z+.436,.83,.88,.04,0x270f25)
 const y=base+.32
 for(const s of sides){
  m.block(.175*s,y+.34,z+.47,.336,.69,.04,p[0])
  b.block(.398*s,y+.385,z+.48,.076,.815,.085,p[2])
  b.block(.156*s,y+.35,z+.51,.056,.105,.035,gold)
  if(p!==celestial){
   stoneCourses(m,.68*s,base+.241,z+.42,.445,.805,2,5)
   stoneCourses(m,.905*s,base+.241,z,.84,.805,3,5,s)
   // Flared corner piers, capped plinth, timber brackets and bronze ties.
   const x=s*.928
   m.block(x,base+.624,z,.118,.86,.915,0xa3a092)
   m.block(s*.712,base+.144,z,.538,.227,1.05,0x646472)
   m.block(s*.712,base+.271,z,.56,.065,1.091,0xaba69d)
   m.block(s*.712,base+1.028,z,.558,.066,1.038,0xae9f87)
   for(const h of [.327,.963])b.block(x,base+h,z,.151,.047,.959,p[2])
   for(const j of [.508,.695,.88])m.block(j*s,base+1.06,z+.555,.099,.109,.204,wood)
   b.block(.398*s,base+.326,z+.493,.119,.092,.128,p[2])
   b.block(.398*s,base+.973,z+.493,.127,.091,.128,p[2])
  }
  for(let i=0;i<4;i++){
   if(p===celestial)m.block(.687*s,base+.353+i*.216,z+.431,.432,.207,.05,stone,.71+.22*sin(i*4))
   for(let j=0;j<3;j++)b.block((.073+.098*j)*s,y+.1+.17*i,z+.493,.026,.026,.015,p[2])
  }
  b.rod([s*.69,base+1.16,z+.6],[s*.69,base+.86,z+.6],.014,p[2])
  gem(l,s*.69,base+.835,z+.6,.081,.117,sun)
  gem(b,s*.69,base+.716,z+.6,.034,.06,gold)
 }
 b.block(0,base+1.044,z+.455,1.01,.065,.105,p[2])
 m.block(0,base+1.125,z,2.04,.128,1.29,p[0])
 b.block(0,base+1.18,z,2.1,.055,1.32,p[2])
 tier(k,0,base+1.21,z,1.12,.774,.457,p)
}

// Tilted strata with facets unique to each band, for karst, floating and basalt cliffs.
function crag(m:Surface,x:number,y:number,z:number,r:number,h:number,colors:number[],seed:number,tip=0,lean=0){
 const n=10
 function point(i:number,j:number):Point{
  const t=j/5,a=i*tau/n+seed
  const width=r*(1-t*(1-tip))*(.94+.105*sin(i*17+seed)+.09*cos(j*3+seed))
  return [x+width*cos(a)+t*lean,y+h*(t+.037*sin(i*11+seed+j)),z+width*sin(a)]
 }
 for(let i=0;i<n;i++)for(let j=0;j<5;j++){
  const a=point(i,j),b=point((i+1)%n,j),c=point((i+1)%n,j+1),d=point(i,j+1)
  const color=colors[Math.min(j,colors.length-1)]
  m.quad(a,b,c,a,color,.85+.19*sin(seed+i*2+j))
  m.quad(a,c,d,a,color,.83+.235*cos(seed+i*3-j))
  if(j===4&&tip)m.quad(d,c,[x+lean,y+h,z],d,color,1.1)
 }
}

function mountain(k:Shop){
 const {masonry:m,brass:b,lit:l}=k
 const stone=[0x39405b,0x5a6071,0x787b87,0x838899,0xb4b7bb]
 for(const s of sides){
  crag(m,s*1.26,-.15,-.69,.67,s<0?3.25:2.95,stone,s*31,.15,s*.17)
  crag(m,s*1.69,-.07,-.27,.43,2.19,stone,s*17,.15,-s*.11)
  crag(m,s*.81,-.07,-1.13,.52,2.46,stone,s*37,.105,s*.08)
  for(let j=0;j<6;j++){
   const x=s*(1.015+j*.163),z=.66-.5*(j/5)**2
   m.block(x,.44,z,.165,.88,.36,0x464554)
   stoneCourses(m,x,.134,z+.18,.162,.681,1,4)
   stoneCourses(m,x+s*.0825,.134,z,.36,.681,2,4,s)
   m.block(x,.074,z,.173,.148,.442,0x737580)
   m.block(x,.158,z,.174,.046,.465,0xbdb39e)
   m.block(x,.847,z,.174,.082,.401,0xbdb39e)
   m.block(x,.91,z,.176,.085,.42,wood)
   if(j%2===0)m.block(x,.992,z,.151,.142,.36,red)
  }
  tier(k,1.52*s,.959,.31,.475,.44,.372,crimson)
  for(let i=0;i<3;i++){
   const x=s*(1.10+i*.26),z=-.42+i*.38,y=1.98-i*.21
   b.rod([x,.88,z],[x,y,z],.02,gold)
   m.quad([x,y-.06,z],[x+s*.247,y-.104,z+.125],[x+s*.19,y-.58,z+.18],[x,y-.427,z],red)
  }
 }
 arch(k,crimson,.548,0)
 tier(k,0,2.068,.548,.815,.571,.357,crimson)
 // Ceremonial blade, with bevels, central illuminated fuller and winged guard.
 crag(m,0,-.05,-.561,.866,1.594,stone,5,.44)
 b.rod([0,1.32,-.44],[0,2.6,-.44],.134,gold,.108,10)
 for(let i=0;i<8;i++){
  const y=1.51+i*.126
  m.rod([0,y,-.44],[0,y+.091,-.44],.139,red,.139,10)
 }
 for(const s of sides){
  const edge:Point=[.218*s,3.53,-.44],base:Point=[.158*s,2.469,-.44]
  for(const f of sides){
   const rib:Point=[0,3.59,-.44+f*.115],heel:Point=[0,2.469,-.44+f*.073]
   b.quad(base,edge,rib,heel,s*f>0?0x9eced9:0xecfffe)
   b.quad(edge,[0,4.18,-.44],rib,edge,ivory)
  }
  line(b,[[0,2.471,-.44],[s*.35,2.65,-.44],[s*.623,2.584,-.44],[s*.722,2.815,-.44]],.087,gold,.002)
  line(l,[[0,2.691,-.30],[s*.098,2.901,-.30],[0,3.12,-.30],[0,3.8,-.366]],.021,0x69ffff,.001)
 }
 gem(b,0,2.614,-.32,.159,.279,gold)
 gem(l,0,2.614,-.185,.088,.141,0x62fff8)
 k.halo(0,3.62,-.312,.87,0x7ce6ff)
}

function port(k:Shop){
 const {masonry:m,brass:b,lit:l}=k
 arch(k,jade,-.216,0)
 tier(k,0,2.07,-.216,.937,.644,.386,jade)
 tier(k,0,2.817,-.216,.706,.49,.303,jade)
 gem(b,0,3.61,-.216,.09,.35,gold)
 gem(l,0,3.919,-.216,.061,.086,0x8cffff)
 for(const s of sides){
  const x=s*1.394
  m.block(x,.319,.18,.763,.663,.769,0x3b414e)
  stoneCourses(m,x,.122,.5645,.757,.509,3,4)
  for(const side of sides){
   stoneCourses(m,x+side*.3815,.122,.18,.766,.509,3,4,side)
   m.block(x+side*.351,.377,.543,.081,.547,.094,0xb7ac95)
   // Recessed arrow slits, stone lintels and brass footings.
   const xx=x+side*.142
   m.block(xx,.417,.587,.085,.215,.023,0x262536)
   l.block(xx,.421,.602,.026,.15,.009,0xffbb53)
   for(const y of [.3,.545])m.block(xx,y,.598,.132,.036,.056,0xc5b59f)
   b.block(x+side*.351,.178,.541,.108,.044,.137,gold)
  }
  m.block(x,.026,.18,.86,.148,.873,0x5a5964)
  m.block(x,.112,.18,.832,.056,.848,0xb5a98f)
  m.block(x,.648,.18,.814,.056,.844,0xa69d89)
  m.block(x,.708,.18,.863,.075,.887,ivory)
  b.block(x,.754,.18,.875,.026,.894,gold)
  tier(k,x,.765,.18,.59,.56,.582,jade)
  tier(k,x,1.644,.18,.464,.454,.369,jade)
  gem(b,x,2.369,.18,.083,.255,gold)
  gem(l,x,2.596,.18,.045,.07,0x89ffff)
  // Quays with lap-planked decking, crossed braces and rows of mooring posts.
  for(let j=0;j<2;j++){
   const cx=(j?1.238:.763)*s
   m.rod([cx,.175,.41],[cx,.175,1.826],.083,wood)
   for(let i=0;i<4;i++){
    const z=.601+i*.392
    m.rod([cx,-.72,z],[cx,.441,z],.058,wood)
    b.rod([cx,.395,z],[cx,.493,z],.063,gold,.043)
    if(i<3)m.rod([cx,.057,z],[cx,.23,z+.375],.038,wood)
   }
  }
  for(let i=0;i<11;i++)m.block(s,.266,.594+.115*i,.595,.079,.109,0xac6639,.76+.26*cos(i*11))
  m.block(s*.695,.245,.651,.478,.1,.397,0xab6940)
  for(let i=0;i<3;i++){
   const xx=s*(1.058+i*.251),z=-.951+i*.086
   m.rod([xx,0,z],[xx,2.252,z],.028,wood)
   b.rod([xx,2.24,z],[xx,2.394,z],.045,gold,.001)
   m.quad([xx,2.215,z],[xx+s*.285,2.185,z],[xx+s*.386,1.815,z+.134],[xx,1.708,z],0x16969a)
   line(b,[[xx,2.22,z],[xx+s*.285,2.187,z],[xx+s*.386,1.815,z+.134]],.017,gold)
  }
 }
 k.halo(0,3.935,-.216,.72,0x7fffff)
}

function grove(k:Shop){
 const {masonry:m,brass:b,lit:l}=k
 const trunk=0x492541
 const leaves=[0xb167d4,0x7d429d,0x7136ab,0x356567,0x39987c,0x9763bf]
 // Faceted boughs ornamented with clusters of smaller leaves and trailing wisteria.
 function crown(x:number,y:number,z:number,w:number,seed:number){
  for(let j=0;j<9;j++){
   const a=seed+j*2.4,f=Math.sqrt(j/9)
   const cx=x+w*f*cos(a),cy=y+w*(.13+cos(j*29)*.09-.22*f),cz=z+w*f*sin(a)
   const r=(.39+.12*cos(j*15+seed))*w,col=leaves[(seed+j)%leaves.length]
   const pt=(i:number,t:number):Point=>[cx+r*cos(i*tau/7)*(1-abs(t)*.34),cy+r*t*.58,cz+r*sin(i*tau/7)*(1-abs(t)*.34)]
   for(let i=0;i<7;i++){
    for(const side of sides){
     m.quad(pt(i,0),pt(i+1,0),pt(i+1,side),pt(i,side),col,.92+side*.21)
     m.quad(pt(i,side),pt(i+1,side),[cx,cy+r*side*.87,cz],pt(i,side),col,1+side*.33)
    }
    const u=i*tau/7
    m.quad(pt(i,0),pt(i,1),[cx+r*1.31*cos(u+.224),cy+r*.42,cz+r*1.31*sin(u+.224)],pt(i+1,0),col,1.47)
   }
   if(j%3===1){
    const end:Point=[cx+.06,cy-.72*w,cz+.094]
    line(m,[[cx,cy,cz],[cx-.062,cy-.38*w,cz],end],.021,0x3d6861,.009)
    gem(l,...end,.032,.09,0x9dfff7)
   }
  }
 }
 for(let i=0;i<10;i++){
  const a=i*tau/10
  const root:Point=[cos(a)*.95,.227,sin(a)*.98-.22]
  m.rod([-.127,.979,-.35],root,.219,trunk,.152,8)
  m.rod(root,[cos(a)*1.612,.012,sin(a)*1.442-.197],.152,trunk,.005)
 }
 for(let i=0;i<5;i++){
  const path=(j:number):Point=>[.239*cos(i*1.256+j*.726)+.144*sin(j),j*.426,-.28+.229*sin(i*1.256+j*.726)]
  for(let j=0;j<7;j++)m.rod(path(j),path(j+1),.292-j*.027,i%2?0x754056:trunk,.276-j*.027,8)
 }
 for(let i=0;i<13;i++){
  const a=i*2.4,r=1.484-i*.085,h=1.989+i*.151
  const mid:Point=[r*.597*cos(a+.244),h-.34,r*.611*sin(a+.244)-.24]
  const end:Point=[r*cos(a),h,r*sin(a)-.203]
  m.rod([0,h-.813,-.28],mid,.145,trunk,.099,7)
  m.rod(mid,end,.102,0x743353,.029,6)
  crown(...end,.519+.093*sin(i*8),i)
 }
 // The portal sits in front of the tree roots, framed by two votive pavilions.
 for(const s of sides){
  const x=s*.934
  m.block(x,.235,.887,.52,.47,.594,slate)
  tier(k,x,.473,.887,.458,.391,.489,shadow)
  gem(b,x,1.232,.887,.065,.167,gold)
 }
 for(let i=0;i<5;i++)m.block(0,.038+i*.068,1.862-.178*i,1.19,.107,.315,slate,i*.06+.68)
 ring(b,0,.998,1.172,.651,.089,0x93bfa0,PI/2)
 ring(l,0,.998,1.172,.548,.023,0x75fff2,PI/2)
 for(let i=0;i<32;i++){
  const p=(j:number,r:number):Point=>[cos(j*tau/32)*r,.998+sin(j*tau/32)*r,1.163]
  l.quad(p(i,.55),p(i+1,.55),p(i+1,.372),p(i,.372),0x456bbe,.67+.22*sin(i*33))
  l.quad(p(i,.372),p(i+1,.372),[0,.998,1.16],p(i,.372),0x281741)
 }
 gem(l,0,.998,1.254,.088,.226,0x93fff1)
 k.halo(0,.998,1.359,1.372,0x54ffd7)
}

function palace(k:Shop){
 const {masonry:m,brass:b,lit:l}=k
 const marble=[0x626495,0x8899bd,0xa9b7d2,0xd8d6df,0xffecd6]
 crag(m,0,.196,-.153,.173,.898,marble,23,9.67)
 for(let i=0;i<14;i++){
  const a=i*tau/14
  crag(m,1.22*cos(a),.435+sin(i*34)*.156,1.2*sin(a)-.118,.06,.599,marble,i,.43/.06)
 }
 for(const [r,y,h,c] of [[1.786,1.03,.118,ivory],[1.81,1.131,.045,gold],[1.814,1.161,.024,ivory]]){
  m.rod([0,y,-.149],[0,y+h,-.149],r,c,r,16)
 }
 m.rod([0,1.182,-.149],[0,1.194,-.149],1.813,ivory,.001,16)
 arch(k,celestial,.12,1.198)
 tier(k,0,3.257,.12,.796,.598,.344,celestial)
 gem(b,0,4.007,.12,.073,.163,gold)
 for(const s of sides){
  const x=s*1.19
  tier(k,x,1.19,-.55,.548,.483,.553,celestial)
  tier(k,x,2.002,-.55,.382,.382,.302,celestial)
  gem(b,x,2.643,-.55,.069,.291,gold)
  k.halo(x,2.934,-.55,.691,0xffd380)
  ring(b,s*1.058,1.609,.796,.361,.063,gold,PI/2)
  ring(l,s*1.058,1.609,.804,.291,.019,0xe1ffff,PI/2)
  for(let j=0;j<5;j++)gem(l,s*.814,1.045-j*.162,1.117,.028,.105,0xffe9ac)
 }
 for(let i=0;i<6;i++)m.block(0,1.143-i*.139,1.176+i*.163,.826,.143,.206,ivory)
 ring(b,0,2.437,-.986,1.607,.047,gold,PI/2,48)
 ring(l,0,2.437,-.986,1.518,.022,0xfff7bd,PI/2,48)
 for(let i=0;i<32;i++){
  const a=i*tau/32
  gem(b,1.607*cos(a),2.437+1.607*sin(a),-.986,.047,i%4?.059:.132,gold)
 }
}

function caldera(k:Shop){
 const {masonry:m,brass:b,lit:l}=k
 const lava=0xff4a09,iron=0x312239,ash=[0x20172f,0x352136,0x4b273d,0x673347,0x9c362b]
 crag(m,0,-.207,-.29,1.769,2.93,ash,14,.451)
 m.rod([0,2.47,-.29],[0,2.8,-.29],.773,iron,.728,18)
 l.rod([0,2.8,-.29],[0,2.797,-.29],.728,lava,.001,18)
 ring(l,0,2.813,-.29,.533,.037,0xffc25a)
 k.halo(0,2.94,-.29,2.31,lava)
 for(let i=0;i<18;i++){
  const a=i*tau/18,h=2.87+.132*sin(i*6.71)
  const path=(j:number):Point=>{
   const u=a+.069*sin(j*3.44+i*26),r=.704+j*.147+(j===8?.102:0)
   return [r*cos(u),2.806-j*.346,r*sin(u)-.29]
  }
  m.rod([.765*cos(a),2.504,.765*sin(a)-.29],[.82*cos(a),h+.166,.82*sin(a)-.29],.237,iron,.022)
  for(let j=0;j<8;j++){
   l.rod(path(j),path(j+1),.044,lava,.072)
   if(i%3===0)l.rod(path(j),path(j+1),.072,0xffb336,.018)
  }
  const x=1.36*cos(a),z=1.32*sin(a)-.202
  crag(m,x,-.05,z,.505,.956+.497*sin(i*39),ash,i,.29,x*.138)
 }
 for(const s of sides){
  const x=s*1.046,z=.257
  // Black ramparts, a pair of broken horns and their gilded bindings.
  m.rod([x,.087,z],[x,1.952,z],.57,iron,.399,8)
  for(let j=0;j<3;j++){
   const y=1.622+j*.163
   b.rod([x,y,z],[x,y+.086,z],.42+j*.048,0x97412c,.435+j*.048,8)
  }
  for(let j=0;j<8;j++){
   const a=j*tau/8
   m.rod([x+.37*cos(a),1.91,z+.37*sin(a)],[x+.569*cos(a),2.495,z+.569*sin(a)],.131,0x50233a,.002)
   l.rod([x+.46*cos(a),1.284,z+.46*sin(a)],[x+.435*cos(a),1.593,z+.435*sin(a)],.042,lava,.055)
  }
  const horn:Point[]=[[x,1.829,z],[s*1.384,2.582,z],[s*1.573,3.085,.15],[s*1.51,3.684,-.026],[s*1.281,4.142,-.21]]
  for(let i=0;i<4;i++){
   const a=horn[i],c=horn[i+1],w=.363-i*.088
   m.rod(a,c,w,iron,w-.084,8)
   b.rod(a,[a[0]*.84+c[0]*.16,a[1]*.84+c[1]*.16,a[2]*.84+c[2]*.16],w+.014,0x9e4531,w,8)
  }
  // Jagged gate shoulders, angled eye slits and fangs guarding the entrance.
  for(let i=0;i<5;i++){
   const xx=s*(.554+.199*i),zz=1.258-i*.106
   m.rod([xx*.96,0,zz],[xx*1.25,1.75-i*.26,zz],.225,0x42223a,.014,5)
   b.rod([xx,.27,zz+.142],[xx*1.24,1.678-i*.26,zz+.027],.038,0xc0542b,.012)
  }
  const a:Point=[s*.067,1.427,1.484],c:Point=[s*.762,1.853,1.228]
  m.rod(a,c,.164,iron,.211)
  m.rod(c,[s*1.025,2.316,.91],.217,iron,.008)
  l.quad([s*.073,1.352,1.582],[s*.474,1.463,1.477],[s*.6,1.658,1.424],[s*.177,1.452,1.563],0xff951b)
  b.rod([s*.318,1.198,1.58],[s*.212,.618,1.668],.131,0xffb480,.002)
 }
 m.block(0,.711,1.322,1.156,1.423,.327,iron)
 l.block(0,.614,1.501,.681,1.172,.032,lava)
 for(let i=-3;i<=3;i++)m.block(i*.105,.685,1.533,.045,1.35,.052,iron)
 gem(b,0,1.87,1.431,.279,.593,0x8a3440)
 gem(l,0,1.87,1.662,.136,.349,0xff6226)
 for(let i=0;i<5;i++)m.block(0,.028+i*.042,2.098-.119*i,1.008,.094,.157,iron,.75+i*.21)
 k.halo(0,1.899,1.725,1.191,lava)
}

export function atlasMonument(index:number):{root:T.Group,update:(time:number,focus:number)=>void}{
 const k=craft()
 const build=[mountain,port,grove,palace,caldera][index]
 build(k)
 k.bake()
 const {root}=k
 root.name=['Sơn Môn','Hải Long Quan','U Minh Cốc','Thiên Tiên Đài','Ma Vực'][index]
 const lamps=root.children.filter(o=>o instanceof T.Sprite)
 let orbit:T.Group|undefined
 if(index>=2){
  orbit=k.pivot('Floating sigils',0,index===2?.998:index===3?2.437:2.881,index===2?1.282:index===3?-.917:-.29)
  const particles=new Surface()
  const count=index===4?36:16
  for(let i=0;i<count;i++){
   const a=i*tau/count,r=index===2?.476:index===3?1.457:.68+.113*cos(i*9)
   if(index===4)gem(particles,r*cos(a),.348+.506*sin(i*25),r*sin(a),.024,.069,0xffb326)
   else gem(particles,r*cos(a),r*sin(a),0,.019,.045,index===2?0x83fff5:0xfff4bc)
  }
  k.attach(particles,'Sparks and stars',k.light,orbit)
 }
 function update(time:number,focus:number){
  if(orbit){
   orbit.rotation[index===4?'y':'z']=time*.37
   if(index===4)orbit.position.y=2.881+.096*sin(2.2*time)
  }
  const pulse=.5+.5*sin(time*2.3+index)
  k.light.color.setScalar(.945+.067*pulse+.21*focus)
  for(const lamp of lamps)lamp.material.opacity=.55+.22*pulse+.21*focus
 }
 update(0,0)
 return {root,update}
}
