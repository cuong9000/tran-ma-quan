import * as T from 'three'
import {Surface} from './gateCitadel'

type Point=[number,number,number]
type Cut=[number,number,number,number]
const sides=[-1,1],{sin,cos,PI,hypot}=Math
const gold=0xffb54d,pale=0xffe7a1,umber=0x933d12,black=0x271a31,ivory=0xfff4ce
const jade=0x00c7a7,mint=0x84fff5

// Sweep a ridged, double-bevelled section along the outline. The two
// burnished edges read even when the card is less than 100 pixels across.
function bevel(b:Surface,cuts:Cut[],tint:number,edge=gold,depth=.52){
 const rings=cuts.map(([x,y,z,r],i)=>{
  const a=cuts[Math.max(0,i-1)],c=cuts[Math.min(cuts.length-1,i+1)]
  const dx=c[0]-a[0],dy=c[1]-a[1],l=r/hypot(dx,dy)
  return [[0,1],[.79,.32],[1,0],[.72,-.48],[0,-.76],[-.72,-.48],[-1,0],[-.79,.32]]
   .map(([u,v]):Point=>[x+u*l*dy,y-u*l*dx,z+v*r*depth])
 })
 const colour=[tint,edge,edge,tint,tint,edge,edge,tint]
 const light=[.67,1.33,.68,.72,.96,.66,1.15,1.27]
 for(let i=1;i<rings.length;i++)for(let j=0;j<8;j++){
  const a=rings[i-1],c=rings[i],k=(j+1)%8
  b.quad(a[j],c[j],c[k],a[k],colour[j],light[j])
 }
}
function wire(b:Surface,p:Point[],r:number,c:number,n=6){
 for(let i=1;i<p.length;i++)b.rod(p[i-1],p[i],r,c,r,n)
}
function loop(b:Surface,x:number,y:number,z:number,rx:number,ry:number,r:number,c:number,tilt=0){
 const at=(a:number):Point=>[x+rx*cos(a),y+ry*sin(a)*cos(tilt),z+ry*sin(a)*sin(tilt)]
 for(let j=0;j<32;j++)b.rod(at(j*PI/16),at((j+1)*PI/16),r,c,r,6)
}
function stone(b:Surface,x:number,y:number,z:number,w:number,h:number,c:number){
 bevel(b,[[x,y-h,z,.001],[x,y-h*.19,z,w],[x,y,z,1.1*w],[x,y+h,z,.001]],c,ivory,.94)
}
function kit(name:string){
 const root=new T.Group()
 root.name=name
 const metal=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,metalness:.54,roughness:.265,emissive:0x231108})
 const gem=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false,side:T.DoubleSide})
 const fire=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false,side:T.DoubleSide})
 const b=new Surface(),g=new Surface(),hot=new Surface()
 function bake(){
  root.add(b.mesh('Carved bronze and gilt',metal),g.mesh('Crystal inlays',gem),hot.mesh('Spirit fire',fire))
 }
 function light(t:number,pulse:number){
  fire.color.setScalar(.94+.17*sin(5*t)+pulse*.95)
  metal.emissiveIntensity=1+pulse*.83
 }
 return {root,b,g,hot,bake,metal,gem,fire,light}
}

function arrows(){
 const {root,b,g,hot,bake,metal,gem,light}=kit('Vạn Tiễn')
 // Recurved limbs with ridges, swept hooks and two strings drawn back to the nock.
 for(const s of sides){
  const p=(x:number,y:number,z=-.1):Point=>[s*x,y,z]
  const arm=(x:number,y:number,r:number,z=-.1):Cut=>[...p(x,y,z),r]
  bevel(b,[arm(.016,-.15,.06),arm(.24,-.011,.113),arm(.44,.025,.078),arm(.63,-.062,.069),
   arm(.74,-.221,.046),arm(.884,-.304,.048),arm(.967,-.24,.001)],0x137e77,pale,.84)
  bevel(b,[arm(.12,-.19,.039,-.04),arm(.314,-.028,.059,-.04),arm(.515,-.08,.048,-.04),
   arm(.686,-.263,.026,-.04),arm(.791,-.26,.001,-.04)],gold,pale)
  bevel(b,[arm(.39,.042,.023),arm(.55,.067,.062),arm(.695,.173,.001)],gold,pale)
  bevel(g,[arm(.19,-.001,.001,-.015),arm(.4,.029,.03,-.015),arm(.617,-.066,.009,-.015)],jade,mint)
  wire(g,[p(.895,-.289),p(0,-.886)],.009,mint)
  loop(b,s*.795,-.248,-.1,.063,.053,.021,gold)
  stone(hot,s*.795,-.248,-.049,.034,.042,mint)
 }
 const shafts:T.Group[]=[]
 for(const s of [-1,0,1]){
  const a=new Surface(),c=new Surface(),arrow=new T.Group()
  arrow.name='Jade arrow'
  const h=s?.88:1.047,y=h-.374
  a.rod([0,-.745,0],[0,h-.177,0],.037,0x225b56,.033,9)
  c.rod([0,-.676,.03],[0,h-.164,.03],.011,mint,.01)
  for(const v of [y-.035,y+.011,y+.048,-.474,-.688,-.729])
   a.rod([0,v,0],[0,v+.032,0],.051,v===y+.011?umber:gold,.05,10)
  for(const d of sides){
   // Feather vanes and a lanceolate barb on each side of the arrowhead.
   bevel(c,[[.018*d,-.395,0,.001],[.078*d,-.545,0,.044],[.09*d,-.653,0,.033],
    [.119*d,-.753,0,.002]],s?0x1abcb4:0x4ae2d6,ivory)
   for(let i=0;i<4;i++)a.rod([d*.035,-.48-i*.046,.022],[d*(.084+.012*i),-.535-i*.05,.022],.009,gold)
   bevel(a,[[0,h-.141,0,.003],[.098*d,h-.283,0,.051],[.177*d,h-.427,0,.001]],gold,pale)
  }
  bevel(c,[[0,y-.038,0,.001],[0,h-.228,0,.129],[0,h-.075,0,.046],[0,h,0,.001]],jade,mint,.87)
  bevel(c,[[0,y+.044,.107,.001],[0,h-.235,.115,.027],[0,h-.028,.027,.001]],0xe0fffb,ivory)
  arrow.position.z=s?0:.131
  arrow.rotation.z=-s*.712
  arrow.add(a.mesh('Nock and barbs',metal),c.mesh('Jade blade and fletching',gem))
  root.add(arrow);shafts.push(arrow)
 }
 // Raised ornament over the crossed shafts.
 loop(b,0,-.118,.196,.162,.162,.054,gold)
 loop(g,0,-.118,.241,.142,.142,.009,mint)
 stone(b,0,-.118,.255,.128,.265,gold)
 stone(hot,0,-.118,.334,.076,.177,jade)
 for(const s of sides)for(const d of sides)
  bevel(b,[[s*.091,-.118,.21,.036],[s*.199,-.118+d*.046,.202,.043],[s*.3,-.118+d*.124,.162,.001]],gold,pale)
 bake()
 return {root,update(t:number,pulse:number){
  light(t,pulse)
  for(let j=0;j<shafts.length;j++){
   const a=shafts[j],u=.012*sin(2*t+j)+pulse*.038
   a.position.x=-sin(a.rotation.z)*u
   a.position.y=-.11+cos(a.rotation.z)*u
  }
 }}
}

function lightning(){
 const {root,b,g,hot,bake,metal,gem,fire,light}=kit('Lôi Điện')
 const violet=0xb348ff,white=0xffedff
 // Matching sweeps meet at the pommel. The tips remain separate electrodes.
 for(const s of sides){
  const arm=(x:number,y:number,r:number,z=0):Cut=>[s*x,y,z,r]
  bevel(b,[arm(0,-.714,.042),arm(.218,-.56,.128),arm(.507,-.415,.091),arm(.633,-.174,.103),
   arm(.61,.021,.091),arm(.744,.211,.114),arm(.765,.39,.059),arm(.687,.56,.001)],0x632c96,pale,.95)
  bevel(b,[arm(.041,-.623,.021,.057),arm(.33,-.386,.086,.077),arm(.447,-.248,.056,.076),
   arm(.445,-.091,.002,.051)],gold,pale)
  bevel(b,[arm(.464,-.43,.001),arm(.737,-.329,.083),arm(.872,-.092,.001)],gold,pale)
  bevel(b,[arm(.61,-.047,.02),arm(.825,.1,.076),arm(.942,.349,.001)],gold,pale)
  bevel(g,[arm(.221,-.562,.003,.13),arm(.475,-.41,.029,.101),arm(.625,-.19,.031,.107),
   arm(.618,.016,.014,.099),arm(.763,.243,.002,.146)],violet,white)
  for(const [x,y,k] of [[.271,-.507,.061],[.64,-.096,.062],[.741,.223,.084]]){
   loop(b,s*x,y,.097,k,k,.019,gold)
   stone(hot,s*x,y,.123,k*.734,k*1.35,violet)
  }
 }
 bevel(b,[[0,-.979,0,.001],[0,-.734,0,.141],[0,-.551,0,.162],[0,-.342,0,.001]],black,gold,.86)
 stone(b,0,-.629,.134,.097,.222,gold)
 stone(g,0,-.629,.188,.063,.14,violet)
 // Floating amethyst sphere with colour cut into the facets and a fixed glint.
 const crystal=new T.IcosahedronGeometry(.339,3)
 const pos=crystal.attributes.position,rgb=new Float32Array(pos.count*3)
 const cold=new T.Color(0x4214bd),bright=new T.Color(0xee83ff),colour=new T.Color()
 for(let j=0;j<pos.count;j++){
  const x=pos.getX(j)*3,y=pos.getY(j)*3,z=pos.getZ(j)*3
  const l=Math.max(0,.78*y-.45*x+.25*z)
  const rim=Math.pow(1-Math.abs(z),2)
  colour.copy(cold).lerp(bright,l*.85).addScalar(.01+rim*.64).toArray(rgb,j*3)
 }
 crystal.setAttribute('color',new T.BufferAttribute(rgb,3))
 const orb=new T.Mesh(crystal,gem)
 orb.position.y=.115
 root.add(orb)
 const band=new Surface(),sparks=new Surface()
 loop(band,0,0,0,.566,.566,.021,pale,1.255)
 loop(band,0,0,0,.493,.493,.011,0xd78729,1.255)
 for(let j=0;j<12;j++){
  const a=j*PI/6
  stone(sparks,.531*cos(a),.165*sin(a),.505*sin(a),.021,.03,white)
 }
 const ring=new T.Group()
 ring.name='Orbiting talismans'
 ring.add(band.mesh('Orrery',metal),sparks.mesh('Sidereal gems',fire))
 root.add(ring)
 // Branching tendrils lead from the upper thorn to each claw and to the pearl.
 const arcs=new Surface()
 for(const s of sides){
  const p=(x:number,y:number,z=.078):Point=>[s*x,y,z]
  const arc=[p(.691,.546),p(.577,.499),p(.605,.424),p(.437,.471),p(.367,.358),p(.204,.289,.228)]
  wire(arcs,arc,.027,violet)
  wire(arcs,arc.map(([x,y,z])=>[x,y,z+.023]),.011,white)
  wire(arcs,[p(.572,.496),p(.51,.675),p(.411,.633),p(.345,.793),p(.241,.709),p(.061,.783)],.016,0xf3afff)
  wire(arcs,[p(.605,-.051),p(.527,.055),p(.476,-.023),p(.324,.112)],.017,0xedb9ff)
 }
 wire(arcs,[[0,.709,0],[.065,.593,0],[-.043,.633,0],[0,.411,0]],.018,white)
 const bolts=arcs.mesh('Chain lightning',fire)
 root.add(bolts)
 stone(b,0,.75,0,.127,.225,gold)
 stone(hot,0,.766,.084,.071,.148,violet)
 stone(hot,-.137,.278,.279,.042,.083,white)
 stone(hot,-.216,.24,.259,.016,.028,white)
 bake()
 return {root,update(t:number,pulse:number){
  light(t,pulse)
  const dy=.026*sin(2.5*t)
  orb.position.y=.115+dy
  ring.position.y=.115+dy
  ring.rotation.z=-.41+.23*sin(t*1.9)
  ring.rotation.x=.162*sin(t)
  bolts.scale.y=1+(.03+.055*pulse)*sin(16*t)
  bolts.rotation.z=.044*sin(t*13)
 }}
}

function phoenix(){
 const {root,b,g,hot,bake,fire,light}=kit('Hỏa Tiễn')
 const scarlet=0xe21d0b,ember=0xff610c,amber=0xffab14
 // Fire plumes separated into two sheets of alternating tongues, each having
 // a sharp crest and a thick central rib, so the edge reads when tilted.
 const plumes=[0,1].map(layer=>{
  const flame=new Surface()
  for(const s of sides){
   const cut=(x:number,y:number,r:number):Cut=>[s*x,y,-.162+layer*.102,r]
   bevel(flame,[cut(.048,-.889,.001),cut(.191,-.612,.087),cut(.454,-.332,.145),cut(.587,-.033,.13),
    cut(.553,.167,.093),cut(.634,.384,.062),cut(.815,.613,.001)],layer?amber:scarlet,layer?ember:scarlet)
   bevel(flame,[cut(.336,-.62,.001),cut(.66,-.276,.099),cut(.8,.012,.108),
    cut(.779,.176,.06),cut(.934,.4,.001)],layer?0xffdb5a:ember,scarlet)
   bevel(flame,[cut(.374,-.099,.003),cut(.444,.186,.086),cut(.386,.409,.042),
    cut(.465,.647,.001)],layer?0xffe975:ember,ember)
  }
  const mesh=flame.mesh('Phoenix flame '+layer,fire)
  root.add(mesh)
  return mesh
 })
 // Lacquered central spear with twin gilded shoulders, shaped as folded wings.
 bevel(b,[[0,-.932,.043,.002],[0,-.503,.043,.095],[0,.138,.043,.324],
  [0,.413,.043,.186],[0,.966,.043,.001]],0x851510,pale,.73)
 for(const s of sides){
  const p=(x:number,y:number,r:number,z:number):Cut=>[x*s,y,z,r]
  bevel(b,[p(.019,.873,.002,.086),p(.187,.355,.053,.122),p(.291,.145,.071,.118),
   p(.436,-.136,.083,.128),p(.61,-.302,.001,.131)],gold,pale)
  bevel(b,[p(.044,-.575,.019,.143),p(.178,-.388,.082,.188),p(.295,-.23,.053,.17),
   p(.321,-.028,.001,.151)],gold,pale)
  bevel(g,[p(.068,-.627,.001,.155),p(.192,-.39,.055,.206),p(.244,-.178,.001,.203)],scarlet,amber)
  for(let j=0;j<3;j++){
   const y=-.312-j*.117,x=.217-.045*j
   bevel(b,[p(x,y,.021,.113),p(x+.18,y-.083,.06,.121),p(x+.328,y-.051,.001,.09)],j%2?umber:gold,pale)
  }
  wire(hot,[[.067*s,.541,.179],[.127*s,.258,.217],[.216*s,.053,.205],[.286*s,-.111,.176]],.014,amber)
  for(const [x,y] of [[.595,.556],[.29,.788],[.903,-.112],[.61,-.435],[.211,-.811]])
   stone(hot,x*s,y,.081,.028,.073,amber)
 }
 bevel(g,[[0,-.476,.198,.002],[0,.097,.259,.154],[0,.413,.189,.094],[0,.888,.069,.001]],scarlet,ember,.69)
 bevel(hot,[[0,-.268,.214,.002],[0,.061,.374,.067],[0,.337,.303,.038],[0,.801,.121,.001]],0xffe685,amber)
 stone(b,0,-.31,.256,.145,.284,gold)
 stone(g,0,-.31,.377,.1,.194,scarlet)
 stone(hot,0,-.275,.454,.047,.104,0xffef9a)
 for(let j=0;j<3;j++)b.rod([0,-.63-.07*j,.059],[0,-.596-.07*j,.059],.108-.013*j,gold,.104-.013*j,10)
 stone(hot,0,-.831,.104,.049,.143,ember)
 bake()
 return {root,update(t:number,pulse:number){
  light(t,pulse)
  for(let i=0;i<2;i++){
   const mesh=plumes[i],u=t*(6+i*1.4)+i
   mesh.scale.set(.968-.183*i+.032*sin(u)+pulse*.024,1-.126*i+.046*cos(2*u),1)
   mesh.rotation.z=.063*sin(u*.84)
   mesh.position.y=i*.044+.016*cos(u)
  }
 }}
}

export function attackRelic(id:number){
 const build=[arrows,lightning,phoenix][id]
 if(!build)throw new RangeError('Unknown attack relic '+id)
 const relic=build()
 relic.update(0,0)
 return relic
}
