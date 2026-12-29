import * as T from 'three'
import type {Tower} from './command'
import {Finish,attach,polar,local,gold,pale,copper,bronze,wood,ebony,sin,cos,PI,tau,type Pt,type Section} from './towerCrownKit'

type Motion=(time:number,shot:number,load:number,low:boolean,quiet:boolean)=>void
type Crown={root:T.Group,muzzle:T.Group,level:number,animate:Motion[]}
const jade=0x1bde99,ivory=0xffedd1,rune=0xa1ffe2
const silver=0xd4ecff,blue=0x2b679b
const light={arrow:jade,thunder:0xd897ff,flame:0xffab28,ice:0x84efff}

function bearing(c:Crown,art:Tower){
 const {level,root}=c,seat=new Finish(),inlay=new Finish(),metal=art==='ice'?silver:gold
 const base=art==='ice'?blue:art==='thunder'?0x4b296a:art==='flame'?0x91290e:wood
 seat.drum(0,.695,.105,level===1?bronze:metal,.636)
 seat.drum(.105,.621,.119,base,.624)
 seat.drum(.222,.635,.067,level===1?copper:metal,.671)
 for(let i=0;i<12;i++){
  const p=polar(.625,.165,tau*i/12)
  seat.jewel(...p,.042,.055,level===1?copper:metal,4)
 }
 if(level>=2)inlay.arc(.628,.123,0,tau,.014,light[art])
 seat.mesh(root,'Bronze turntable')
 if(level>=2)inlay.mesh(root,'Inlaid bearing',true)
}

function ballista(c:Crown){
 const {level,root,muzzle,animate}=c,stand=new Finish(),limbs=new Finish(),bolts=new Finish()
 const goldEdge=level===1?copper:gold
 stand.drum(.288,.574,.262,wood,.42,12)
 stand.drum(.53,.444,.096,goldEdge,.494,12)
 stand.drum(.623,.462,.428,bronze,.368,12)
 for(let i=0;i<6;i++){
  const a=tau*i/6
  stand.sweep([[.449*sin(a),.308,.449*cos(a),.13],[.588*sin(a),.51,.588*cos(a),.093],[.401*sin(a),.79,.401*cos(a),.075],[.346*sin(a),.968,.346*cos(a),.028]],[cos(a),0,-sin(a)],wood,goldEdge)
 }
 const pivot=attach(root,'Spring carriage',0,1.284,0),rack=attach(pivot,'Sliding breech')
 const quiver=new Finish()
 for(const s of [-1,1]){
  const x=s*.38
  stand.sweep([[x,.65,0,.242],[x,1.19,0,.248],[x,1.434,0,.184],[x,1.484,0,.064]],[0,0,1],wood,goldEdge,bronze)
  stand.rod([x,1.29,0],[x*1.512,1.29,0],.271,bronze,.265,12)
  for(let j=0;j<12;j++){
   const a=j*PI/6,b=a+PI/6
   stand.rod([x*1.502,1.29+.244*cos(a),.244*sin(a)],[x*1.502,1.29+.244*cos(b),.244*sin(b)],.034,goldEdge)
  }
  stand.jewel(x*1.52,1.29,0,.119,.167,level===3?jade:goldEdge)
 }
 stand.mesh(root,'Carved yoke')
 // A stack of three separated limbs at the last tier. Their spans and
 // recurve angles differ, so the silhouette survives even from high above.
 const span=level===1?2.06:level===2?2.29:2.52
 const nArms=level===3?3:1
 const anchors:Pt[]=[]
 for(const s of [-1,1]){
  for(let j=0;j<nArms;j++){
   const w=span*(1-j*.135),rise=j===0?0:j===1?.525:-.453
   const at=(u:number,y:number,z:number):Pt=>[s*w*u,y+rise*u,z-.356*j*u]
   const limb:Section[]=[[...at(.034,0,.713),.197,.21],[...at(.326,.024,.643),.179,.185],[...at(.585,.07,.444),.16,.156],[...at(.789,.12,.126),.12,.115],[...at(.92,.174,-.304),.105,.094],[...at(1,.266,-.401),.062,.067]]
   limbs.sweep(limb,[0,1,0],j===1?0x9b4814:wood,goldEdge,level>1?copper:0xad5828)
   const tip=at(1,.266,-.401)
   limbs.jewel(...tip,.096,.133,goldEdge)
   anchors.push(tip)
   for(const u of [1,3,4]){
    const a=limb[u],x=a[0],y=a[1],z=a[2],h=a[3]*1.085
    limbs.rod([x,y-h,z],[x,y+h,z],h*.98,u===1?bronze:goldEdge,h,8)
    limbs.jewel(x,y+h,z,.088,.05,level===3?jade:pale)
   }
   if(level>=2){
    limbs.line([at(.096,.028,.916),at(.33,.044,.846),at(.58,.081,.626),at(.803,.126,.243),at(.96,.173,-.238)],.024,pale)
    for(let k=0;k<3;k++){
     const u=.34+.138*k
     limbs.sweep([[...at(u,.136,.769-.92*(u-.34)),.064],[...at(u+.076,.246,.727-.94*(u-.34)),.042],[...at(u+.162,.288,.591-1.08*(u-.34)),.004]],[0,1,0],gold,copper)
    }
   }
  }
 }
 limbs.sweep([[0,-.076,-1.741,.324,.267],[0,-.044,-1.379,.342,.278],[0,.022,-.571,.237,.169],[0,.019,.84,.24,.166],[0,.021,1.332,.19,.129]],[1,0,0],wood,goldEdge,copper)
 for(const z of [-1.65,-.42,.728,1.257])limbs.rod([0,0,z-.058],[0,0,z+.058],z< -1?.346:.274,bronze,z< -1?.349:.277,8)
 const lanes=level===2?[-.235,.235]:[0]
 for(const x of lanes){
  for(const s of [-1,1]){
   limbs.rod([x+s*.142,.152,-1.629],[x+s*.142,.152,1.315],.068,goldEdge,.066,6)
   limbs.rod([x+s*.129,.112,-1.61],[x+s*.129,.112,1.317],.107,wood,.103,6)
  }
  const tip=level===3?2.452:2.282
  bolts.rod([x,.273,-1.49],[x,.273,tip-.385],.056,level===3?0x44dfb0:ivory,.054)
  for(let i=0;i<3;i++)bolts.rod([x,.273,tip-.646+.084*i],[x,.273,tip-.588+.084*i],.092,copper,.087)
  bolts.sweep([[x,.273,tip-.58,.045],[x,.273,tip-.53,.222,.119],[x,.273,tip-.31,.174,.117],[x,.273,tip,.001]],[1,0,0],level===3?jade:0x83aabb,level===3?rune:ivory,level===3?0x009478:0x435566)
  for(const s of [-1,1])bolts.tri([x,.273,-1.47],[x,.273,-.951],[x+.133*s,.389,-1.392],level===3?jade:pale)
 }
 // A flared quiver and individually fletched darts at the back of the stock.
 const at=(x:number,y:number,z=0):Pt=>[x,y,z-1.3-y*.32]
 quiver.sweep([[...at(0,-.243),.312,.227],[...at(0,.42),.386,.245],[...at(0,.728),.425,.258]],[1,0,0],wood,copper,bronze)
 for(const y of [-.18,.52,.694])quiver.rod(at(0,y-.052),at(0,y+.049),.367+.079*y,goldEdge,.374+.079*y,8)
 const count=2*level+1
 for(let i=0;i<count;i++){
  const t=i/(count-1)-.5,x=.94*t,y=1.716-.51*Math.abs(t),z=i%2?.098:-.081
  quiver.rod(at(.639*x,.69,z),at(x,y-.117,z),.034,ivory,.037)
  quiver.sweep([[...at(x*.786,y-.559,z),.036],[...at(x*.928,y-.323,z),.083],[...at(x,y-.112,z),.036]],[1,0,0],ivory,bronze)
  quiver.sweep([[...at(x,y-.136,z),.036],[...at(x,y-.097,z),.063],[...at(x,y,z),.001]],[1,0,0],level===1?copper:jade,rune)
 }
 quiver.mesh(rack,'Fletched quiver')
 limbs.mesh(rack,'Recurved limbs')
 const cartridge=bolts.mesh(rack,'Loaded arrow rails',level===3)
 rack.add(muzzle)
 muzzle.position.set(0,.273,level===3?2.45:2.28)
 const string=new Finish()
 for(const tip of anchors)string.rod(tip,[0,.279,-1.453],level===3?.017:.026,pale,level===3?.017:.029,4)
 const cable=string.mesh(rack,'Bowstrings')
 const pos=(cable.geometry.getAttribute('position') as T.BufferAttribute).setUsage(T.DynamicDrawUsage)
 const original=pos.array.slice()
 let oldDraw=0
 animate.push((_t,shot,load,_low,quiet)=>{
  const travel=quiet?0:shot
  rack.position.z=-.247*travel
  pivot.rotation.x=.092*travel
  cartridge.visible=quiet||shot<.08
  const draw=quiet?0:Math.max(0,(1-load)*travel)
  if(draw===oldDraw)return
  oldDraw=draw
  for(let j=0;j<pos.count;j++)if(original[3*j+2]<-1.238)pos.setZ(j,original[3*j+2]+draw*1.947)
  pos.needsUpdate=true
 })
}

function lotus(c:Crown,ice:boolean){
 const {root,level}=c,rim=ice?silver:gold,petals=new Finish()
 const body=ice?blue:copper
 petals.drum(.28,.4,.279,body,.751,20)
 petals.drum(.529,.76,.073,rim,.768,20)
 petals.drum(.595,.754,.056,ice?0x83efff:0xe43408,.78,20)
 if(level>1){
  for(let j=0;j<(level===3?2:1);j++)for(let i=0;i<8;i++){
   const a=tau*(i+.5*j)/8
   const at=(r:number,y:number)=>polar(r,y,a)
   const tip=j?1.088:1.223,ht=(j?.776:1.127)+(level===3?.087:0)
   petals.sweep([[...at(.347,.292),.105],[...at(.685,.424),.326],[...at(.862,.64),.378],[...at(.981,(ht+.598)*.5),.233],[...at(tip,ht),.001]],[cos(a),0,-sin(a)],body,rim,ice?0x90cefe:0xe78a22)
   const curl=(r:number,y:number,x:number)=>local([x,y,r],a)
   if(!j){
    for(const s of [-1,1])petals.line([curl(.804,.51,0),curl(1.02,.647,s*.161),curl(1.083,.757,s*.137),curl(1.095,.755,s*.049)],.021,rim,4)
    petals.jewel(...at(.944,.569),.047,.084,rim)
   }
  }
 }
 petals.mesh(root,ice?'Frost reliquary':'Lotus censer')
}

function fire(c:Crown){
 lotus(c,false)
 const {level,root,muzzle,animate}=c,flame=new Finish(),phoenix=new Finish()
 const reds=[0xd72109,0xff5109,0xff9719,0xffe84d,0xfffee0]
 const spiral=attach(root,'Furnace',0,.587)
 // Front and back flame tongues wind around a solid yellow plume. Each
 // sliver narrows into a separate curl at the end rather than a round blob.
 const height=2.413
 for(let j=0;j<5;j++){
  const a=j*tau/5,l=j===0?1:.69-.038*j
  const path:Section[]=[]
  for(let k=0;k<10;k++){
   const t=k/9,w=(.632-.051*j)*(1-t**1.61)*(.531+.49*sin((t**.72)*PI))
   const r=j===0?0:.427*(1-t*.76),phase=a+t*(level===1?1.82:3.95)
   const x=r*sin(phase)+(.079+.263*t)*sin(t*9.827-.498)
   const z=r*cos(phase)+.134*t*sin(t*tau+.56*j)
   path.push([x,height*t*l,z,w,w*.823])
  }
  flame.sweep(path,[1,0,0],reds[j===0?2:1],reds[j===0?4:2],reds[j?0:1])
 }
 const tongues=level===1?6:10
 for(let i=0;i<tongues;i++){
  const a=i*tau/tongues,path:Section[]=[]
  const l=1.18+.864*(.5+.5*cos(8.12*i))
  for(let k=0;k<=8;k++){
   const t=k/8,r=(.47+.398*sin(PI*(t+.05)))*(1-.098*t)
   const q=polar(r,t*l,a+t*(level===1?.58:1.804)+.316*sin(8*t))
   path.push([...q,(k===0?.093:.213)*(1-.977*t),.124*(1-.995*t)])
  }
  flame.sweep(path,[cos(a),0,-sin(a)],reds[i%3],reds[3+i%2],reds[2+i%2])
 }
 for(let i=0;i<5;i++){
  const a=i*tau/5
  const ribbon:Section[]=[]
  for(let j=0;j<=9;j++){
   const t=j/9
   ribbon.push([...polar(.79+.134*sin(t*PI),.125+t*(1.108+.675*sin(2.803*i)),a+.89*t+.176*sin(9*t)),.076*(1-t),.056*(1-t)])
  }
  flame.sweep(ribbon,[cos(a),0,-sin(a)],reds[3],reds[4])
 }
 flame.mesh(spiral,'Spiralling fire',true)
 if(level===3){
  // Pairs of overlapping flight feathers with red trailing edges. The neck
  // and two crests project in front of the flame so the bird reads in profile.
  for(const s of [-1,1]){
   for(let j=0;j<7;j++){
    const t=j/6,q=1.918-.52*t,top=2.264-1.29*t
    phoenix.sweep([[s*.166,.671,.415,.121],[s*.664,.893-.16*t,.314,.207],[s*(.936+.161*t),1.217-.512*t,.211,.216],[s*(q-.266),top-.371+.362*t,.15,.138],[s*q,top,.004,.002]],[0,1,0],reds[j%2],reds[3],reds[2])
    phoenix.sweep([[s*.399,.658,.619,.097],[s*.746,.869-.256*t,.54,.143],[s*1.052,1.235-.71*t,.469,.089],[s*(q-.389),top-.285+.288*t,.207,.003]],[0,1,0],reds[2],reds[4],reds[3])
   }
   // Swept crown feathers, a dark cheek border and a contrasting eye.
   phoenix.sweep([[.071*s,1.773,1.288,.148],[.313*s,2.026,1.114,.124],[.426*s,2.314,.924,.001]],[1,0,0],reds[0],reds[4],reds[2])
   phoenix.sweep([[.148*s,1.747,1.328,.123],[.396*s,1.946,1.083,.102],[.67*s,2.138,.937,.001]],[0,1,0],reds[0],reds[3])
   phoenix.sweep([[.108*s,1.617,1.619,.049],[.246*s,1.621,1.462,.083],[.326*s,1.743,1.223,.071],[.374*s,1.874,1.046,.001]],[0,1,0],0x9e260c,reds[1],0xac1a0d)
   phoenix.jewel(s*.225,1.761,1.551,.098,.098,0x631812)
   phoenix.jewel(s*.277,1.786,1.592,.039,.04,ivory)
   phoenix.sweep([[.083*s,1.807,1.735,.058],[.222*s,1.89,1.508,.072],[.384*s,2.039,1.201,.001]],[1,0,0],reds[3],reds[4])
   for(let k=0;k<3;k++)phoenix.sweep([[s*.246,.75+.152*k,1.031,.109],[s*.43,1.003+.093*k,1.056,.085],[s*(.724+.169*k),1.091+.153*k,.845,.001]],[0,1,0],reds[1],reds[4],reds[3])
  }
  phoenix.sweep([[0,.213,.515,.236],[0,.649,.848,.44],[0,1.112,1.041,.263],[0,1.387,1.048,.193],[0,1.651,1.242,.306],[0,1.736,1.413,.297],[0,1.709,1.682,.167]],[1,0,0],reds[2],reds[4],reds[3])
  phoenix.sweep([[0,1.691,1.529,.187],[0,1.696,1.778,.154],[0,1.604,1.976,.086],[0,1.401,2.039,.001]],[1,0,0],0xb4430b,reds[3],reds[2])
  phoenix.sweep([[0,1.608,1.576,.131],[0,1.54,1.849,.077],[0,1.436,1.954,.001]],[1,0,0],0x70130b,reds[1],reds[0])
  phoenix.mesh(spiral,'Phoenix pinions',true)
 }
 spiral.add(muzzle)
 muzzle.position.set(0,level===3?1.461:1.303,level===3?1.975:.56)
 const geo=spiral.children[0] as T.Mesh
 const pos=(geo.geometry.getAttribute('position') as T.BufferAttribute).setUsage(T.DynamicDrawUsage),initial=pos.array.slice()
 let last=-1
 animate.push((t,shot,load,low,quiet)=>{
  spiral.scale.y=quiet?1:1+.036*load-.19*shot
  spiral.rotation.z=quiet?0:.032*sin(3.3*t)
  const time=low?Math.floor(t*12)/12:t
  if(time===last)return
  last=time
  for(let j=0;j<pos.count;j++){
   const u=j*3,y=initial[u+1]
   pos.setX(j,initial[u]+.073*y*sin(y*3.741-5*time))
   pos.setZ(j,initial[u+2]+.045*y*sin(y*2.924-6*time))
  }
  pos.needsUpdate=true
 })
}

function frost(c:Crown){
 const {level,root,muzzle,animate}=c
 let planes=new Finish(),seams=new Finish()
 lotus(c,true)
 // Four belts break a flat prism into a refracted upper and lower cut.
 // The gem points local +Y and individual petals tilt along a radial plane.
 function shard(a:number,offset:number,base:number,tilt:number,h:number,r:number){
  const at=(u:number,v:number,w:number):Pt=>local([u,base+v*cos(tilt)-w*sin(tilt),offset+v*sin(tilt)+w*cos(tilt)],a)
  const point=(i:number,y:number,f:number,twist=0):Pt=>at(sin(tau*i/6+twist)*f*r,y*h,cos(tau*i/6+twist)*f*r)
  const bottom=at(0,0,0),tip=at(0,h,0)
  const ice=[0x1363b0,0x42c9ff,0x0c65a6,0x62cfff,0x1a8cde,0x1668b7]
  for(let i=0;i<6;i++){
   const q=point(i,.413,1),b=point(i+1,.413,1),d=point(i,.527,.862,.342),e=point(i+1,.527,.862,.342)
   planes.tri(bottom,b,q,ice[i],.342,.97,1.536)
   planes.tri(q,b,d,ice[(i+3)%6],1.784,.518,1.26)
   planes.tri(d,b,e,ice[i],.62,1.134,.789)
   planes.tri(tip,d,e,ice[i],2.159,.683,1.254)
   const w=.009+r*.031
   seams.line([bottom,q,d,at(0,h-.02,0)],w,0xa2f7ff,4)
   if(r>.26)seams.line([q,b,d],w*.52,silver,4)
  }
 }
 if(level===1)shard(0,0,.518,0,2.482,.648)
 else if(level===2){
  shard(0,0,.593,0,2.407,.53)
  for(const s of [-1,1])shard(s*PI/2,.142,.56,.744,1.834,.402)
 }else{
  for(let k=0;k<2;k++)for(let i=0;i<8;i++){
   shard((i+k*.5)*tau/8,.168,.581,k?1.1:.724,k?1.517:1.643,k?.234:.27)
  }
  planes.mesh(root,'Two rows of ice petals',true)
  seams.mesh(root,'Silver crystal edges',true)
  planes=new Finish();seams=new Finish()
  shard(0,0,1.497,0,1.503,.308)
  const gem=planes.mesh(root,'Hanging frost diamond',true),lines=seams.mesh(root,'Crown highlights',true)
  gem.add(muzzle)
  animate.push((time,shot,load,_low,quiet)=>{
   gem.position.y=lines.position.y=quiet?0:.078*sin(time*2.15)+.108*load-.179*shot
   gem.rotation.y=lines.rotation.y=time*.43
  })
 }
 if(level<3){
  planes.mesh(root,'Sapphire faces',true)
  seams.mesh(root,'Crystal caustic lines',true)
  root.add(muzzle)
 }
 muzzle.position.set(0,level===3?2.166:1.598,0)
}

function thunder(c:Crown){
 const {root,level,animate,muzzle}=c
 const y=level===1?2.373:level===2?2.269:1.819
 const radius=level===1?.627:level===2?.731:.774
 const pedestal=new Finish(),runic=new Finish(),arcs=new Finish()
 const stem=level===1?1.368:.818
 pedestal.drum(.281,.432,stem-.342,0x352449,.282,10)
 pedestal.drum(stem-.095,.338,.176,copper,.492,12)
 pedestal.drum(stem+.068,.493,.086,gold,.517,16)
 runic.drum(stem+.149,.396,.019,0xb26aff,.401,12)
 for(let i=0;i<6;i++)pedestal.rod(polar(.435,.325,i*PI/3),polar(.285,stem-.028,i*PI/3),.047,gold,.032)
 const contacts:Pt[]=[]
 if(level>=2){
  for(let i=0;i<3;i++){
   const a=i*tau/3+PI+(level===2?.374:0)
   const at=(r:number,y:number,x=0)=>local([x,y,r],a)
   const path:Section[]=[
    [...at(.389,.319),.22],[...at(.725,.576),.17],[...at(1.124,1.047),.129],
    [...at(1.329,1.647),.174],[...at(1.243,2.115),.164],[...at(level===2?1.163:.958,2.597),.004]
   ]
   pedestal.sweep(path,[cos(a),0,-sin(a)],0xa65518,gold,pale)
   for(const s of [-1,1]){
    pedestal.line([at(.644,.636,.119*s),at(1.047,1.08,.112*s),at(1.258,1.649,.142*s),at(1.192,2.097,.123*s),at(level===2?1.182:.982,2.521,.021*s)],.027,pale,4)
   }
   pedestal.jewel(...at(1.355,1.721),.21,.278,bronze)
   pedestal.jewel(...at(1.395,1.721),.169,.255,gold)
   runic.jewel(...at(1.494,1.721),.105,.182,0x8835f8)
   contacts.push(at(level===2?1.163:.968,2.581))
   if(level===2){
    // Each prong closes a short circuit from its jewel to the lower
    // hemisphere. A separate return stroke jumps down to the base.
    const path:Pt[]=[at(1.338,1.69),at(1.054,1.495,.062),at(.961,1.603,.085),at(.724,1.424,.115),at(.585,1.723,.15),at(.451,1.643,.147),at(.218,1.863,.09)]
    arcs.line(path,.061,0x892aff)
    arcs.line(path.map(([x,y,z])=>[x,y,z+.048]),.028,0xffe7ff,4)
    arcs.line([path[3],at(.481,1.289,.069),at(.534,1.153),at(.253,.969)],.034,0xd397ff,4)
   }
  }
 }else contacts.push([0,stem+.172,0])
 if(level===3){
  pedestal.jewel(0,2.751,0,.135,.249,gold,4)
  pedestal.jewel(0,2.752,.044,.13,.171,0x5c16b6,4)
  for(const s of [-1,1]){
   const orrery=attach(root,'Inclined celestial orbit',0,y,0),rim=new Finish()
   const r=s===1?1.291:1.073
   rim.arc(r,0,0,tau,.05,gold,48)
   rim.arc(r-.083,0,0,tau,.016,pale,48)
   for(let i=0;i<12;i++){
    const a=i*PI/6
    rim.jewel(...polar(r,0,a),.084,.125, i%3===0?0x8f4be1:copper,4)
    if(i%3===0)rim.jewel(...polar(r+.07,0,a),.055,.093,pale,4)
   }
   rim.mesh(orrery,'Gilt epicycle')
   animate.push((t,shot)=>{
    orrery.rotation.set(s*.21, s*(t*.726+.627),s*(.57+shot*.158),'YXZ')
   })
  }
 }
 pedestal.mesh(root,'Three lightning conductors')
 runic.mesh(root,'Lightning inlay',true)
 const pearl=attach(root,'Violet pearl',0,y)
 pearl.add(muzzle)
 const core=new T.SphereGeometry(radius,28,18)
 const tint=new Float32Array(core.attributes.position.count*3)
 const col=new T.Color(),purple=new T.Color(0xc96aff),white=new T.Color(0xffedff),pos=core.attributes.position
 for(let i=0;i<pos.count;i++){
  const x=pos.getX(i)/radius,y=pos.getY(i)/radius,z=pos.getZ(i)/radius
  const veins=sin(13*x+5*y+4*sin(6*y+z*7))+cos(8*y+z*17+3*sin(x*9))
  const factor=(1-Math.min(1,Math.abs(veins)))**6
  col.setHex(0x451599).lerp(purple,Math.max(0,.258*y+.42+.269*veins)).lerp(white,.97*factor)
  col.toArray(tint,i*3)
 }
 core.setAttribute('color',new T.BufferAttribute(tint,3))
 const pearlMesh=new T.Mesh(core,new T.MeshBasicMaterial({vertexColors:true,toneMapped:false}))
 pearlMesh.name='Storm plasma'
 pearl.add(pearlMesh)
 const fissures=new Finish()
 for(let i=0;i<5;i++){
  let prev:Pt|undefined
  for(let j=0;j<=14;j++){
   const a=tau*i/5+j*.082+.113*sin(i*8+j*9),h=PI*(j/14-.5)
   const point=polar(radius*1.046*cos(h),sin(h)*radius*.971,a)
   if(prev)fissures.rod(prev,point,.013,0xffddff,.013,4)
   prev=point
  }
 }
 fissures.mesh(pearl,'Forked pearl veins',true)
 contacts.forEach(([x,h,z],i)=>{
  let prev:Pt=[x,h,z]
  for(let j=1;j<=13;j++){
   const f=j/13,r=.202*sin(f*PI)
   const q:Pt=[x*(1-f)+r*sin(j*41.153+i),h*(1-f)+y*f+r*cos(j*18.403+i),z*(1-f)+r*sin(j*37.213+i)]
   arcs.rod(prev,q,.053,0xac56ff,.053,5)
   for(const s of [-1,1])arcs.rod([prev[0],prev[1],prev[2]+s*.046],[q[0],q[1],q[2]+s*.046],.021,0xffecff,.021,4)
   if(level===3&&j===4){
    const mid:Pt=[prev[0]+.17,prev[1]-.175,prev[2]+.238]
    arcs.line([prev,mid,[mid[0]-.112,mid[1]-.218,mid[2]+.192],[mid[0]-.034,mid[1]-.367,mid[2]+.32]],.025,0xe3a6ff)
   }
   prev=q
  }
 })
 if(level===3)for(const side of [-1,1]){
  const path:Pt[]=[[.981*side,2.561,.483],[1.368*side,2.445,.577],[1.296*side,2.271,.665],[1.558*side,2.16,.742],[1.456*side,1.926,.693],[1.688*side,1.581,.68],[1.442*side,1.44,.752],[1.5*side,1.164,.61],[1.293*side,1.036,.68],[1.391*side,.907,.635],[.992*side,.76,.567],[.81*side,.553,.655],[.522*side,.468,.304]]
  arcs.line(path,.047,0x963bff,5)
  arcs.line(path.map(([x,y,z])=>[x,y,z+.046]),.02,0xffedff,4)
  arcs.line([path[6],[1.242*side,1.283,.801],[1.098*side,1.349,.823],[.868*side,1.154,.762]],.023,0xffbaff,4)
 }
 const spark=arcs.mesh(root,'Forked discharge',true)
 const branches=(spark.geometry.getAttribute('position') as T.BufferAttribute).setUsage(T.DynamicDrawUsage),initial=branches.array.slice()
 let prior=-1
 animate.push((t,shot,load,low,quiet)=>{
  pearl.rotation.y=.354*t
  pearl.position.y=y+(quiet?0:.062*sin(t*2.345)-shot*.102)
  pearl.scale.setScalar(quiet?1:1-.107*shot+.064*load)
  const phase=Math.floor(t*(low?7:14))
  if(prior===phase)return
  prior=phase
  for(let j=0;j<branches.count;j++){
   const k=j*3,v=initial[k+1],a=initial[k],b=initial[k+2]
   branches.setX(j,a+.071*sin(v*9.62+phase*13.28+b*6))
   branches.setZ(j,b+.064*cos(v*19.31+phase*6.48+a*4))
  }
  branches.needsUpdate=true
 })
}

function aura(c:Crown,art:Tower){
 const {root,animate,level}=c
 if(level===1)return
 const glyph=new Finish(),tone=light[art]
 if(level===3){
  const r=art==='arrow'?1.32:1.45
  for(let i=0;i<8;i++){
   const a=i*PI/4
   glyph.arc(r,0,a+.078,a+PI/4-.078,.013,tone,7)
   const p=(u:number,t:number)=>polar(r+u,0,a+t)
   glyph.line([p(.151,0),p(0,.056),p(-.094,0),p(0,-.056),p(.151,0)],.021,tone,4)
   glyph.jewel(...p(0,0),.041,.076,pale,4)
   glyph.rod(p(-.071,.12),p(-.071,.465),.015,tone)
  }
 }
 for(let j=0;j<(level===2?21:38);j++){
  const point=polar((art==='arrow'?1.41:1.007)+.217*(1+sin(j*18.07)),.027+1.942*(j*.618%1),j*2.399)
  glyph.jewel(...point,.012+.023*(j%4)/3,.037+.053*(j%3)/2,j%4?tone:ivory,4)
 }
 const mesh=glyph.mesh(root,'Elemental breath',true)
 mesh.material.transparent=true
 mesh.material.depthWrite=false
 mesh.material.blending=T.AdditiveBlending
 animate.push((t,shot,load,low,quiet)=>{
  mesh.visible=!low
  mesh.rotation.y=.523*t
  mesh.material.opacity=(level===3?.71:.44)+.215*shot+.071*load
  mesh.position.y=.493+(quiet?0:.124*sin(t*2.3)+shot*.153)
 })
}

export function towerCrown(art:Tower,level:number){
 const root=new T.Group()
 root.name='Autonomous '+art+' '+level
 const c:Crown={root,muzzle:attach(root,'Launch socket'),level,animate:[]}
 bearing(c,art)
 if(art==='arrow')ballista(c)
 else if(art==='thunder')thunder(c)
 else if(art==='flame')fire(c)
 else frost(c)
 aura(c,art)
 function update(time:number,quiet:boolean,low:boolean,age:number){
  const t=quiet?0:time
  const kick=age>=0&&age<.54?Math.exp(-age*5.28):0
  const load=age>1.52&&age<2?(age-1.52)/.48:0
  for(const move of c.animate)move(t,kick,load,low,quiet)
 }
 update(0,true,false,2)
 return {root,muzzle:c.muzzle,update}
}
