import {NormalBlending} from 'three'
import {Surface} from './gateCitadel'
import {type Animate,type Shop,type Point,sides,PI,cos,sin,abs,tau,slate,steel,iron,wood,red,gold,bronze,sun,brick,timber,indigo,violet,cyan,flame,sm,pulse,line,ring,gem,disc,craft,foundation,lantern,roof} from './cityHallsKit'

function hall(k:Shop,power:boolean,tier:number){
 const {masonry:m,brass:b,lit:l}=k
 const y=tier===1?2.24:2.67,z=-.87,w=tier===1?1.88:2
 const c=power?indigo:wood
 roof(k,power,0,y,z,w,1.467,tier===1?.597:.798,tier>1)
 m.block(0,1.22,-2.008,w*1.62,1.986,.155,c)
 for(const s of sides){
  for(const d of sides){
   const x=s*(w-.404),a=z+d*1.064
   m.rod([x,.259,a],[x,y,a],.136,wood,.112,8)
   m.block(x,.38,a,.398,.292,.393,slate)
   for(const h of [.539,.667,y-.487,y-.306])b.rod([x,h,a],[x,h+.061,a],.15,gold,.15,8)
   m.rod([x,y-.72,a],[x-s*.564,y-.184,a],.092,c,.078,4)
  }
  lantern(k,s*(w-.31),y-.154,.49)
  if(tier<2)continue
  // The forge gains its second enclosed annex only with the dragon head.
  const x=2.86*s,closed=power||tier===3||s<0
  roof(k,power,x,2.092,-.852,1.227,1.427,.563,tier===3)
  for(const d of sides){
   const xx=x+d*.859
   m.block(xx,1.15,.163,.171,1.84,.165,wood)
   m.block(xx,.352,.163,.293,.245,.302,steel)
   b.block(xx,.56,.163,.201,.084,.193,gold)
   m.block(xx,1.15,-1.915,.189,1.834,.188,wood)
  }
  if(!closed)continue
  m.block(x,1.12,-.976,1.719,1.794,2.26,c)
  l.block(x,1.275,.167,1.222,.708,.06,power?0xe390ff:0xffb240)
  for(let i=-3;i<=3;i++)m.block(x+i*.201,1.275,.224,.044,.819,.057,wood)
  for(const h of [.868,1.117,1.409,1.676])m.block(x,h,.224,1.305,.056,.06,wood)
  m.block(x,1.827,.176,1.903,.107,.172,c)
  b.block(x,.731,.235,1.907,.076,.078,bronze)
  if(tier===3)lantern(k,x+.896*s,1.979,.471)
 }
 if(power&&tier===3){
  roof(k,true,0,3.375,z,1.367,1,.536,true)
  m.block(0,3.023,z,2.087,.566,1.316,indigo)
  for(const s of sides){
   line(b,[[0,2.719,.661],[s*.353,2.939,.61],[s*.725,2.971,.57],[s*.569,2.789,.619],[0,2.719,.661]],.041,gold)
  }
  gem(b,0,2.806,.65,.159,.292,gold)
  gem(l,0,2.819,.765,.09,.167,violet)
 }
}

function dragon(k:Shop){
 const {brass:b,lit:l}=k
 for(const s of sides){
  line(b,[[.12*s,2.776,.739],[.43*s,3.104,.307],[.879*s,3.316,.031],[1.112*s,3.644,-.13]],.112,gold,.003)
  line(b,[[.43*s,3.104,.307],[.681*s,3.391,.19],[.771*s,3.679,.214]],.069,sun,.002)
  for(let i=0;i<4;i++)line(b,[[.182*s,2.685-i*.067,.761],[.659*s,2.832-i*.111,.564],
    [s*(1.008-.071*i),3.03-i*.221,.431]],.112,gold,.003)
  b.rod([s*.127,2.674,.882],[s*.51,2.882,.584],.081,sun,.123)
  gem(l,s*.294,2.62,.853,.054,.037,0xff6100)
  b.rod([s*.209,2.341,1.125],[s*.183,2.178,1.067],.053,sun,.004)
  line(b,[[s*.248,2.47,1.15],[s*.792,2.581,.956],[s*1.098,2.408,.852],[s*1.267,2.464,.746]],.027,sun,.004)
  b.rod([s*.101,2.437,1.176],[s*.186,2.463,1.113],.047,iron)
 }
 b.rod([0,2.766,.345],[0,2.467,.986],.454,bronze,.211,8)
 b.rod([0,2.516,.845],[0,2.443,1.113],.206,gold,.254,8)
 b.block(0,2.367,1.074,.481,.112,.234,gold)
 b.block(0,2.23,.969,.419,.065,.358,bronze)
 gem(b,0,2.862,.817,.119,.234,sun)
}

function anvil(k:Shop,x:number,z:number){
 const {masonry:m,brass:b}=k
 m.rod([x,.235,z],[x,.677,z],.369,timber,.304,11)
 for(const h of [.313,.568])b.rod([x,h,z],[x,h+.048,z],.367,iron,.369,11)
 m.block(x,.699,z,.675,.098,.458,iron)
 b.block(x,.792,z,.367,.174,.329,steel)
 b.block(x,.944,z,.819,.168,.379,0x687389)
 b.rod([x-.392,.959,z],[x-.764,.996,z],.126,steel,.022)
}

function smith(k:Shop,tier:number):Animate{
 const {masonry:m,brass:b,lit:l}=k
 if(!tier){
  anvil(k,-2.49,1.278)
  m.block(-1.648,.268,1.896,.727,.071,.104,timber)
  b.block(-1.913,.327,1.896,.164,.181,.438,steel)
  return ()=>{}
 }
 hall(k,false,tier)
 const r=tier===1?.521:.731,h=tier===1?1.095:1.275,f=.251
 m.block(0,(h+.242)/2,-.664,2*r+.527,h-.24,1.494,brick)
 m.block(0,h+.272,-.845,2*r+.482,.618,1.653,brick)
 m.block(0,h-.216,f-.124,2*r,.691,.195,0x3c1611)
 disc(m,0,h,f-.016,r,0x3c1611,true)
 for(let i=0;i<13;i++){
  const p=(q:number,v:number):Point=>[v*cos(q*PI/13),h+v*sin(q*PI/13),f+.041]
  const a=p(i,r),e=p(i+.963,r),c=p(i+.963,r+.247),d=p(i,r+.247)
  m.quad(a,e,c,d,i===6?0xd58d57:brick,.76+.23*sin(i*11))
  m.quad(a,e,[e[0],e[1],-.68],[a[0],a[1],-.68],wood)
  m.quad(d,c,[c[0],c[1],-.68],[d[0],d[1],-.68],brick)
  b.rod(a,e,.027,tier===3?gold:bronze)
 }
 for(const s of sides)for(let j=0;j<4;j++)m.block((r+.119)*s,.323+j*(h-.23)/4,.145,.231,(h-.23)/4-.013,.282,brick,.9+.18*cos(j*4))
 m.block(0,.535,.272,2*r+.496,.572,.884,brick)
 b.block(0,.81,.448,2*r+.592,.132,.793,steel)
 l.block(0,.912,.321,1.54*r,.102,.451,flame)
 const fire=k.pivot('Kiln fire',0,.947,.309)
 const fireGeo=new Surface()
 for(let i=-4;i<=4;i++){
  const xx=i*r*.152,hh=(.53+.196*cos(i*4))*(1-abs(i)*.071)*r*1.54
  fireGeo.rod([xx,0,0],[xx+.073*sin(i),hh,-.011],.173,0xff6a00,.001)
  fireGeo.rod([xx,0,.136],[xx+.036,hh*.68,.109],.109,0xffdd55,.001)
 }
 k.attach(fireGeo,'Flame tips',k.light,fire)
 const kiln=k.halo(0,1.156,.651,3.569,0xff7309)
 const smoke=Array.from({length:tier>=2?7:0},()=>{
  const wisp=k.halo(-2.677,3.53,-1.314,1,0xf3dfc8)
  wisp.material.blending=NormalBlending
  return wisp
 })
 if(tier>=2){
  for(let j=0;j<13;j++)for(const s of sides)m.block(-2.677+s*.18,.364+j*.245,-1.314,.347,.233,.665,brick,.89+.131*cos(j*.33+s))
  for(const y of [2.979,3.46])b.block(-2.677,y,-1.314,.822,.118,.79,bronze)
  m.block(-2.677,3.54,-1.314,.583,.043,.563,iron)
  for(const s of sides){
   m.block(2.47+s*.632,.612,.987,.117,.758,.121,wood)
   b.block(2.47+s*.632,.883,.987,.157,.125,.154,bronze)
  }
  m.block(2.476,.776,1.014,1.33,.143,.15,wood)
  for(let j=0;j<6;j++){
   const u=j%3,h=Math.floor(j/3)
   m.block(2.08+u*.348+h*.083,.34+h*.223,1.863,.332,.195,.694,j%2?steel:slate,.64+.041*j)
  }
  for(let j=0;j<5;j++){
   const x=1.995+j*.247,y=1.148+.145*cos(2*j)
   m.rod([x,.238,1.084],[x+.085,y,1.073],.041,timber)
   b.block(x+.085,y,1.073,.214,.097,.164,steel)
  }
 }
 if(tier===3)dragon(k)
 const x=-1.432,z=1.483
 anvil(k,x,z)
 l.block(x,1.058,z,.387,.061,.128,flame)
 const hammer=k.pivot('Tempering hammer',x+.786,1.34,z)
 const hammerGeo=new Surface()
 hammerGeo.rod([.084,0,0],[-.886,0,0],.058,timber)
 hammerGeo.block(-.786,0,0,.238,.496,.269,iron)
 for(const s of sides)hammerGeo.block(-.786,.199*s,0,.264,.077,.293,steel)
 k.attach(hammerGeo,'Hammerhead',k.trim,hammer)
 const sparks=k.pivot('Forge shower',x,1.09,z)
 const motes=new Surface()
 for(let i=0;i<22;i++){
  const a=i*2.4
  const dx=cos(a)*(.52+.271*cos(i)),dy=.249+.415*(.5+.5*cos(i*31)),dz=sin(a)*.512
  motes.rod([dx,dy,dz],[dx*1.145,dy*1.194,dz*1.145],.022,i%2?sun:flame,.002)
 }
 k.attach(motes,'White hot sparks',k.light,sparks)
 return (t,d,v,quiet)=>{
  const phase=quiet?.57:d>=0?d*3%1:v>=0?v*4%1:t*.55%1
  const lift=pulse(phase,.059,.634,.848)
  hammer.rotation.z=-lift*1.093
  fire.scale.y=.946+.121*sin(t*13)+.084*cos(t*21)+.146*lift
  const impact=(phase+.152)%1
  sparks.visible=!quiet&&impact<.206
  sparks.scale.setScalar(.08+impact*5.135)
  sparks.rotation.y=t*.854
  for(let i=0;i<smoke.length;i++){
   const w=smoke[i],u=(t*.351+i/smoke.length)%1,r=.57+1.66*u
   w.position.set(-2.677-u*u*.92+.094*sin(4*t+3*i),3.55+u*1.9,-1.314+.09*cos(t*4+i))
   w.scale.set(r,r*1.34,1)
   w.material.opacity=.37*(1-u)*sm(.0,.134,u)
  }
  kiln.material.opacity=.73+.122*cos(t*17)+.15*lift
 }
}

function spells(k:Shop,tier:number):Animate{
 if(!tier)return ()=>{}
 hall(k,true,tier)
 const {masonry:m,brass:b,lit:l}=k
 const orb=k.pivot('Lightning pearl',0,1.37,1.21)
 const spell=new Surface()
 for(let i=0;i<4;i++)ring(spell,0,0,0,.47,.015,i%2?violet:0xffdbff,i*PI/4)
 gem(spell,0,0,0,.187,.263,0xfadbff)
 k.attach(spell,'Lightning lattice',k.light,orb)
 const halo=k.halo(0,1.37,1.29,2.86,violet)
 const bolt=k.pivot('Electric arc',0,1.36,1.21)
 const energy=new Surface()
 for(let i=0;i<7;i++){
  const a=i*tau/7
  const pts:Point[]=[[0,0,0]]
  for(let j=1;j<=8;j++){
   const t=j/8,r=.12*j
   pts.push([cos(a)*r+.083*sin(i+j*17),-t*1.016,sin(a)*r+.062*cos(j*3)])
  }
  line(energy,pts,.018,0xf3c6ff,.003)
 }
 k.attach(energy,'Arc discharge',k.light,bolt)
 const lotus=k.pivot('Fire lotus',-2.27,.83,1.39)
 const petals=new Surface()
 const blades=k.pivot('Floating swords',2.27,.859,1.39)
 const swords=new Surface()
 if(tier>=2){
  for(const s of sides){
   const x=s*2.27
   m.rod([x,.226,1.39],[x,.472,1.39],.77,indigo,.653,12)
   for(const h of [.278,.432])ring(b,x,h,1.39,.716,.042,gold)
   ring(l,x,.484,1.39,.55,.032,s<0?flame:cyan)
  }
 }
 // The first altar briefly conjures fire and swords during its demonstration.
 // Paid annexes keep both emblems on their own stone plinths between casts.
 if(tier){
  for(let j=0;j<9;j++){
   const a=j*tau/9
   const p=(d:number,h:number,u=0):Point=>[cos(a+u)*d,h,sin(a+u)*d]
   for(const s of sides)petals.quad(p(.06,-.18),p(.41,.032,.32*s),p(.604,.438),p(.258,.068),s>0?0xffc342:0xff6000)
  }
  gem(petals,0,.154,0,.174,.537,0xffea81)
  for(let i=-1;i<=1;i++){
   const x=i*.34,h=1.13-.13*abs(i)
   const pt=(d:number,y:number):Point=>[x+d+y*i*.125,y,0]
   for(const s of sides)swords.quad(pt(0,0),pt(s*.081,.218),pt(s*.064,h),pt(0,h),s<0?0x51bbff:cyan)
   swords.rod(pt(-.154,h),pt(.154,h),.041,sun)
   swords.rod(pt(0,h),pt(0,h+.262),.035,bronze)
   swords.rod(pt(0,h+.256),pt(0,h+.35),.052,sun,.003)
  }
  k.attach(swords,'Sword formation',k.light,blades)
  k.attach(petals,'Flame petals',k.light,lotus)
 }
 const ember=k.halo(-2.27,1.02,1.42,2.16,flame)
 const glint=k.halo(2.27,1.45,1.43,1.82,cyan)
 return (t,d,v,quiet)=>{
  const u=d>=0?d:v
  const flash=quiet?0:pulse(u,0,.15,.35),fire=quiet?0:pulse(u,.31,.49,.68),sword=quiet?0:pulse(u,.65,.83,1)
  orb.rotation.y=t*1.75;orb.rotation.z=t*.79
  orb.position.y=1.37+.07*sin(t*2)
  orb.scale.setScalar(1+flash*.31)
  halo.material.opacity=.67+.31*flash
  bolt.visible=flash>.12;bolt.rotation.y=t*7
  const a=tier===1?sm(fire,0,.54):1,b=tier===1?sm(sword,0,.54):1
  ember.material.opacity=a;glint.material.opacity=b
  lotus.visible=a>0;blades.visible=b>0
  lotus.rotation.y=t*.44;lotus.scale.setScalar(a*(1+.6*fire))
  blades.scale.setScalar(b)
  blades.position.y=.859+.096*sin(t*3)+sword*.61
  blades.rotation.z=sword*-.34
 }
}

export function cityHall(key:'repair'|'power',rank:number){
 const k=craft(),power=key==='power'
 k.root.name=(power?'Spell hall ':'Smithy ')+rank
 foundation(k,power,rank)
 const animate=power?spells(k,rank):smith(k,rank)
 k.bake()
 function pose(t:number,d:number,v:number,quiet:boolean){
  animate(quiet?0:t,quiet?-1:d,quiet?-1:v,quiet)
 }
 pose(0,-1,-1,false)
 return {root:k.root,pose,dispose:k.dispose}
}
