import type {guardianKit} from './guardianModels'

const ivory=0xece6da,ink=0x231f20,pearl=0xf5f5fa,gold=0xe5aa4c,bronze=0x77491c
const {sin,cos}=Math

// The forward toe is the contact joint shared by the pounce and the strike.
export const foreClaw=[2.568,-.486,.551] as const
export const fangs=[2.38,-.067,.161] as const
export function tiger(k:ReturnType<typeof guardianKit>,t:number,power:number,low:boolean){
 const {oval,path,tip,line,flare,awakening:fire}=k
 k.detail(low)
 const breath=.032*sin(t*2.5)
 const rise=breath-.08*power
 const fur=0xd2d1d1,throat=0xd9d6d2
 path(fur,[[-1.63,.17,0,.01],[-1.42,.22,0,.47,.385],[-1.12,.265,0,.593,.47],
  [-.69,.265,0,.548,.438],[-.23,.21,0,.595+breath,.462],[.2,.14+rise,0,.655,.49],
  [.63,.205+rise,0,.68,.564],[.98,.28+rise,0,.625,.47],[1.43,.35+rise,0,.431]],24,'stripe',ivory,7)
 // Back paws remain planted until the rear legs extend. The closer foreleg
 // slides forward at the shoulder, followed by its elbow and wrist.
 for(const s of [-1,1]){
  const near=s>0
  const hind=-1.16-(near?.47:-.32)-power*.49
  const lift=.226*power
  const reach=(near?power:power*.87)*(1-.73*k.bite)
  const front=(near?1.48:1.04)+(near?.66:.14)*reach
  const wrist=-1.015+.75*reach
  const hip=-1.065,z=s*.392
  path(fur,[[hip-.075,.74,z*.63,.053],[hip,.39,z*.68,.423,.271],
   [hip+(near?-.035:.15),-.02,z*.84,.403,.277],[hip+(near?-.084:.247),-.289+lift,z,.304,.226],
   [hind+(near?.096:-.12),-.615+lift,z,.186,.162],[hind-.021,-.762+lift,z,.152],
   [hind,-1.061+lift,z,.153]],18,'leg',throat,5)
  const elbow=.684+reach*.47+(near?.181:-.11)
  path(fur,[[.568,.72+rise,z,.081],[.64,.3+rise,z,.371,.272],
   [.708+reach*.17,-.044+rise,z*1.1,.348,.274],[elbow,-.321+reach*.199,z*1.18,.271,.224],
   [(elbow+front)/2,-.64+reach*.455,z*1.23,.233,.213],
   [front-.089,wrist+.077,z*1.255,.194,.182],[front,wrist-.025,z*1.256,.189]],18,'leg',ivory,5)
  // Swept fetlocks, rooted at the moving elbow.
  for(let j=0;j<(low?2:4);j++){
   const h=-.213-j*.073+.218*reach,p=z*(1.29+.084*j),x=elbow+.033*j
   path(0xaba7a3,[[x,h,p,.074],[x-.173,h-.081,p,.081,.047],
    [x-.286-.06*sin(j*3),h-.191,p,.002]],7,'ruff',pearl,2)
  }
  for(const f of [false,true]){
   const x=f?front:hind,y=f?wrist:-1.015+lift,v=f?z*1.27:z
   if(f)k.shine(0xff9221,x+.375,y-.152,v,.532,1.29)
   oval(0xc2bfbb,x+.052,y-.081,v,.258,.159,.218,.075)
   for(let i=-1.5;i<2;i++){
    const a=x+.225-.042*Math.abs(i),b=v+i*.104
    oval(0xd3cfca,a,y-.106,b,.148,.13,.076,-.17)
    const end=a+.171+.052*power
    tip(0x776654,a+.09,y-.114,b,end,y-.221,b,.039)
    if(f&&fire>.01){
     flare(0xffa62f,a+.065,y-.079,b,end+.057*power,y-.225,b,.057*fire)
     line(0xffefb9,a+.091,y-.105,b,end,y-.221,b,.022*fire)
    }
   }
  }
  // Cloud-scroll pauldrons unfold along the collar as the jewel charges.
  const y=.608+rise
  for(let i=0;i<3;i++){
   const fan=fire*(1-i*.28)
   const x=.64-.091*i-fan*.21,h=y+.16-.205*i+fan*.274,v=s*(.497+.11*i+.102*fan)
   path(i===1?0x0c4852:0xefe1bd,[[x-.607,h+.338+fan*.13,v-.092*s,.003],
    [x-.541,h+.17,v,.059,.038],[x-.313,h+.126,v,.132,.057],
    [x-.047,h+.159,v,.181,.081],[x+.242,h+.098,v,.184,.096],
    [x+.424,h-.093,v-.053*s,.124,.064],[x+.563,h-.301,v-.114*s,.008]],12,'gilt',0x124456,4)
   path(gold,[[x-.602,h+.34+fan*.13,v-.097*s,.006],[x-.484,h+.28,v,.028],
    [x-.447,h+.174,v+.02*s,.054],[x-.323,h+.143,v+.079*s,.037],
    [x-.287,h+.215,v+.087*s,.014],[x-.336,h+.221,v+.097*s,.004]],7,'vein',0xffedb8,2)
  }
  const gem=.47+rise+.151*fire,v=s*(.79+.083*fire)
  k.shine(0xffbc40,.475,gem+.171,v,.69,.68)
  oval(gold,.56-.13*fire,gem,v,.132,.108,.049,-.34)
  oval(0x007368,.56-.13*fire,gem,v+s*.028,.093,.079,.047,-.34)
  flare(0x91ffe4,.59-.13*fire,gem+.051,v+s*.069,.54-.13*fire,gem+.036,v+s*.077,.018+.03*fire)
  path(0x462819,[[.17,y-.1,s*.52,.067],[.133,-.08,s*.472,.063],
    [.23,-.382,s*.344,.069],[.32,-.509,0,.073]],10)
  path(0x124456,[[.829,y+.121,s*.391,.11],[1.074,.226+rise,s*.603,.092],
   [1.232,-.147+rise,s*.41,.092],[1.332,-.292+rise,0,.095]],10,'gilt',gold)
  // A narrow wake of gold follows the split plates, tapering at the tail.
  if(fire>.2){
   const n=low?12:22
   let px=.247,py=y+.33,pz=s*.627
   for(let j=1;j<=n;j++){
    const u=j/n,a=u*6.28+t*2.6
    const x=.247-2.79*u,h=y+.33+.148*sin(u*6.28)-.06*u
    const v=s*(.627+.194*sin(a))
    const b=h+fire*(.163*cos(a)-.177*sin(4.8*u))
    line(0xffca58,px,py,pz,x,b,v,.013*fire*sin((u-.5/n)*Math.PI))
    if(j%5===2)k.shine(0xff9718,x,b,v,.294,.66)
    px=x;py=b;pz=v
   }
  }
 }
 oval(gold,1.342,-.284+rise,0,.123,.22,.199,-.53)
 oval(0x008e71,1.385,-.311+rise,0,.117,.175,.155,-.53)
 flare(0xa1ffe0,1.524,-.309+rise,.015,1.492,-.384+rise,.085,.026+.059*fire)
 const flick=.155*sin(t*2.22)
 path(fur,[[-1.36,.299,0,.164],[-1.878,.061,-.11,.132],[-2.354,.133,-.228,.113],
  [-2.592,.573+power*.19,-.32,.119],[-2.487,.899+flick,-.37,.141],
  [-2.216,1.026+flick,-.32,.155],[-2.001,.953+flick,-.247,.116],
  [-1.974,.821+flick,-.15,.008]],16,'ring',ivory,8)
 const y=.419+rise+.018*sin(t*1.21)+.11*k.stance*(1-power),x=1.49+.074*power+.217*k.bite
 const turn=.51-.23*power-.12*k.bite,c=cos(turn),d=sin(turn)
 k.face(true,x,y,0,-turn,-.035,fire)
 k.shine(0xffb447,x+.423*c,y+.255,.423*d,.244,.93)
 // Independent jaw, tongue, enamel teeth, individual whiskers and ear tufts.
 const jaw=.051+.112*power+.012*sin(t*2.5)+.127*k.stance*(1-power)+k.bite*(.23-.31*power)
 oval(0x29111b,x+.427*c,y-.307-jaw*.48,.427*d,.207,.109+jaw*.52,.234,-.19,0,-turn)
 oval(0x922e3e,x+.509*c,y-.337-jaw,.509*d,.123,.049,.175,-.17,0,-turn)
 oval(0xbcb9b5,x+.407*c,y-.393-jaw,.407*d,.221,.086,.237,-.21,0,-turn)
 for(const s of [-1,1]){
  const ear=s*.37*c-.13*d,ex=x-.13*c-.37*s*d
  k.shine(0x81eaff,x+.413*c-.204*s*d,y+.089,.413*d+.204*s*c,.185,.66)
  const h=y+.385+.028*sin(t*4.19+s)
  oval(ink,ex,h,ear,.11,.192,.157,-.4,-s*.386,-turn)
  oval(0x967975,ex+.036*c,h,ear+.036*d,.106,.157,.129,-.4,-s*.386,-turn)
  oval(0x4a3632,ex+.058*c,h-.018,ear+.058*d,.103,.108,.101,-.4,-s*.386,-turn)
  const fx=x+.612*c-.174*s*d,fz=.612*d+.174*s*c
  tip(0xffefcc,fx,y-.245,fz,fx+.013,y-.437-.026*power,fz,.048)
  tip(0xe8cea6,fx-.073,y-.393-jaw,fz,fx-.064,y-.328-jaw,fz,.024)
  // Layered silver ruff with a lifted crest and shorter cheek locks.
  const locks=low?6:11
  for(let i=0;i<locks;i++){
   const u=i/(locks-1),v=s*(.138+.421*sin(u*2.49))
   const px=x-.118-s*d*.234,py=y+.438-.758*u
   const wind=.035*sin(i*2.29+t*2.1)+.093*fire
   const curve=.267-.55*u+wind,length=.74+.114*sin(i*7.71)-.234*u
   path(i===4||i===8?0x48434a:0xc0bbb9,[[px+.094,py,v,.102],
    [px-.064,py+curve*.57,v+s*.086,.154,.124],
    [px-.289,py+curve*.87,v+s*.152,.127,.091],
    [px-length+.093,py+curve-.04,v+s*.136,.063,.054],
    [px-length-.098,py+curve+.048,v+s*.095,.002]],7,'ruff',pearl,2)
  }
  for(let j=0;j<(low?3:6);j++){
   const u=j/(low?2:5),p=y+.119-.357*u,v=s*(.538-.062*u)
   const a=x-.28*s*d
   path(j===2?0x353641:0xc1bbb4,[[a+.043,p,v*.88,.054],
    [a-.073,p-.046,v+s*.073,.081,.065],[a-.218,p-.115,v+s*.104,.065,.042],
    [a-.327-.072*cos(14*u),p-.081-.086*u,v+s*.111,.002]],6,'ruff',pearl,2)
  }
  for(let i=0;i<(low?3:7);i++){
   const u=y-.163-.016*i
   const a=.638-.013*i,b=s*(.72+.117*cos(i*5))
   line(0xc9c2b7,x+.538*c-.197*s*d,u,.538*d+.197*s*c,x+a*c-.432*s*d,u+.022-.006*i,a*d+.432*s*c,.0038)
   line(0xc9c2b7,x+a*c-.432*s*d,u+.022-.006*i,a*d+.432*s*c,x+.584*c-b*d,u-.087-.014*i,.584*d+b*c,.0028)
  }
 }
}
