import * as T from 'three'
import {stationKit,sprinkle,smooth,arc,PI,sin,cos,brass,gold,edge,ink,type Kit,type Point} from './trainingStationKit'

const violet=0xdb79ff,aqua=0x75f5ff,ember=0xff8915,wood=0x803820
const source:Point=[-1.32,1.63,.73],bull:Point=[1.21,1.93,-.39]

// Alternating painted timber rings, with the face pivoting inside the yoke.
function target(k:Kit){
 const {put,box,orb,curve,group}=k
 const frame=group('Lacquered easel',...bull)
 frame.rotation.y=-.61
 const face=group('Bullseye',0,0,0,frame)
 const disc=(r:number,z:number,d:number,c:number)=>put(face,
  new T.CylinderGeometry(r,r,d,56).rotateX(PI/2).translate(0,0,z),c)
 disc(1.16,0,.23,wood)
 disc(1.17,.074,.12,brass)
 disc(1.16,.123,.076,gold)
 for(let i=0;i<5;i++)disc(1.04-i*.201,.16+i*.006,.024,i%2?0xf9dfbe:i===4?0xff4933:0xb5282f)
 for(const r of [1.04,1.16])put(face,new T.TorusGeometry(r,.019,5,64).translate(0,0,.165),edge)
 for(let j=0;j<20;j++)orb(face,j%2?edge:brass,1.096*sin(j*arc/20),1.096*cos(j*arc/20),.169,.041)
 box(frame,wood,0,-1.33,0,1.89,.2,.17)
 for(const s of [-1,1]){
  for(const z of [-1,1]){
   const post=group('Splayed foot',s*.946,0,0,frame)
   post.rotation.x=z*.26
   box(post,wood,0,-.843,0,.197,1.68,.172)
   box(post,brass,0,-1.624,0,.23,.192,.22)
   box(post,gold,0,-1.525,0,.24,.045,.23)
   box(post,gold,0,-1.109,z*-.095,.101,.101,.036,0,PI/4)
  }
  k.rod(frame,brass,[s*.89,0,0],[s*1.33,0,0],.137,.128,false,0,12)
  k.rod(frame,gold,[s*1.29,0,0],[s*1.35,0,0],.099,.09,false,0,12)
  curve(frame,gold,[[0,-1.33,.089],[s*.17,-1.28,.089],[s*.39,-1.385,.089],
   [s*.59,-1.296,.089],[s*.66,-1.33,.089],[s*.58,-1.35,.089]],.019)
 }
 return face
}

// Five articulated talons cradle the charged pearl. Tapered curved nails and
// inset joints keep the silhouette readable even against the glowing shell.
function gauntlet(k:Kit){
 const {group,drum,rim,orb,rod,curve}=k
 const palm=group('Gilded claw',source[0]-.11,0,source[2])
 drum(palm,brass,.31,.63,.145,.56)
 drum(palm,ink,.492,.56,.267,.437)
 drum(palm,gold,.656,.49,.07,.483)
 drum(palm,brass,.751,.373,.162,.228)
 for(const [y,r] of [[.274,.618],[.375,.557],[.628,.47],[.713,.394]])rim(palm,edge,y,r,.022)
 for(let i=0;i<10;i++){
  const a=i*arc/10
  curve(palm,gold,[[-.137,.473,.497],[0,.507,.509],[.098,.576,.459],
   [.116,.48,.496],[.039,.46,.52],[.013,.482,.517]],.018,false,a,9)
 }
 for(let i=0;i<5;i++){
  const a=i*arc/5-.62,h=[1.39,1.119,1.772,2.116,1.636][i]
  const chain:Point[]=[[0,.714,.021],[0,.97,.466],[0,h,.738],[0,h+.167,.636],[0,h+.27,.456]]
  const n=[.15,.119,.089,.065,.006]
  for(let j=0;j<4;j++){
   rod(palm,j%2?gold:brass,chain[j],chain[j+1],n[j],n[j+1],false,a)
   orb(palm,gold,...chain[j],n[j]*1.09,false,a)
  }
  orb(palm,edge,0,h,.815,.046,false,a)
  curve(palm,edge,[[0,.775,.298],[0,.939,.578],[0,h,.826],[0,h+.236,.542]],.018,false,a,11)
  for(const s of [-1,1])curve(palm,gold,[[0,.754,.196],[s*.155,.921,.494],
   [s*.119,h,.716],[0,h+.236,.542]],.021,false,a,9)
 }
}

function sigils(k:Kit){
 const {box,rim,orb,root,ranks}=k
 for(const r of [1.255,1.625,1.915])rim(root,violet,.247,r,.009,true)
 for(let i=0;i<32;i++){
  const a=i*arc/32
  box(root,violet,0,.25,1.765,.021,.014,.163,a,0,true)
  for(const s of [-1,1])box(root,violet,s*.053,.25,1.78+s*.036,.1,.014,.018,a,0,true)
 }
 // Purchased ranks persist as successive engraved bands, turquoise studs
 // and raised finials. The demonstration alone never advances them.
 for(const r of [1.29,1.605,1.94])rim(ranks[0],gold,.253,r,.027)
 for(let j=0;j<8;j++){
  const a=j*arc/8
  box(ranks[0],gold,0,.217,2.151,.518,.077,.104,a)
  for(const s of [-1,1]){
   box(ranks[1],brass,s*.29,.24,2.083,.238,.187,.236,a)
   box(ranks[1],edge,s*.29,.341,2.083,.211,.054,.215,a)
   orb(ranks[1],aqua,s*.29,.367,2.083,.077,true,a)
  }
  k.rod(ranks[2],gold,[0,.207,2.116],[0,.587,2.116],.17,.082,false,a)
  k.put(ranks[2],new T.OctahedronGeometry(.12).scale(1,1.6,1).translate(0,.66,2.116),violet,true,a)
  for(const s of [-1,1])k.rod(ranks[2],gold,[0,.409,2.12],[s*.182,.679,2.12],.071,.002,false,a)
 }
}

function pearl(k:Kit){
 const core=k.group('Storm pearl',...source)
 const material=new T.ShaderMaterial({
  uniforms:{clock:{value:0},surge:{value:0}},
  vertexShader:`
   varying vec3 p;
   varying vec3 n;
   void main(){
    p=normal;
    n=normalMatrix*normal;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`
   uniform float clock,surge;
   varying vec3 p;
   varying vec3 n;
   void main(){
    vec3 q=p+0.17*sin(6.*p.zxy+clock)+.048*cos(17.*p.yzx-clock*1.4);
    float veins=sin(7.2*q.x+clock)*cos(8.*q.y-clock*.72)+sin(8.*q.z-clock);
    float current=1.-smoothstep(.035,.206,abs(veins));
    float rim=pow(1.-abs(normalize(n).z),2.);
    float gleam=pow(max(0.,dot(normalize(n),normalize(vec3(-.4,.55,.7)))),28.);
    vec3 color=vec3(.027,.001,.098)+vec3(.36,.002,.67)*(.092*veins*veins+surge*.22+rim*3.)+
      vec3(.96,.39,1.)*(current*(.72+.37*sin(2.*clock+q.y*4.))+gleam+rim*1.7);
    gl_FragColor=vec4(color,1.);
    #include <colorspace_fragment>
   }`
 })
 core.add(new T.Mesh(new T.SphereGeometry(.521,38,20),material))
 const halo=k.halo(core,0xa932ff,0,0,.13,2.82)
 return {material,update(t:number,power:number){
  material.uniforms.clock.value=t
  material.uniforms.surge.value=power
  halo.material.opacity=.56+power*.13
  core.position.y=source[1]+.052*sin(t*2)
  core.scale.setScalar(1+power*.08)
 }}
}

function lotus(k:Kit){
 const seed=k.group('Fire lotus',-1.11,2.862,-.21)
 for(let j=0;j<3;j++)for(let i=0;i<7;i++){
  const a=(i+.5*j)*arc/7,h=.17+j*.137,z=.609-j*.144
  const shape=new T.OctahedronGeometry(1).scale(.156,.116,.361-j*.058).rotateX(-.289-j*.436)
  k.put(seed,shape.translate(0,h*.5,z*.61),j===0?0xff6e01:j===1?0xffac04:0xffed56,true,a)
  for(const s of [-1,1])k.curve(seed,0xfff586,[[0,.019,0],[s*.139,h*.61,z*.53],[0,h,z]],.011,true,a,6)
 }
 k.halo(seed,ember,0,.25,0,2.46)
 const fire=k.group('Fireball')
 k.orb(fire,0xffde46,0,0,0,.222,true)
 for(let i=0;i<9;i++){
  const a=arc*i/9
  k.curve(fire,i%2?0xff6910:0xffed97,[[0,-.13,.139],[0,.094,.233],[.107,.287,.143],
   [0,.474+.113*cos(a*5),.065]],.039,true,a,9)
 }
 k.halo(fire,0xff740c,0,.071,0,1.72)
 return {seed,fire}
}

function blades(k:Kit){
 const rack=k.group('Sword cloud',.04,3.153,-.322)
 for(const y of [-.067,.05])k.rim(rack,aqua,y,.618,.01,true)
 k.halo(rack,0x45ceff,0,0,0,1.6)
 const swords=[-1,0,1].map(i=>{
  const sword=k.group('Spirit sword')
  k.rod(sword,0xdeffff,[0,.25,0],[0,-.356,0],.065,.042,true,0,4)
  k.rod(sword,aqua,[0,-.356,0],[0,-.57,0],.042,0,true,0,4)
  k.rod(sword,aqua,[0,.214,.058],[0,-.52,.009],.015,.004,true)
  k.rod(sword,brass,[0,.22,0],[0,.51,0],.044,.039)
  for(let u=0;u<4;u++)k.orb(sword,u===3?edge:gold,0,.29+.075*u,0,.046)
  k.curve(sword,gold,[[-.159,.201,0],[-.12,.252,0],[0,.221,0],[.12,.252,0],[.159,.201,0]],.032)
  k.orb(sword,edge,0,.221,0,.076)
  k.orb(sword,0x0facb0,0,.221,.071,.036,true)
  return {sword,i}
 })
 return {rack,swords}
}

// Three connected ribbons share fixed endpoints at the pearl and target.
// Vertex displacement gives each branch its own cadence without allocations.
function discharge(k:Kit){
 const g=new T.BufferGeometry(),xyz:number[]=[],spec:number[]=[],idx:number[]=[]
 const count=44
 for(let j=0;j<3;j++)for(let i=0;i<=count;i++){
  const t=i/count,a=xyz.length/3
  for(const s of [-1,1]){
   xyz.push(source[0]+(1.064-source[0])*t,source[1]+(1.93-source[1])*t,source[2]+(-.183-source[2])*t)
   spec.push(s,t,j)
  }
  if(i)idx.push(a-2,a-1,a,a,a-1,a+1)
 }
 g.setIndex(idx)
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 g.setAttribute('ribbon',new T.Float32BufferAttribute(spec,3))
 const mat=new T.ShaderMaterial({
  uniforms:{clock:{value:0},brightness:{value:0}},
  blending:T.AdditiveBlending,transparent:true,depthWrite:false,side:T.DoubleSide,
  vertexShader:`
   attribute vec3 ribbon;
   uniform float clock;
   varying float side;
   void main(){
    side=ribbon.x;
    float t=ribbon.y;
    float strand=ribbon.z;
    float seed=4.21*strand+clock*1.6;
    float envelope=sin(3.14159*t);
    vec3 q=position;
    q.y+=envelope*(.19*sin(9.*t+seed)+.081*sin(28.*t-seed)+
                    .045*cos(92.*t+seed)+.086*strand);
    q.z+=envelope*(.13*cos(17.*t+seed)+.061*sin(31.*t+seed));
    q.y+=side*(.165-.043*strand);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);
   }`,
  fragmentShader:`
   uniform float brightness;
   varying float side;
   void main(){
    float w=abs(side);
    vec3 c=mix(vec3(.79,.08,1.),vec3(1.,.93,1.),1.-smoothstep(0.,.19,w));
    gl_FragColor=vec4(c,brightness*(1.-smoothstep(.01,.97,w))*(.47+.53*(1.-smoothstep(.04,.24,w))));
   }`
 })
 const bolt=new T.Mesh(g,mat)
 bolt.name='Lightning stream'
 k.root.add(bolt)
 return {mat,update(t:number,strength:number){
  bolt.visible=strength>0
  mat.uniforms.clock.value=t
  mat.uniforms.brightness.value=strength
 }}
}

export function trainingPower(){
 const k=stationKit(),{root,ranks,group}=k
 root.name='Spell power range'
 gauntlet(k)
 sigils(k)
 const face=target(k),core=pearl(k),bolt=discharge(k),{seed,fire}=lotus(k),{rack,swords}=blades(k)
 const burst=k.halo(face,violet,0,0,.293,2.89)
 const cracks=group('Forked impact',0,0,.22,face)
 for(let i=0;i<9;i++){
  const a=arc*i/9
  const fissure:Point[]=[]
  for(let j=0;j<7;j++){
   const b=a+.116*sin(17*j+i)
   const r=j*(.137+.022*cos(3*a))
   fissure.push([r*sin(b),r*cos(b),0])
  }
  k.curve(cracks,i%2?0xffdeff:violet,fissure,.009,true,0,12)
 }
 const goldRing=group('Ascension')
 k.rim(goldRing,edge,0,1,.019,true)
 k.rim(goldRing,0xffb529,.066,1.02,.008,true)
 const sparks=sprinkle(k,'Spell motes',92)
 k.bake()
 const pulse=(t:number,a:number,b:number,c:number)=>smooth(t,a,b)*(1-smooth(t,b,c))
 function pose(time:number,rank:number,demo:number,success:number,quiet:boolean){
  const t=quiet?0:time,d=quiet||success>=0?-1:demo,v=quiet?-1:success
  ranks.forEach((r,i)=>r.visible=i<rank)
  const triumph=pulse(v,0,.14,.88)
  const arcFlash=smooth(d,.012,.069)*(1-smooth(d,.301,.372))
  const fireFlash=pulse(d,.511,.544,.646)
  let hit=Math.max(fireFlash,arcFlash*(.74+.21*cos(t*21)))
  const energy=Math.max(triumph,arcFlash)
  core.update(t,energy)
  bolt.update(t*4,arcFlash)
  cracks.visible=arcFlash>0
  cracks.scale.setScalar(.065+arcFlash*(.86+.101*cos(t*27)))
  // The lotus throws its core, leaving the corolla floating above the claw.
  const flight=smooth(d,.38,.538),back=smooth(d,.559,.66),travel=flight*(1-back)
  seed.rotation.y=t*.46
  seed.position.y=2.86+.051*sin(t*2.1)
  seed.scale.setScalar(.92+.14*triumph+.09*pulse(d,.29,.36,.42))
  fire.position.set(-1.11+2.18*travel,seed.position.y+.291-1.207*travel+.15*sin(travel*PI),-.21+.33*sin(PI*travel))
  fire.rotation.z=.103*cos(4*t)+flight*1.071*(1-back)
  fire.rotation.y=t*2
  fire.scale.setScalar(d>=.552&&d<.653?Math.max(.001,smooth(d,.593,.653)):.86+.154*flight)
  fire.visible=d<.552||d>.593
  // The three swords fan out, cross the centre of the target in sequence,
  // then regroup. Their sheathing motion is independent of the elapsed clock.
  rack.position.y=3.153+.055*cos(t*2)
  rack.rotation.z=.098*cos(t*.94)
  for(const {sword,i} of swords){
   const a=d-.054*i
   const thrust=smooth(a,.652,.763)*(1-smooth(a,.793,.921))
   const recoil=pulse(a,.608,.647,.725)
   const x=.056+i*.327-.131*recoil
   const y=rack.position.y+.058-.11*Math.abs(i)+.1*recoil
   sword.position.set(x+(.723+i*.032-x)*thrust,y+(2.26+i*.1-y)*thrust,-.32+.226*thrust)
   sword.rotation.z=-.397+thrust*(1.27+.14*i)
   sword.scale.setScalar((1-.16*Math.abs(i))*(1+.21*thrust+.111*triumph))
   hit=Math.max(hit,pulse(a,.726,.763,.838))
  }
  const hue=d<.38?violet:d<.655?ember:aqua
  burst.material.color.setHex(hue)
  burst.material.opacity=hit
  burst.visible=hit>0
  face.rotation.x=.098*hit*sin(t*26)
  face.position.z=-.064*hit
  let n=0
  if(hit>0)for(let j=0;j<24;j++){
   const f=(t*2.84+j*.329)%1,a=j*2.4,r=.084+f*.863
   sparks.point(n++,j%2?hue:0xffffff,1.041+r*cos(a)*.818,1.93+r*sin(a),-.11+r*cos(a)*.58+f*.171,.024*(1-f)*hit,.069*(1-f)*hit)
  }
  goldRing.visible=v>=0&&v<.71
  if(goldRing.visible){
   const u=v/.71
   goldRing.position.y=.264+1.35*u
   goldRing.scale.setScalar(.725+1.53*sin(u*PI)**.5)
   goldRing.scale.y=1-u
  }
  if(triumph>0)for(let j=0;j<54;j++){
   const f=(j*.318+t*.652)%1,a=j*2.39+t*.661,r=1.71+.32*cos(j*4)
   const w=triumph*(.011+.036*sin(PI*f))
   sparks.point(n++,j%4?edge:violet,r*cos(a),.31+3.18*f,r*sin(a),w,w*2.65)
  }
  for(let j=0;j<14;j++){
   const f=(j*.471+t*.51)%1,a=j*3.36+t*2
   sparks.point(n++,j%2?ember:edge,seed.position.x+.48*cos(a),2.933+.812*f,seed.position.z+.39*sin(a),.019*sin(f*PI))
  }
  sparks.show(n)
 }
 pose(0,0,-1,-1,false)
 return {root,pose,dispose(){core.material.dispose();bolt.mat.dispose();k.dispose()}}
}
