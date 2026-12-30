import * as T from 'three'
import {Surface} from './gateCitadel'

type Point=[number,number,number]
type Course=[number,number,number]
const {PI,sin,cos}=Math,turn=PI*2,sides=[-1,1]
const gold=0xe99a32,bright=0xffdc80,edge=0xffefb1,bronze=0x78381b
const dark=0x192835,pearl=0xf8ffff,ice=0x89ddff

// Metal, lacquer and luminous inlays have separate finishes. Each relic owns
// its buffers and materials so it can leave the hand independently.
function kit(name:string){
 const root=new T.Group()
 root.name=name
 const metal=new Surface(),glaze=new Surface(),light=new Surface()
 const glow=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false})
 function finish(){
  root.add(
   metal.mesh('Chased metal',new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,metalness:.56,roughness:.28})),
   glaze.mesh('Enamel',new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,metalness:.17,roughness:.23})),
   light.mesh('Inlaid gems',glow)
  )
 }
 return {root,metal,glaze,light,glow,finish}
}

// Axial sections in increasing height or depth, with a color per bevel.
function turnProfile(s:Surface,rows:Course[],alongZ=false,n=28){
 const point=(t:number,[h,r]:Course):Point=>alongZ?[r*cos(t),r*sin(t),h]:[r*sin(t),h,r*cos(t)]
 for(let i=0;i<n;i++){
  const a=turn*i/n,b=turn*(i+1)/n
  for(let j=1;j<rows.length;j++){
   const u=rows[j-1],v=rows[j]
   s.quad(point(a,u),point(b,u),point(b,v),point(a,v),v[2])
  }
 }
}

function tube(s:Surface,pts:Point[],r:number,tint:number,end=r,n=12){
 const path=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)))
 const segments=path.getPoints(n)
 const frames=path.computeFrenetFrames(n,false)
 const at=(i:number,k:number):Point=>{
  const w=r+(end-r)*i/n
  return segments[i].clone().addScaledVector(frames.normals[i],w*sin(k*turn/6))
   .addScaledVector(frames.binormals[i],w*cos(k*turn/6)).toArray()
 }
 for(let i=0;i<n;i++)for(let k=0;k<6;k++)
  s.quad(at(i,k),at(i,k+1),at(i+1,k+1),at(i+1,k),tint)
}

function gem(s:Surface,[x,y,z]:Point,w:number,h:number,d:number,c:number,shade:number){
 const p=(a:number,k:number,v:number):Point=>[x+w*cos(a)*k,y+h*sin(a)*k,z+v*d]
 for(let i=0;i<8;i++){
  const a=i*PI/4,b=a+PI/4
  s.quad(p(a,1,0),p(b,1,0),p(b,.44,.82),p(a,.44,.82),i<3?c:shade,.68+.32*sin(a*3+.8))
  s.quad(p(a,.44,.82),p(b,.44,.82),p(b,0,1),p(a,0,1),c)
  s.quad(p(a,1,0),p(b,1,0),p(b,0,-.53),p(a,0,-.53),shade)
 }
}

function hourglass(){
 const {root,metal,glaze,light,glow,finish}=kit('Thần Tốc')
 const mint=0x85ffa0,jade=0x00ae67
 const glass=new Surface()
 for(const s of sides){
  turnProfile(metal,[
   [s*.62,.001,gold],[s*.62,.36,bronze],[s*.651,.422,bright],[s*.68,.449,gold],
   [s*.707,.448,edge],[s*.72,.408,bronze],[s*.77,.403,bronze],[s*.782,.45,bright],
   [s*.815,.465,gold],[s*.84,.428,edge],[s*.845,.317,bronze],[s*.891,.218,gold],
   [s*.899,.194,bright],[s*.916,.146,bronze],[s*.947,.06,bright],[s*.95,.004,gold]
  ])
  turnProfile(glaze,[[s*.718,.413,dark],[s*.77,.413,0x095543]])
  for(let i=0;i<14;i++){
   const a=turn*i/14
   gem(light,[.416*sin(a),s*.744,.416*cos(a)],.021,.02,.014,mint,jade)
  }
  turnProfile(glass,[
   [0,.048,0x60ffad],[s*.081,.091,0xb5ffcb],[s*.199,.222,0x8bfabf],
   [s*.351,.311,0x55ecad],[s*.48,.342,0xc2ffe1],[s*.64,.321,0x6ff2a7]
  ])
  // Reflected slivers catch the bulge of the two glass bulbs.
  tube(light,[[.123,s*.159,.113],[.236,s*.34,.187],[.266,s*.47,.214],[.257,s*.598,.19]],.003,0xbeffba,.015)
  tube(light,[[-.17,s*.198,.151],[-.28,s*.392,.196],[-.276,s*.558,.211]],.019,pearl,.003)
  tube(metal,[[s*.33,.714,0],[s*.447,.44,-.014],[s*.405,.02,0],[s*.45,-.39,.03],[s*.34,-.751,0]],.049,gold,.042,20)
  tube(metal,[[s*.317,.73,.067],[s*.43,.44,.043],[s*.39,.02,.044],[s*.448,-.39,.079],[s*.34,-.75,.04]],.011,edge,.014,20)
  // Each swept feather has a raised spine and a narrow gilt cutting edge.
  for(let k=0;k<4;k++){
   const f=(t:number,v:number,d:number):Point=>{
    const w=(.064+.023*sin(t*PI))*(1-t*t)
    return [s*(.388+(.575-.095*k)*t),.17-k*.092+(.129-.083*k)*t+.326*t*t+v*w,.111-.054*k+d*w]
   }
   for(let j=0;j<10;j++){
    const a=j/10,b=(j+1)/10
    for(const face of sides){
     metal.quad(f(a,face,0),f(b,face,0),f(b,.72*face,.19),f(a,.72*face,.19),face>0?bright:gold)
     glaze.quad(f(a,.72*face,.19),f(b,.72*face,.19),f(b,0,.57),f(a,0,.57),face>0?0x9bffd5:0x139b78)
     metal.quad(f(a,face,0),f(b,face,0),f(b,0,-.57),f(a,0,-.57),bronze)
    }
   }
  }
  tube(metal,[[s*.4,-.38,.04],[s*.535,-.28,.061],[s*.612,-.13,.044],[s*.576,-.08,.028],[s*.53,-.155,.03]],.03,bright,.008)
  gem(metal,[s*.437,.011,.111],.104,.195,.056,bright,bronze)
  gem(light,[s*.437,.012,.151],.058,.114,.046,mint,0x00b75e)
 }
 turnProfile(metal,[[-.037,.059,bronze],[-.026,.078,bright],[.021,.078,gold],[.04,.059,edge]])
 turnProfile(glaze,[
  [.033,.012,jade],[.106,.094,0x0caa63],[.216,.207,0x24ce63],[.33,.278,0x65ed66],
  [.36,.284,mint],[.353,.002,0xc1ffa5]
 ])
 turnProfile(glaze,[
  [-.63,.31,jade],[-.538,.321,0x09945b],[-.492,.322,0x26d476],
  [-.445,.163,0x7cff86],[-.357,.003,0xbafa94]
 ])
 const grains=new Surface()
 for(let i=0;i<9;i++){
  const y=-.05-i*.033
  gem(grains,[.014*sin(13*i),y,.011*cos(i*4)],.009,.016,.01,i%3?mint:pearl,jade)
 }
 const stream=grains.mesh('Falling jade sand',glow)
 const shell=glass.mesh('Blown glass',new T.MeshStandardMaterial({
  side:T.DoubleSide,vertexColors:true,roughness:.18,transparent:true,depthWrite:false,opacity:.27
 }))
 root.add(shell,stream)
 finish()
 return {root,update(time:number,pulse:number){
  stream.position.y=-.033*(time*9%1)
  glow.color.setScalar(.96+.09*sin(time*4)+.48*pulse)
  shell.material.opacity=.27+.092*pulse
 }}
}

function sunwheel(){
 const {root,metal,glaze,light,glow,finish}=kit('Liên Kích')
 const honey=0xffbe31,fire=0xff5717
 // The hub is fixed. The three scimitars turn together behind the bezel.
 turnProfile(metal,[
  [-.121,.001,bronze],[-.115,.242,bronze],[-.074,.303,gold],[.058,.304,bronze],
  [.077,.309,bright],[.11,.266,gold],[.117,.227,bronze],[.15,.211,bright],[.11,.152,bronze]
 ],true,36)
 turnProfile(glaze,[[.113,.263,dark],[.119,.223,0x611c18]],true,36)
 gem(light,[0,0,.133],.186,.186,.108,0xffc034,fire)
 for(let i=0;i<12;i++){
  const a=i*turn/12
  const at=(r:number,v:number,z:number):Point=>[r*cos(a)-v*sin(a),r*sin(a)+v*cos(a),z]
  const tip=at(i%2?.05:.148,0,.249),center=at(0,0,.258)
  light.quad(at(.041,-.014,.246),tip,at(.041,.014,.246),center,edge)
  gem(metal,at(.243,0,.124),.018,.018,.014,edge,gold)
 }
 finish()
 const rotor=new T.Group()
 rotor.name='Sun blades'
 const steel=new Surface(),tracer=new Surface(),runes=new Surface()
 turnProfile(steel,[
  [-.073,.435,gold],[-.046,.474,bronze],[.014,.473,gold],[.035,.455,bright],
  [.035,.427,gold],[.017,.407,bronze],[-.073,.42,bronze]
 ],true,36)
 for(let k=0;k<3;k++){
  const theta=turn*k/3+PI/2
  const polar=(a:number,r:number,z:number):Point=>[r*cos(theta+a),r*sin(theta+a),z]
  const blade=(t:number,v:number,h:number):Point=>{
   const width=(.127+.134*sin(PI*t))*(1-t**2)
   const r=.31+.643*t+v*width
   const a=1.772*t*t+.32*t
   return polar(a,r,.022+width*h+.04*cos(t*PI))
  }
  for(let i=0;i<24;i++){
   const a=i/24,b=(i+1)/24
   // Inner cutting edge, dark fuller, fluted ridge and bright outer bevel.
   const rib=(s:Surface,v:number,h:number,w:number,d:number,c:number,shade=1)=>
    s.quad(blade(a,v,h),blade(b,v,h),blade(b,w,d),blade(a,w,d),c,shade)
   rib(steel,-1,0,-.82,.23,edge)
   rib(steel,-.82,.23,-.64,.29,gold)
   rib(tracer,-.64,.29,-.39,.32,0x731916)
   rib(runes,-.39,.32,-.265,.38,honey)
   rib(steel,-.265,.38,-.167,.5,bright)
   rib(tracer,-.167,.5,.28,.664,0xc34b18,.9+.3*cos(PI*a))
   rib(steel,.28,.664,.35,.677,edge)
   rib(steel,.35,.677,.76,.286,gold)
   rib(steel,.76,.286,.86,.246,bright)
   rib(steel,.86,.246,1,0,edge)
   rib(steel,1,0,.3,-.49,gold)
   rib(steel,.3,-.49,-1,0,bronze)
  }
  // Split, hooked shoulders and a row of three amber studs at each root.
  const hook=(t:number,v:number):Point=>polar(.068-.477*t,.394+.462*t+.109*v*(1-t),.04+.089*(1-t)*(1-Math.abs(v)))
  for(let j=0;j<9;j++){
   const a=j/9,b=(j+1)/9
   for(const s of sides)
    steel.quad(hook(a,0),hook(b,0),hook(b,s),hook(a,s),s>0?edge:gold)
  }
  for(let i=0;i<3;i++){
   const angle=-.148-i*.124
   gem(runes,polar(angle,.44,.042),.016,.016,.02,honey,fire)
  }
  const seat=polar(.144,.462,.162)
  gem(steel,seat,.076,.076,.066,bright,bronze)
  gem(runes,[seat[0],seat[1],.208],.047,.047,.057,edge,fire)
 }
 rotor.add(steel.mesh('Curved blades',new T.MeshStandardMaterial({
  side:T.DoubleSide,vertexColors:true,roughness:.21,metalness:.63
 })),tracer.mesh('Vermilion fillets',new T.MeshStandardMaterial({
  side:T.DoubleSide,vertexColors:true,roughness:.31,metalness:.3
 })),runes.mesh('Solar channels',glow))
 root.add(rotor)
 return {root,update(time:number,pulse:number){
  rotor.rotation.z=.37*time+.56*pulse
  glow.color.setScalar(.95+.13*cos(4*time)+.47*pulse)
 }}
}

function spring(){
 const {root,metal,glaze,light,glow,finish}=kit('Linh Tuyền')
 const blue=0x084d9c,cerulean=0x0583d0,aqua=0x00deff,navy=0x142e6d,coral=0xd53228
 // A double-bellied cobalt flask, with contrasting shoulders under each collar.
 turnProfile(glaze,[
  [-.788,.155,navy],[-.753,.25,navy],[-.698,.337,blue],[-.624,.411,cerulean],
  [-.526,.458,0x0dc4e7],[-.409,.479,0x0088ce],[-.311,.471,0x006bbb],
  [-.212,.429,blue],[-.115,.357,0x0975c5],[-.057,.281,cerulean],
  [.014,.171,0x349fde],[.126,.162,blue],[.209,.258,navy],[.307,.295,blue],
  [.387,.299,cerulean],[.469,.273,0x0bafdd],[.551,.21,0x118ccb],
  [.615,.116,blue],[.748,.105,navy]
 ],false,36)
 turnProfile(metal,[
  [-.856,.001,bronze],[-.845,.183,gold],[-.824,.233,bright],[-.799,.238,gold],
  [-.789,.212,bronze],[-.759,.265,gold],[-.716,.323,edge],[-.694,.325,bronze]
 ])
 turnProfile(metal,[
  [-.046,.273,bronze],[-.023,.247,gold],[-.006,.216,edge],[.025,.181,bronze],
  [.04,.211,gold],[.052,.218,bright],[.101,.202,bronze],[.127,.185,edge],
  [.152,.21,gold],[.174,.241,bright],[.194,.241,bronze]
 ])
 turnProfile(metal,[
  [.56,.21,bronze],[.584,.186,edge],[.608,.156,gold],[.624,.124,bronze],
  [.67,.128,gold],[.704,.165,bright],[.717,.167,gold],[.746,.158,edge],
  [.755,.103,bronze],[.807,.118,gold],[.838,.142,bright],[.85,.11,bronze]
 ])
 turnProfile(light,[[.636,.129,ice],[.657,.131,aqua]])
 gem(light,[0,.866,0],.108,.107,.098,ice,aqua)
 for(const s of sides){
  // Raised gold scrolls framing a white water-drop seal on the face.
  const scroll:Point[]=[[0,-.703,.341],[s*.169,-.608,.4],[s*.277,-.445,.421],
   [s*.344,-.356,.358],[s*.376,-.406,.323],[s*.321,-.46,.378]]
  tube(metal,scroll,.011,bright,.024,16)
  tube(metal,[[0,-.048,.268],[s*.147,-.16,.39],[s*.23,-.279,.441],[s*.299,-.227,.361],
   [s*.26,-.158,.322],[s*.205,-.185,.378]],.031,gold,.008,17)
  tube(metal,[[0,-.098,.355],[s*.097,-.256,.461],[s*.152,-.398,.469],[s*.098,-.494,.484],[0,-.538,.486]],.014,edge,.02)
  tube(light,[[s*.201,.479,.181],[s*.227,.39,.192],[s*.216,.317,.19]],.012,ice,.002)
  tube(metal,[[0,.565,.185],[s*.078,.5,.239],[s*.209,.529,.107]],.013,bright,.006)
  tube(light,[[s*.393,-.262,.248],[s*.411,-.32,.237],[s*.421,-.4,.232]],.004,pearl,.015)
 }
 gem(light,[0,-.362,.498],.098,.173,.068,pearl,aqua)
 gem(metal,[0,.352,.296],.081,.15,.041,bright,bronze)
 gem(light,[0,.352,.334],.042,.087,.032,pearl,ice)
 // Silk lanyard with its own pivot so the tails swing below the knot.
 tube(glaze,[[-.209,.069,.014],[.027,.06,.23],[.208,.067,.135],[.387,.108,.142]],.027,coral)
 tube(glaze,[[.365,.103,.131],[.318,.221,.138],[.423,.251,.188],[.405,.094,.188],
  [.577,.162,.165],[.568,.077,.141],[.395,.089,.151],[.566,-.066,.158]],.021,coral,.025,24)
 gem(metal,[.396,.094,.176],.062,.082,.055,bright,gold)
 const fringe=new Surface()
 for(let k=0;k<9;k++){
  const i=k/8-.5
  tube(fringe,[[.018*i,-.051,0],[.083*i+.019,-.176,.014],[.128*i,-.363,.015],
   [.171*i+.032,-.513+.02*sin(k),.048*cos(k)]],.011,k%2?0xff7350:coral,.007,8)
 }
 gem(fringe,[0,-.057,0],.044,.082,.044,bright,gold)
 const silk=fringe.mesh('Silk tassel',new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true}))
 silk.position.set(.566,-.066,.158)
 root.add(silk)
 // A foaming current rolls across the front foot then winds behind the flask.
 const stream=new Surface()
 const wave=(t:number,v:number):Point=>{
  const a=3.71*t-1.95,w=(.04+.03*sin(PI*t))*sin(PI*(.06+.94*t))
  return [.77*sin(a),-.609+.207*sin(a)-.054*cos(2*a)+v*w,.529*cos(a)+.013*v]
 }
 for(let i=0;i<34;i++){
  const a=i/34,b=(i+1)/34
  for(const k of sides)
   stream.quad(wave(a,0),wave(b,0),wave(b,k),wave(a,k),k<0?cerulean:aqua)
  stream.quad(wave(a,.8),wave(b,.8),wave(b,1.15),wave(a,1.15),pearl)
 }
 for(const s of sides){
  const p=(t:number,k:number):Point=>{
   const a=2.69*t,w=.062*sin(PI*t)*k
   return [s*(.425+.364*sin(a)+w),-.621+1.159*t+.091*sin(5*t+s*.61)+s*.045+w*.62,-.29+.472*t+w]
  }
  for(let j=0;j<26;j++){
   const a=j/26,b=(j+1)/26
   stream.quad(p(a,-1),p(b,-1),p(b,.53),p(a,.53),a<.4?cerulean:a<.72?aqua:ice)
   stream.quad(p(a,.53),p(b,.53),p(b,1),p(a,1),pearl)
  }
  for(let j=0;j<5;j++){
   const w=j%2?.016:.03
   gem(stream,[s*(.525+.33*sin(.58*j)),.623-.088*j+.047*s,.074*cos(j)],w,w*1.58,w,ice,aqua)
   gem(stream,[s*(.625+.285*cos(.533*j)),.087-.091*j+.059*s,.24*sin(j)],w*.8,w,w*.8,ice,aqua)
  }
 }
 const flow=stream.mesh('Spring currents',glow)
 root.add(flow)
 finish()
 return {root,update(time:number,pulse:number){
  silk.rotation.z=.093+.137*sin(2.38*time)
  flow.rotation.y=.218*sin(1.7*time)
  flow.position.y=.041*sin(2.42*time)+.087*pulse
  glow.color.setScalar(.97+.093*sin(time*3)+.39*pulse)
 }}
}

export function supportRelic(id:number){
 switch(id){
  case 3:return hourglass()
  case 4:return sunwheel()
  case 5:return spring()
  default:throw new RangeError('Unknown support relic '+id)
 }
}
