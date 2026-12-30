import * as T from 'three'
import {arc,ash,brass,cos,edge,gold,ink,jade,PI,sin,slate,smooth,sprinkle,stationKit,type Kit,type Motion} from './trainingStationKit'

const ember=0xff7517,flame=0xffdb5c,steel=0xb4bdc9,wood=0x813821,aqua=0x53f5ff
function forge(k:Kit):Motion{
 const {root,ranks,box,put,rod,orb,curve,group,halo}=k
 const hearth=group('furnace',0,0,-.76)
 hearth.userData.fixed=true
 // Arched stone hearth, glowing voussoirs and swept glazed tiles.
 box(hearth,ink,0,1,0,2.66,1.54,1.06)
 box(hearth,slate,0,1.96,0,2.78,.42,1.13)
 box(hearth,brass,0,.37,.76,1.96,.26,.67)
 for(let j=0;j<11;j++){
  const a=(j+.5)*PI/11
  box(hearth,j%2?ash:slate,.82*cos(a),1+.82*sin(a),.56,.32,.216,.26,0,a)
  box(hearth,brass,1.04*cos(a),1+1.04*sin(a),.57,.115,.292,.21,0,a)
 }
 box(hearth,0x9b2910,0,.72,.533,1.33,.55,.034,0,0,true)
 put(hearth,new T.CircleGeometry(.66,24,0,PI).translate(0,1,.552),0x9b2910,true)
 const fire=group('coals',0,.44,.73,hearth)
 for(let j=-6;j<=6;j++){
  const x=j*.097,h=.48+.54*(1-Math.abs(j)/6)+.11*sin(j*9)
  rod(fire,ember,[x,0,0],[x+.06,h,-.05],.189,.004,true)
  rod(fire,flame,[x,.03,.13],[x-.05,h*.79,.09],.125,.001,true)
  orb(hearth,j%2?ember:flame,x,.51,1,.105,true)
 }
 const heat=halo(hearth,0xff7133,0,.91,1.14,3.4)
 for(const s of [-1,1]){
  for(let j=0;j<3;j++)box(hearth,slate,s*.82,.59+.16*j,.58,.32,.142,.28)
  box(hearth,wood,s*1.37,1.31,.54,.225,2.13,.25)
  for(const y of [.41,.6,1.97,2.27])box(hearth,gold,s*1.37,y,.54,.27,.105,.31)
  box(hearth,brass,s*1.14,2.08,.62,.11,.99,.15,0,-s*.78)
  for(const z of [-1,1]){
   const path=(y:number)=>[[0,y+.26,z*.6],[s*.98,y,z*.91],[s*1.71,y+.12,z*1.12],[s*1.97,y+.43,z*1.13]] as [number,number,number][]
   curve(hearth,gold,path(2.49),.071)
   curve(hearth,edge,path(2.56),.02)
   orb(ranks[1],edge,s*1.95,2.89,z*1.13-.76,.119)
  }
  // Cord, agate and red tassel hanging from each outer eave.
  rod(ranks[1],gold,[s*1.726,2.59,.36],[s*1.726,2.179,.36],.023)
  orb(ranks[1],gold,s*1.726,2.198,.36,.099)
  orb(ranks[1],0xc5201e,s*1.726,2.198,.421,.061)
  rod(ranks[1],0xaf1712,[s*1.726,2.111,.36],[s*1.726,1.771,.36],.038,.113)
  // Gilded chisels standing beside the forge.
  for(let i=0;i<3;i++){
   const x=s*(1.58+i*.123)
   rod(root,wood,[x,.26,-.21],[x+s*.13,1.32+i*.2,-.56],.049)
   rod(root,steel,[x+s*.13,1.32+i*.2,-.56],[x+s*.13,1.72+i*.2,-.68],.091,.042)
   orb(root,gold,x+s*.13,1.32+i*.2,-.56,.095)
  }
  box(root,brass,s*1.75,.66,-.3,.53,.11,.48)
 }
 for(let j=-12;j<=12;j++){
  const u=Math.abs(j)/12,x=j*.143,y=3.18+.27*u**4,z=.62+.48*u
  for(const s of [-1,1]){
   rod(hearth,0x195168,[x,y,0],[x,2.47+.18*u**4,z*s],.108,.118)
   rod(hearth,0x347488,[x,y+.084,0],[x,2.53+.18*u**4,z*s],.039)
  }
  orb(hearth,gold,x,2.465+.18*u**4,z,.069)
 }
 curve(hearth,gold,[[-1.9,3.67,0],[-1.56,3.41,0],[0,3.29,0],[1.56,3.41,0],[1.9,3.67,0]],.082)
 for(const s of [-1,1]){
  curve(ranks[2],edge,[[0,3.39,-.76],[s*.24,3.65,-.76],[s*.56,3.72,-.76],[s*.77,3.92,-.76]],.061)
  rod(ranks[2],gold,[0,3.346,-.76],[s*.368,3.72,-.76],.047)
  rod(ranks[2],gold,[s*.368,3.72,-.76],[0,4.099,-.76],.047)
 }
 put(ranks[2],new T.OctahedronGeometry(.322).translate(0,3.72,-.76),ember,true)
 put(ranks[2],new T.OctahedronGeometry(.145).translate(0,3.72,-.561),flame,true)
 // Forged steel anvil, glowing ingot and a suspended hammer pivoting at the grip.
 const anvil=group('anvil',0,0,1.12)
 anvil.userData.fixed=true
 box(anvil,ink,0,.36,0,1.54,.21,.86)
 box(anvil,gold,0,.467,0,1.45,.046,.8)
 const profile=new T.Shape()
 profile.moveTo(-.65,.49);profile.quadraticCurveTo(-.2,.84,-.9,1.06)
 profile.lineTo(-.9,1.24);profile.lineTo(.78,1.24);profile.lineTo(.78,1)
 profile.quadraticCurveTo(.26,.8,.63,.49)
 put(anvil,new T.ExtrudeGeometry(profile,{depth:.54,bevelThickness:.035,bevelSize:.026,bevelSegments:2}).translate(0,0,-.27),slate)
 rod(anvil,steel,[-.92,1.134,0],[-1.38,1.212,0],.145,.016)
 box(anvil,steel,-.06,1.274,0,1.75,.065,.655)
 box(anvil,ember,-.02,1.365,0,1.02,.115,.281,0,0,true)
 box(anvil,flame,-.03,1.426,0,.73,.014,.221,0,0,true)
 box(ranks[0],gold,0,.826,1.444,.289,.289,.051,0,PI/4)
 box(ranks[0],flame,0,.826,1.478,.162,.162,.031,0,PI/4,true)
 const hammer=group('hammer',1.39,1.71,1.12)
 rod(hammer,wood,[-1.73,0,0],[.18,0,0],.103,.074)
 for(let j=0;j<9;j++)rod(hammer,j%2?brass:gold,[-j*.07,0,0],[-j*.07+.05,0,0],.092)
 box(hammer,ink,-1.39,0,0,.7,.474,.51)
 for(const s of [-1,1]){
  box(hammer,steel,-1.39,s*.258,0,.682,.052,.5)
  box(hammer,gold,-1.39+s*.25,0,0,.075,.55,.527)
 }
 box(hammer,gold,-1.39,0,.258,.263,.263,.035,0,PI/4)
 box(hammer,ember,-1.39,0,.28,.158,.158,.021,0,PI/4,true)
 const flash=halo(root,0xff9e37,0,1.55,1.54,2.9)
 const dust=sprinkle(k,'hammer sparks',32)
 return (time,demo,success)=>{
  const t=success>=0?success*2:demo*3
  const p=t-Math.floor(t),swing=t<0?0:smooth(p,.01,.31)-smooth(p,.31,.88)
  hammer.rotation.z=-.88*(1-swing)+.048*sin(time*1.6)*(1-swing)
  fire.scale.y=.93+.057*sin(time*13)+.033*cos(time*24)
  heat.material.opacity=.83+.06*sin(time*9)
  const f=p-.31
  flash.material.opacity=t>=0&&f>=0?Math.exp(-f*12):0
  if(t<0||f<0){dust.show(0);return}
  for(let j=0;j<32;j++){
   const a=j*2.4,r=f*(.8+1.54*cos(j*3)**2)
   dust.point(j,j%2?edge:ember,r*sin(a),1.48+f*(3+3*cos(j)**2-7*f),1.14+r*cos(a),.026*(1-f),.08*(1-f))
  }
  dust.show(32)
 }
}

function fountain(k:Kit):Motion{
 const {root,ranks,put,rod,orb,curve,group,halo,rim,drum}=k
 drum(root,ink,.34,1.98,.21,1.84)
 drum(root,jade,.51,1.84,.19,1.78)
 drum(root,brass,.659,1.78,.126,1.92)
 drum(root,0x0b648a,.729,1.83,.064,1.86,48,true)
 rim(root,gold,.715,1.833,.089)
 rim(root,edge,.792,1.829,.02)
 rim(root,0x59dcff,.762,1.729,.009,true)
 rim(root,gold,.435,1.885,.035)
 const ripples=[0,1,2].map(i=>{
  const node=group('wave-'+i,0,.77,0)
  rim(node,i===0?0xe0ffff:aqua,0,1,.012,true)
  return node
 })
 const mist=sprinkle(k,'fountain spray',48)
 for(let i=0;i<8;i++){
  const a=i*PI/4
  curve(root,gold,[[0,.37,2.03],[0,.71,2.04],[0,.85,1.86],[0,.82,1.737]],.066,false,a)
  for(const s of [-1,1]){
   curve(root,edge,[[0,.63,2.072],[s*.154,.574,2.001],[s*.207,.43,1.986]],.024,false,a,8)
   curve(root,jade,[[s*.324,.735,1.874],[s*.321,.699,2.053],[s*.331,.242,2.155]],.047,true,a,8)
   curve(root,aqua,[[s*.341,.776,1.856],[s*.326,.728,2.08],[s*.331,.242,2.183]],.016,true,a,8)
  }
  orb(root,aqua,0,.625,2.11,.043,true,a)
  if(i%2===1){
   rod(ranks[0],gold,[0,.796,1.83],[0,1.018,1.83],.144,.054,false,a)
   put(ranks[0],new T.OctahedronGeometry(.104).scale(1,2,1).translate(0,1.183,1.83),aqua,true,a)
   for(const s of [-1,1])curve(ranks[1],edge,[[0,.94,1.83],[s*.188,1.111,1.83],[s*.14,1.29,1.83]],.029,false,a,8)
  }
 }
 // Unequal crystalline facets: broad shoulders, sharp tips, bright caustic edges.
 const gem=group('spirit crystal',0,2.48)
 const vertex=(i:number,y:number,r:number)=>new T.Vector3(r*sin(i*PI/3),y,r*cos(i*PI/3))
 function face(p:T.Vector3,q:T.Vector3,r:T.Vector3,c:number){
  const g=new T.BufferGeometry().setFromPoints([p,q,r])
  g.computeVertexNormals()
  put(gem,g,c,true)
 }
 const top=vertex(0,1.29,0),base=vertex(0,-1.21,0)
 for(let i=0;i<6;i++){
  const u=vertex(i,.484,.538),v=vertex(i+1,.484,.538)
  const p=vertex(i,-.378,.425),q=vertex(i+1,-.378,.425)
  face(u,v,top,[0x52ffff,0x28b7fe,0x47dafb][i%3])
  face(p,q,v,[0x30dce6,0x056cc7,0x2581bf][i%3])
  face(p,v,u,[0x064a8d,0x145684,0x19b4e2][i%3])
  face(base,q,p,[0x64ffff,0x13bdff,0xa4ffff][i%3])
  for(const [one,two] of [[top,u],[u,p],[p,base],[p,v],[v,u],[p,q]]){
   rod(gem,0xe4ffff,one.toArray(),two.toArray(),.011,.011,true,0,4)
  }
  rod(root,0x8dffff,[0,.766,0],[.075*sin(i*1.05),1.45,.075*cos(i*1.05)],.028,.002,true)
 }
 const orbit=group('tidal vortex',0,2.294)
 for(let j=0;j<2;j++){
  const tail=Array.from({length:20},(_,i):[number,number,number]=>[sin(i*.29),i*.073-.72,cos(i*.29)])
  curve(orbit,j?aqua:0xcaffff,tail,.018,true,j*PI,32)
  orb(orbit,0xfcffff,...tail[19],.066,true,j*PI)
 }
 const crown=group('lotus',0,1.151,0,ranks[2])
 for(let i=0;i<10;i++){
  const a=i*arc/10
  for(const s of [-1,1])curve(crown,edge,[[0,-.31,.11],[s*.167,-.12,.54],[0,.31,.821]],.027,false,a,9)
  rod(crown,aqua,[0,-.19,.32],[0,.25,.81],.092,.012,true,a)
 }
 const light=halo(root,0x22caff,0,2.51,.64,3.91)
 const spring=halo(root,0x38faff,0,.966,.38,2.13)
 return (time,demo,success)=>{
  const p=success>=0?success:demo,wave=p<0?0:sin(PI*p)
  gem.position.y=2.48+.116*sin(2.2*time)+.391*wave
  gem.rotation.y=.29*time+Math.max(p,0)*arc
  light.position.y=gem.position.y
  light.material.opacity=.39+.18*wave
  spring.material.opacity=.635+.22*wave
  orbit.visible=wave>.001
  orbit.rotation.y=Math.max(p,0)*arc*2
  orbit.scale.setScalar(.624+.544*wave)
  orbit.position.y=gem.position.y-.51+.418*wave
  ripples.forEach((node,i)=>node.scale.setScalar(.13+1.523*((i/3+time*.36+Math.max(0,p))%1)))
  for(let i=0;i<48;i++){
   const a=i*2.4+time*.23,t=(time*.49+i*.643+Math.max(0,p))%1,r=1.571-t*1.08
   const size=(i%2?.024:.037)*sin(t*PI)
   mist.point(i,i%3?aqua:0xd1ffff,sin(a)*r,.788+t*(1.36+1.83*wave),cos(a)*r,size,size*2.1)
  }
  mist.show(48)
 }
}

function armillary(k:Kit):Motion{
 const {root,ranks,put,rod,orb,curve,group,halo,rim,drum,box}=k
 const y=2.568
 drum(root,ink,.357,1.42,.249,1.32)
 rim(root,gold,.269,1.398,.05)
 rim(root,gold,.475,1.314,.061)
 drum(root,brass,.637,1.2,.226,.772)
 rim(root,edge,.573,1.102,.044)
 drum(root,ink,.789,.761,.14,.732)
 rim(root,gold,.857,.747,.046)
 drum(root,gold,.939,.399,.152,.285)
 for(let i=0;i<24;i++){
  const a=i*PI/12
  box(root,gold,0,.355,1.383,.095,.095,.039,a,PI/4)
  box(root,edge,0,.666,.994,.024,.031,.211,a)
  if(i%3)continue
  orb(ranks[0],ember,0,.355,1.421,.044,true,a)
  curve(root,gold,[[0,.64,1.106],[0,.826,.966],[0,.896,.73]],.047,false,a,9)
 }
 for(const s of [-1,1]){
  curve(root,brass,[[s*.441,.915,0],[s*1.251,1.246,0],[s*1.708,1.956,0],[s*1.755,y,0]],.083)
  curve(root,edge,[[s*.441,.915,.074],[s*1.251,1.246,.074],[s*1.708,1.956,.074],[s*1.755,y,.074]],.019)
  rod(root,gold,[s*1.44,y,0],[s*1.914,y,0],.099,.067)
  orb(root,gold,s*1.76,y,0,.181)
  orb(root,edge,s*1.783,y,.161,.066,true)
  curve(ranks[1],edge,[[s*1.694,1.94,0],[s*1.939,2.02,0],[s*2.025,2.24,0],[s*1.95,2.328,0]],.042)
  put(ranks[1],new T.OctahedronGeometry(.15).scale(1,1.83,1).translate(s*2.024,2.7,0),flame,true)
 }
 // A calibrated meridian nested around the ecliptic and equatorial rings.
 const rings=[1.489,1.241,.973].map((r,i)=>{
  const g=group('orbit-'+i,0,y)
  rim(g,brass,0,r,.093)
  for(const s of [-1,1])rim(g,edge,s*.069,r,.031)
  const n=i?24:48
  for(let j=0;j<n;j++){
   const a=j*arc/n
   box(g,j%4?gold:edge,0,0,r+.089,.028,j%4?.061:.152,.028,a,0,j%4===0)
  }
  orb(g,edge,0,0,r,.124)
  orb(g,0xffe09f,0,0,r+.09,.061,true)
  return g
 })
 const core=group('sun',0,y)
 put(core,new T.IcosahedronGeometry(.431,1),flame,true)
 orb(core,0xffffd4,0,0,.176,.321,true)
 const zodiac=group('zodiac',0,y,0,ranks[2])
 zodiac.rotation.x=PI*.5
 rim(zodiac,edge,0,1.92,.013,true)
 for(let i=0;i<12;i++){
  const a=i*PI/6
  rod(core,edge,[.38*cos(a),.38*sin(a),0],[.677*cos(a),.677*sin(a),0],.069,.001,true)
  if(i%2===0)orb(zodiac,edge,1.92*cos(a),0,1.92*sin(a),.103,true)
 }
 const solar=halo(root,0xffac35,0,y,.637,3.84)
 const orbit=sprinkle(k,'time streaks',40)
 return (time,demo,success)=>{
  const t=success>=0?success:demo,p=Math.max(0,t)
  const extra=arc*smooth(p,0,1),wave=sin(PI*p)
  rings[0].rotation.x=1.32+.241*sin(time*.63)+extra
  rings[1].rotation.set(-.262,.345*time+extra*2,.381)
  rings[2].rotation.set(.216*time+extra,0,.992)
  zodiac.rotation.y=-.25*time-extra
  core.rotation.z=.491*time+extra*3
  core.scale.setScalar(.93+.06*sin(3*time)+wave*.33)
  solar.material.opacity=.79+.21*wave
  for(let j=0;j<40;j++){
   const a=extra*2-j%20*.071+(j<20?0:PI),size=.067*wave*(1-j%20/20)
   orbit.point(j,j%3?edge:flame,1.942*sin(a),y+.711*cos(a),1.834*cos(a),size)
  }
  orbit.show(t>=0?40:0)
 }
}

const models={repair:forge,mana:fountain,haste:armillary}
export function trainingStation(branch:keyof typeof models){
 const k=stationKit(),move=models[branch](k),{root,ranks,dispose}=k
 root.name='training-'+branch
 const burst=sprinkle(k,'ascension',36)
 const bloom=k.halo(root,0xffcc66,0,1.44,1.938,4.1)
 k.bake()
 function pose(time:number,rank:number,demo:number,success:number,quiet:boolean){
  for(let j=0;j<ranks.length;j++)ranks[j].visible=j<rank
  move(quiet?0:time,quiet?-1:demo,quiet?-1:success,rank)
  const active=success>=0&&success<1
  bloom.visible=active
  bloom.material.opacity=quiet?.39:1-smooth(success,.06,.52)
  if(!active||quiet){burst.show(0);return}
  for(let i=0;i<36;i++){
   const p=Math.max(0,Math.min(1,success*1.4-i%4*.119))
   const a=i*2.4+p*.9,r=1.604+.516*fract(i*.633)+sin(p*PI)*.381
   const size=.044*sin(PI*p)
   burst.point(i,i%3?edge:0xe6ffff,r*sin(a),.31+p*(2.1+2*fract(i*.817)),r*cos(a),size,2.61*size)
  }
  burst.show(36)
 }
 pose(0,0,-1,-1,false)
 return {root,pose,dispose}
}
function fract(n:number){return n-Math.floor(n)}
