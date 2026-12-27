import * as T from 'three'
import {guardianSculpt} from './guardianSculpt'

const tau=Math.PI*2, sides=[-1,1]
const gold=0xe5ab46, ivory=0xffedbc, ink=0x10192f, jade=0x25cea0, blue=0x58dfff
const teal=0x006a66, night=0x123752, pearl=0xfffad9, crimson=0xcb2332
const {sin,cos}=Math

// Quills have an arched spine, a tapered tip and two differently angled vanes.
// Local +Y runs from the base to the point of the quill.
function quill(){
 const g=new T.SphereGeometry(1,8,7)
 const p=g.attributes.position
 for(let i=0;i<p.count;i++){
  const t=.5+.5*p.getY(i)
  p.setXYZ(i,p.getX(i)*(1.46-t),t-.5,.26*p.getZ(i)+.9*t*t)
 }
 g.computeVertexNormals()
 return g
}

// Compiled once, then shared between all five characters and their attacks.
// Dimensions of the ellipsoids are radii, long parts use two joint positions.
export function guardianKit(root:T.Group){
 const mat=new T.MeshStandardMaterial({metalness:.27,roughness:.46})
 mat.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
   float edge=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
   outgoingLight+=diffuseColor.rgb*(.15+edge*edge*.88);
   #include <opaque_fragment>`)
 }
 const bright=new T.MeshBasicMaterial({toneMapped:false,fog:false})
 const space=new T.Matrix4(),axis=new T.Vector3(0,1,0),dir=new T.Vector3(),part=new T.Object3D(),color=new T.Color()
 const meshes:T.InstancedMesh[]=[]
 function batch(g:T.BufferGeometry,capacity:number,lit=false){
  const mesh=new T.InstancedMesh(g,lit?bright:mat,capacity)
  mesh.frustumCulled=false
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.name='guardian'
  mesh.count=0
  root.add(mesh)
  meshes.push(mesh)
  return (col:number)=>{
   part.updateMatrix()
   mesh.setMatrixAt(mesh.count,part.matrix.premultiply(space))
   mesh.setColorAt(mesh.count++,color.setHex(col))
  }
 }
 const orb=batch(new T.SphereGeometry(1,10,7),96)
 function oval(c:number,x:number,y:number,z:number,w:number,h:number,d:number,roll=0,tilt=0,yaw=0){
  part.position.set(x,y,z)
  part.rotation.set(tilt,yaw,roll,'ZXY')
  part.scale.set(w,h,d)
  orb(c)
 }
 function bone(g:T.BufferGeometry,capacity:number,lit=false){
  const draw=batch(g,capacity,lit)
  return (c:number,x:number,y:number,z:number,a:number,b:number,d:number,r:number,width=r)=>{
   dir.set(a-x,b-y,d-z)
   const length=dir.length()
   if(length<.00001||r<=0)return
   part.position.set((x+a)*.5,(y+b)*.5,(z+d)*.5)
   part.scale.set(r,length,width)
   part.quaternion.setFromUnitVectors(axis,dir.multiplyScalar(1/length))
   draw(c)
  }
 }
 const taper=bone(new T.CylinderGeometry(.68,1,1,9),110)
 const tip=bone(new T.ConeGeometry(1,1,7),166)
 const leaf=bone(quill(),96)
 const flare=bone(new T.OctahedronGeometry(1).scale(1,.5,1),345,true)
 const line=bone(new T.CylinderGeometry(1,1,1,5),315,true)
 const hex=bone(new T.CylinderGeometry(.87,1,1,6),60)
 const sculpt=guardianSculpt(root,space)
 function begin(){
  sculpt.begin()
  for(const mesh of meshes)mesh.count=0
 }
 function end(){
  sculpt.finish()
  for(const m of meshes){
   m.visible=!!m.count
   if(m.count)m.instanceMatrix.needsUpdate=m.instanceColor!.needsUpdate=true
  }
 }
 function dispose(){
  sculpt.dispose()
  for(const m of meshes){m.removeFromParent();m.geometry.dispose();m.dispose()}
  mat.dispose()
  bright.dispose()
 }
 return {space,oval,taper,tip,leaf,flare,line,hex,begin,end,dispose,path:sculpt.path,detail:sculpt.detail}
}

type Kit=ReturnType<typeof guardianKit>

// A continuous double coil, with the far loop passing behind the near one.
export function dragon(k:Kit,t:number,power:number,low:boolean){
 const {oval,tip,flare,path}=k
 k.detail(low)
 const wave=.16*sin(2*t),tail=.18*sin(t*2.6)
 path(0x17655b,[[-2.18,-.83+tail,-.6,.09],[-1.56,-1.01+wave,-.92,.15],[-.81,-.71+wave,-1.07,.22],
  [-.15,-.22,-.99,.29],[.42,-.27,-.61,.335],[.49,-.74,.03,.35],[.02,-1.13,.48,.37],
  [-.92,-1.02+wave,.71,.394],[-1.69,-.46+wave,.5,.42],[-1.77,.31+wave,-.06,.451],
  [-1.19,.94+wave,-.42,.474],[-.32,1.07+wave*.6,-.37,.45],[.47,.78,-.05,.43],[1.24,.51,.04,.4]],
  24,'scale',0x0c9b79,7)
 for(let i=-2;i<=2;i++){
  const y=-.8+tail+.165*i
  path(i===1?gold:teal,[[-1.98,-.9+tail,-.67,.067],[-2.38,y,-.41,.128,.062],
    [-2.73,y+.23,-.28+.13*i,.069],[-3.14+.061*i,y+.18+.13*sin(t*3+i),-.23+.23*i,.002]],8,'plume',0x87ffcb)
 }
 for(let i=0;i<(low?7:12);i++){
  const a=i/(low?6:11)*2.09+.88,x=-.36+1.39*cos(a),y=.25+wave+.83*sin(a)
  path(i%4===0?gold:teal,[[x,y,-.19,.08],[x+.4*cos(a),y+.43*sin(a),-.16,.118],
   [x+.4*cos(a)-.33,y+.69*sin(a),-.03,.07],[x+.53*cos(a)-.68,y+.61*sin(a)+.12*sin(t*3+i),.03,.002]],
   7,'plume',i%4===0?ivory:0x74ffcc,2)
 }
 const jaw=.17*power
 oval(teal,1.37,.52,-.04,.71,.53,.53,-.15)
 oval(0x36c9a0,1.91,.47,.15,.65,.29,.44,-.2)
 oval(ink,2,.235-jaw*.48,.17,.58,.13+jaw*.48,.32)
 oval(0xa93124,2.07,.184-jaw*.7,.18,.41,.084,.337)
 oval(gold,2,.12-jaw,.15,.6,.105,.39,-jaw*.66)
 for(const s of sides){
  const z=s*.33
  for(let j=0;j<(low?4:7);j++){
   const y=.86-j*(low?.23:.143),v=.26*sin(j*.77+t*2)
   path(j%4===1?gold:teal,[[1.51,y,.06+z,.065],[1.15,y+.11,z*1.94,.144,.06],
    [.72,y+.36-j*.064,z*2.17,.115,.05],[.28,y+.28+v-j*.087,z*2.1,.076,.038],
    [-.17-.21*cos(j),y+.46+v-j*.12,z*2.3,.002]],8,'plume',j%4===1?ivory:0x7bffdd,2)
  }
  path(gold,[[1.2,.84,z,.134],[1.05,1.22,z*1.46,.099],[.83,1.41,z*1.6,.074],
   [.37,1.57,z*1.94,.054],[.15,1.85,z*2,.001]],10,'plain',ivory)
  path(gold,[[.96,1.32,z*1.5,.077],[.87,1.58,z*1.8,.052],[.92,1.86,z*2.15,.001]],9,'plain',ivory)
  tip(gold,.65,1.46,z*1.75,.41,1.9,z*1.98,.065)
  tip(0x0fae9b,1.44,.76,z,.85,1,z*2.34,.21)
  oval(ink,1.698,.659,.09+z*1.32,.239,.142,.074,-.26)
  oval(0xff8b19,1.717,.665,.09+z*1.51,.139,.078,.038,-.24)
  flare(0xffe275,1.55,.716,.09+z*1.65,1.9,.598,.09+z*1.63,.071)
  oval(ink,1.749,.657,.09+z*1.696,.018,.059,.027)
  path(gold,[[1.918,.741,.09+z*1.38,.043],[1.69,.846,.09+z*1.57,.082,.051],
   [1.42,.868,.09+z*1.851,.046],[1.17,1.112,z*2.31,.002]],8,'plume',ivory)
  path(0x16665d,[[1.86,.516,.11+z*1.135,.018],[2.13,.486,.11+z*1.238,.034],[2.42,.428,.11+z*.843,.013]],6)
  oval(ink,2.36,.53,.16+z*.82,.081,.045,.053,-.38)
  for(let j=0;j<5;j++)tip(ivory,2.431-j*.127,.314,.14+z*.9,2.394-j*.13,.111+.023*j,.16+z*.901,j===0?.063:.034)
  tip(ivory,2.126,.151-jaw,.14+z*.88,2.088,.302-jaw,.14+z*.952,.04)
  path(gold,[[2.3,.39,z+.16,.036],[2.71,.47,z*1.72,.03],[2.83,.81+wave,z*2.23,.02],
   [2.58,1.09+tail,z*2.58,.018],[2.02,1.05+tail,z*3.13,.013],[1.67,1.39+wave,z*3.79,.002]],7,'plain',ivory,4)
  path(jade,[[2.08,.09-jaw,z*.75,.086],[1.97,-.26-jaw,z*1.33,.076],
   [1.71,-.4-jaw,z*1.36,.045],[1.59,-.67+wave-jaw,z*1.38,.002]],7,'plume',0x8dfff3)
  // The two front talons are hooked into the cloud beneath its head.
  path(teal,[[.77,.53,z*.5,.22],[.38,.17,z*2.09,.21],[.25,-.29,z*3,.148],
   [.67,-.61,z*3.07,.145],[1,-.63,z*3,.12]],14,'scale',jade,4)
  oval(gold,.77,-.615,z*3.04,.077,.19,.191,-.13)
  oval(teal,1,-.632,z*3,.217,.146,.214)
  for(let j=-1;j<=1;j++){
   const v=z*3+j*.137
   path(jade,[[1,-.63,v,.083],[1.19,-.64+j*.06,v,.064],[1.33,-.75+j*.11,v,.044],
    [1.34,-.96+j*.14,v,.001]],7,'plain',ivory,2)
  }
 }
 flare(0x82fff6,1.48,.83,.34,1.49,1.17,.38,.115)
}

export function tiger(k:Kit,t:number,power:number,low:boolean){
 const {oval,leaf,tip,line,flare,path}=k
 k.detail(low)
 const white=0xe9f7ff,grey=0x7da4c6
 path(white,[[-1.64,.27,0,.02],[-1.43,.17,0,.49],[-1.06,.11,0,.668],
  [-.6,.14,0,.53],[-.21,.15,0,.62],[.24,.16,0,.764],[.71,.25,0,.82],
  [1.02,.35,.06,.676],[1.39,.55,.16,.4]],20,'stripe',0xfdf6e9,7)
 oval(white,.86,.15,.08,.516,.695,.639)
 // Alternating shoulder, wrist and hock arcs produce a bounding stride.
 for(const s of sides){
  const stride=sin(t*6+s*1.1)*.31,z=.43*s
  for(const front of [true,false]){
   const hip=front?.69:-1.02
   const knee=front?.62+stride+power*.5:-.76-stride
   const ankle=front?1.24+stride+power*.63:-1.55-stride-.38*power
   const lift=.18*cos(t*6+s*1.1)+(front?power*.5:0)
   path(white,[[hip-.06,.56,z*.84,.075],[hip,.13,z,.435,.352],
    [knee,-.45+lift*.51,z*1.18,.285,.241],[(knee+ankle)*.5,-.68+lift*.84,z*1.26,.22],
    [ankle,-1+lift,z*1.34,.17]],14,'plain',grey,4)
   oval(gold,ankle-.06,-.89+lift,z*1.34,.255,.111,.223,.18)
   oval(white,ankle+.08,-1.07+lift,z*1.34,.35,.18,.22)
   for(let j=-1;j<=1;j++){
    const v=z*1.36+j*.131
    if(!low)oval(white,ankle+.32,-1.093+lift,v,.16,.134,.094)
    tip(blue,ankle+.36,-1.04+lift,v,ankle+.557,-1.18+lift,v,.057)
   }
   for(let j=0;j<3;j++){
    const y=.27-.178*j,x=hip+(knee-hip)*j*.12
    path(ink,[[x-.32,y,z+s*.084,.012],[x-.16,y-.085,z+s*.349,.061,.027],
     [x+.08,y-.092,z+s*.369,.051,.027],[x+.29,y-.19,z+s*.185,.002]],6,'plain',ink,2)
   }
  }
  // Gilded shoulder lames inset with enamel and a feline eye.
  for(let i=0;i<3;i++){
    const x=.46-.065*i,y=.772-i*.158,v=s*(.535+i*.117)
   oval(gold,x,y,v,.503,.208,.113,-.37)
   oval(i?0x30465a:0x99631e,x+.018,y+.03,v+s*.036,.445,.164,.102,-.37)
   if(!low)path(gold,[[x-.41,y+.19,v+s*.1,.007],[x-.04,y+.026,v+s*.152,.021],
    [x+.21,y-.109,v+s*.127,.028],[x+.43,y-.21,v+s*.05,.002]],6)
  }
  oval(gold,.55,.544,s*.927,.181,.215,.079,-.58)
  oval(0x1579a2,.55,.544,s*.976,.117,.152,.061,-.58)
  flare(blue,.49,.66,s*1.037,.61,.41,s*1.037,.043)
 }
 const flick=.23*sin(t*3.2)
 path(white,[[-1.26,.17,0,.17],[-1.93,.14,-.28,.13],[-2.45,.37,-.45,.127],
  [-2.62,.87,-.43,.118],[-2.4,1.36,-.21,.11],[-1.84,1.47+flick,.01,.108],
  [-1.36,1.18+flick,.37,.099],[-1.15,1.19+flick,.64,.004]],12,'ring',grey,8)
 oval(white,1.41,.65,.21,.716,.691,.76)
 oval(ink,1.94,.24,.39,.413,.23+power*.111,.433)
 oval(white,2.005,.065-.12*power,.38,.34,.124,.365,-.13)
 oval(0x90243b,2.079,.152-.12*power,.39,.297,.087,.341,-.13)
 for(const s of sides){
  const z=.21+s*.615
  oval(ink,1.19,1.15,z,.22,.314,.18,.21)
  oval(gold,1.22,1.17,z+.06,.17,.219,.15,.27)
  for(let i=0;i<4;i++)leaf(i===1?grey:white,1.48,.83-i*.18,z,.72,.71-i*.34,z+s*.26,.16)
  for(let i=0;i<3;i++)path(ink,[[1.16,.88-i*.22,z+s*.09,.007],[1.44,.72-i*.19,z+s*.19,.064,.024],
   [1.68,.76-i*.21,z+s*.11,.051,.036],[1.93,.63-i*.19,z-s*.12,.002]],7,'plain',ink,3)
  oval(white,1.977,.45,.39+s*.248,.35,.229,.265)
  tip(ivory,2.173,.382,.39+s*.279,2.21,.054,.39+s*.24,.082)
  const ez=.32+s*.52
  oval(ink,1.806,.838,ez,.246,.144,.122,-.29)
  flare(blue,1.654,.923,ez+s*.128,1.996,.797,ez+s*.109,.091)
  oval(ink,1.857,.847,ez+s*.132,.022,.051,.023)
  tip(ink,1.49,1.184,z,1.939,.929,.27+s*.48,.111)
  if(!low)for(let j=0;j<3;j++)line(ivory,2,.53,.39+s*.4,2.36-j*.12,.38-j*.112,.39+s*1.2,.013)
 }
 oval(ink,2.244,.58,.442,.104,.083,.172)
 oval(gold,1.362,1.262,.32,.27,.117,.237)
 for(let i=0;i<3;i++)tip(ink,1.69-.18*i,1.22+.058*i,.35,1.71-.18*i,1.08,.78,.112)
}

export function phoenix(k:Kit,t:number,power:number,low:boolean){
 const {oval,tip,flare,taper,path}=k
 k.detail(low)
 const vermilion=0xee3908,sun=0xff8a0c
 const beat=sin(5.5*t)*.51+.38-power*.55
 for(const s of sides){
  const y=s===1?beat:.63*beat+.41
  const n=low?8:13
  for(let i=0;i<n;i++){
   const u=i/(n-1),x=-2.48+u*(s===1?2.33:3.37)
   const endY=.12+1.18*y+u*.89-.64*(1-u)**2+.21*sin(5*u)+.156*sin(i*2.7+t*3)
   const z=s*(1.05+u*1.68-y*.4)
   const h=.36+y*.39+u*.25
   path(i%3===0?0xcc3607:0x9b0712,[[.31,.12,.22*s,.103],[.29-.82*(1-u),h,z*.41,.22,.131],
    [x*.45,h+.27*y,z*.74,.186,.134],[x*.78,endY*.75+.03,z*.93,.149,.097],[x,endY,z,.002]],
    8,'plume',i%3===0?0xffe476:0xff670a,2)
   path(i%2?crimson:vermilion,[[.41,.13,.21*s,.095],[.26-.32*(1-u),h-.13,z*.41,.16,.17],
    [x*.44,h-.03,z*.73,.12,.116],[x*.68,endY*.6+.05,z*.88,.003]],8,'plume',i%3?sun:ivory,2)
   if(!low||i%2===0)flare(0xffe774,x*.65,endY*.54,z*.9,x,endY,z,.026)
  }
 }
 const tails=low?5:8
 for(let i=0;i<tails;i++){
  const u=i/(tails-1)-.5
  const y=-.84+1.57*u+.29*sin(t*4+i*1.2),z=.71*cos(i*2.4)
  const x=-3.13+Math.abs(u)
  path(i%2?crimson:0xd83a00,[[-.41,-.1,0,.116],[-1.21,y*.54,z*.42,.195,.081],
   [-1.76,y*.61-.33,z*.68,.136,.068],[-2.29,y-.14,z*.87,.085,.05],[x,y,z,.002]],8,'plume',i%3?sun:ivory)
  flare(i%2?sun:pearl,-2.27,y-.14,z*.87,x-.18,y+.08,z,.033)
 }
 path(0xad1407,[[-1,-.32,0,.021],[-.45,-.21,0,.32],[.15,.03,0,.474],[.63,.1,0,.462],
  [1,.36,.03,.28],[1.18,.76,.04,.22],[1.38,.87,.07,.232]],16,'plain',vermilion)
 for(const s of sides)for(let i=0;i<5;i++){
  const x=1.04-i*.11,y=.46-i*.134,z=s*(.22+i*.041)
  path(i%2?sun:gold,[[x,y,z,.059],[x-.27,y-.11,z*1.26,.085,.056],
   [x-.73,y-.04,z*1.38,.001]],7,'plume',vermilion)
 }
 oval(vermilion,1.38,.879,.07,.422,.325,.35)
 for(let i=-2;i<=2;i++)path(i%2?gold:vermilion,[[1.53,1.04,.09,.083],[1.17,1.26+.069*i,.09+i*.059,.098],
  [.84,1.34+i*.121,.09+i*.111,.053],[.51,1.61+i*.148+.1*sin(t*3+i),.09+i*.174,.002]],7,'plume',ivory)
 tip(gold,1.64,.823,.11,2.156,.62,.141,.211)
 tip(ivory,1.882,.744,.116,1.962,.49,.113,.083)
 for(const s of sides){
  oval(ink,1.568,.97,.07+s*.265,.173,.081,.05,.25)
  path(gold,[[1.69,.989,.07+s*.239,.036],[1.536,1.065,.07+s*.315,.056],
   [1.317,1.137,.07+s*.384,.029],[1.18,1.219,.07+s*.461,.003]],6,'plume',ivory)
  path(sun,[[1.583,.879,.07+s*.231,.021],[1.375,.812,.07+s*.334,.071],
   [1.093,.732,.07+s*.34,.05],[.849,.858,.07+s*.452,.001]],6,'plume',gold)
  flare(pearl,1.445,.924,.07+s*.31,1.686,1.024,.07+s*.31,.049)
  taper(gold,.34,-.19,s*.219,.28,-.594,s*.418,.076)
  for(let i=-1;i<=1;i++)tip(gold,.28,-.58,s*.418,.61,-.812+i*.109,s*.43,.053)
 }
}

export function turtle(k:Kit,t:number,power:number,low:boolean){
 const {oval,tip,taper,hex,flare,line,path}=k
 k.detail(low)
 const dark=0x193553, scale=0x296d87, azure=0x4ca5ff
 // Rigid carapace and overlapping hexagonal scutes. The two outer rows
 // cant toward the observer to show their arch and gilded bevel.
 oval(ink,-.26,.08,0,1.747,1.22,1.28)
 oval(gold,-.26,-.28,0,1.84,.344,1.39)
 oval(night,-.26,-.47,0,1.77,.52,1.26)
 for(let j=-1;j<=1;j++){
  const n=j===0?5:4
  for(let i=0;i<n;i++){
   const a=(i-(n-1)*.5)*.624,b=j*.681
   const h=Math.sqrt(1-(a/1.77)**2-(b/1.42)**2)
   const x=a-.26,y=1.171*h+.032
   hex(gold,x-.068*a,y-.121,b*.87,x+.074*a,y+.11,b*1.156,.477)
   hex(i%2?dark:scale,x+.03*a,y+.052,b*1.072,x+.084*a,y+.184,b*1.231,.378)
   hex(gold,x+.053*a,y+.107,b*1.13,x+.099*a,y+.2,b*1.251,.244)
   hex(0x0a4167,x+.061*a,y+.138,b*1.14,x+.103*a,y+.211,b*1.26,.204)
   flare(azure,x+.085*a,y+.155,b*1.23,x+.158*a,y+.29+power*.107,b*1.38,.071)
  }
 }
 for(const s of sides){
  for(let i=-1;i<=1;i+=2){
   const x=-.24+i*1.19,z=s*.81,f=.16*sin(t*2.2+i*1.9+s)
   path(0x233856,[[x,-.21,z,.364],[x+.24*i,-.57,z*1.26,.346],
    [x+i*.38+f,-.89,z*1.26,.31],[x+i*.38+f,-1.08,z*1.26,.243]],12,'plain',0x1e445d)
   oval(dark,x+i*.38+f,-1,z*1.26,.43,.286,.37)
   oval(gold,x+i*.38+f,-.864,z*1.26,.424,.071,.377)
   for(let j=-1;j<=1;j++)tip(ivory,x+i*.39+f,-1.09,z*1.26+j*.173,x+i*.38+f+.381,-1.25,z*1.26+j*.181,.085)
  }
  for(let j=0;j<5;j++){
   const x=-.26+(j-2)*.581,z=s*Math.sqrt(1-((x+.26)/1.9)**2)
   path(gold,[[x,.01,z*1.248,.178,.128],[x-.089,-.311,z*1.377,.327,.138],
    [x-.16,-.686,z*1.32,.154,.097],[x-.222,-.807,z*1.23,.026]],8,'plain',0xb17233,2)
   path(dark,[[x,.014,z*1.313,.151,.11],[x-.089,-.311,z*1.45,.289,.111],
    [x-.16,-.67,z*1.406,.128,.083],[x-.222,-.777,z*1.36,.016]],8,'plain',scale,2)
   flare(blue,x-.059,-.187,z*1.566,x-.169,-.61,z*1.53,.068)
  }
 }
 // A separate indigo serpent circles up behind the shell, then strikes
 // from over the turtle's brow. The tail wraps across its front.
 const x0=1.46+.31*power,y0=1.38+.13*sin(t*2.1),z0=.17*sin(t*1.87)
 path(0x0b2751,[[-1.45,-.31,-.93,.014],[.28,-.46,-1.33,.087],[1.35,-.14,-.79,.119],
  [1.59,-.08,.39,.15],[.98,.11,1.33,.164],[-.42,.08,1.54,.184],[-1.84,.15,.91,.203],
  [-2.13,.45,.06,.185],[-1.66,.92,-.65,.189],[-.78,1.02,-1.07,.193],
  [-.34,1.53,-.99,.181],[.34,1.78+.08*sin(t*2.1),-.69,.167],[1.04,1.65+z0*.3,-.31,.147],
  [x0,y0,z0,.154]],18,'scale',0x1264a9,6)
 oval(0x185495,x0+.26,y0,z0,.397,.176,.24,-.19)
 for(const s of sides){
  flare(blue,x0+.252,y0+.096,z0+s*.212,x0+.47,y0+.031,z0+s*.197,.053)
  line(crimson,x0+.56,y0-.077,z0,x0+.82,y0-.16,z0+s*.07,.02)
  tip(gold,x0+.1,y0+.12,z0+s*.13,x0-.19,y0+.38,z0+s*.27,.087)
 }
 const head=1.83+.31*power
 taper(teal,1,-.38,0,head,-.017,.17,.48)
 oval(scale,head,.11,.21,.561,.412,.49,.22)
 oval(ink,head+.27,-.036,.27,.411,.198,.452,.11)
 tip(gold,head+.431,.191,.29,head+.782,-.15,.32,.22)
 for(const s of sides){
  tip(gold,head+.31,.38,.24+s*.38,head-.48,.58,.24+s*.65,.143)
  oval(ink,head+.111,.224,.24+s*.449,.196,.112,.096,-.17)
  flare(blue,head-.04,.241,.24+s*.558,head+.346,.166,.24+s*.522,.097)
 }
}

// A narrow double-edged sword with swept guard and a contrasting spine.
export function sword(k:Kit,c:number,x:number,y:number,z:number,angle:number,r:number){
 const a=cos(angle)*r,b=sin(angle)*r
 k.taper(ink,x-a*.38,y-b*.38,z,x,y,z,.067*r)
 k.flare(gold,x-a*.46,y-b*.46,z,x-a*.32,y-b*.32,z,.103*r)
 k.flare(c,x,y,z,x+1.311*a,y+1.311*b,z,.082*r,.047*r)
 k.line(pearl,x,y,z+.035*r,x+1.19*a,y+1.19*b,z+.037*r,.018*r)
 for(const s of sides){
  k.tip(gold,x,y,z,x+.141*a-s*b*.246,y+.142*b+s*a*.246,z,.098*r)
 }
}

export function immortal(k:Kit,t:number,power:number,low:boolean){
 const {oval,taper,tip,flare,line,path}=k
 k.detail(low)
 const white=0xf7faff,cloth=0x426580,trim=0x78fffc,skin=0xffddb1
 sword(k,trim,-1.55,-1.571,0,.102,3.06)
 // Land both feet on the inclined blade.
 for(const s of sides){
  const x=s*.458,z=s*.141
  path(ink,[[0,-.19,z,.17],[x,-.87,z,.139],[x-.242,-1.278+x*.102,z,.109]],10)
  oval(gold,x-.24,-1.182+x*.102,z,.131,.054,.125)
  oval(ink,x-.15,-1.318+x*.102,z,.247,.097,.128,.102)
 }
 // Pleated outer robe and lapels, jade sash, gilded embroidered hem.
 path(white,[[-.09,.75,0,.108],[-.074,.58,0,.226,.365],[-.03,.29,0,.207,.286],
  [0,.014,0,.179,.208],[-.13,-.42,0,.323,.296],[-.32,-.78,0,.542,.419],
  [-.63,-1.14+.04*sin(t*2),0,.694,.513]],30,'silk',0xd8e7fb)
 for(const s of sides){
  path(cloth,[[-.09,.731,s*.129,.041],[.097,.562,s*.205,.062],
   [.195,.38,s*.047,.047],[.186,.117,-s*.109,.024]],8,'plume',gold)
  const flap=.11*sin(2.5*t+s)
  path(white,[[0,.021,s*.142,.067],[-.34,-.523,s*.291,.195,.126],
   [-.88,-.81+flap,s*.46,.238,.091],[-1.41,-.94+flap,s*.614,.176,.063],
   [-1.84,-.76+flap,s*.642,.002]],12,'silk',0xadd2ff)
  path(gold,[[.06,.024,s*.213,.012],[-.24,-.54,s*.413,.024],
   [-.81,-.94+flap,s*.537,.024],[-1.431,-1.04+flap,s*.667,.011],
   [-1.84,-.76+flap,s*.642,.002]],6)
  for(let i=0;i<(low?1:2);i++){
   const f=.17*sin(t*3.21+i*2+s)
   path(i?cloth:white,[[-.14,.035,s*.18,.059],[-.79,-.259,s*.391,.092],
    [-1.38,-.201+f,s*.51,.114,.056],[-2.08,.04+f,s*.54,.071,.024],
    [-2.78,-.108+f,s*.84,.002]],8,'plume',i?trim:ivory)
  }
 }
 oval(cloth,0,.063,0,.247,.114,.261)
 for(const s of sides){
  oval(gold,0,.061+s*.079,0,.217,.026,.253)
  oval(teal,.018,.055,.246*s,.091,.082,.038)
  const x=s===1?1.07+.24*power:-.993,y=s===1?.51+.25*power:.141+.127*sin(t*2)
  const z=s*.244
  path(white,[[-.09,.598,z,.137],[x*.18,.517,z,.225],[x*.47,.47*y+.261,z,.186],
   [x*.69,y-.051,z,.214],[x*.84,y-.099,z,.277]],20,'silk',0xcde2fa)
  oval(gold,x*.84,y-.099,z,.037,.278,.255)
  oval(cloth,x*.856,y-.099,z,.04,.239,.232)
  path(white,[[x*.671,y,z,.143],[x*.588,y-.399,z,.229,.114],
   [x*.314,y-.691,z+.053,.143,.073],[x*.041,y-.792,z+.077,.008]],14,'silk',0xb5d2ef)
  oval(gold,-.075,.667,z,.205,.082,.166,.08*s)
  oval(skin,x*.96,y,z,.163,.069,.079,.1*s)
  for(let j=0;j<2;j++)taper(skin,x*.993,y-.024*j,z,x*1.162,y+.05-.044*j,z,.03)
  oval(skin,x*.976,y+.037,z+.044,.082,.044,.045,.45*s)
 }
 // Profile with a tapered jaw, hairline, eyes and crown.
 taper(skin,-.069,.622,0,.013,.921,0,.127)
 path(skin,[[.104,.837,0,.054],[.084,.9,0,.122,.126],[.044,1.029,0,.184,.179],
  [.013,1.184,0,.196,.189],[.002,1.301,0,.134]],20)
 oval(ink,-.077,1.249,0,.257,.208,.232)
 oval(ink,-.155,1.097,0,.171,.247,.195)
 oval(ink,-.179,1.501,0,.128,.153,.121)
 oval(skin,.217,1.023,0,.041,.062,.033,-.28)
 oval(0xb26f62,.197,.94,0,.013,.012,.044,-.13)
 for(const s of sides){
  oval(skin,-.029,1.021,s*.179,.056,.069,.033)
  oval(ink,.168,1.073,s*.121,.031,.016,.044,-.057,0,.64*s)
  tip(ink,.204,1.124,s*.052,.121,1.164,s*.19,.019)
  path(ink,[[.117,1.298,s*.069,.074],[.039,1.179,s*.177,.059],
   [.051,1.007,s*.198,.031],[-.047,.834,s*.212,.014],[-.206,.703,s*.301,.002]],7)
 }
 for(let j=0;j<(low?3:6);j++){
  const y=.72+.177*sin(t*2.76+j),z=.063*(j-2.5)
  path(ink,[[-.143,1.241,z,.092],[-.367,1.098,z,.118],[-.868,y+.127,z*1.27,.071],
   [-1.43,y-.089,z*1.47,.052],[-1.94-.211*sin(j),y+.121,z*1.61,.002]],9,'plume',0x254267)
 }
 oval(gold,-.16,1.425,0,.152,.056,.151)
 tip(gold,-.099,1.403,0,.067,1.744,0,.089)
 line(trim,-.429,1.551,.11,.063,1.429,.12,.018)
 // Blades move around an inclined ellipse, alternating behind and in
 // front of the caster. At release they align with the casting hand.
 const n=low?4:6
 for(let i=0;i<n;i++){
  const a=t*1.264+i*tau/n
  const x=1.878*cos(a),y=.36+1.258*sin(a),z=1.32*cos(a+.688)
  sword(k,i%2?blue:trim,x+power*.358,y,z,(1-power)*(.93+.369*sin(a)),.655)
 }
}
