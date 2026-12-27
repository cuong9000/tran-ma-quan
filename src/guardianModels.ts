import * as T from 'three'

const tau=Math.PI*2, sides=[-1,1]
const gold=0xffba46, ivory=0xffedbc, ink=0x13223a, jade=0x0cd2ac, blue=0x58dfff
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
 const taper=bone(new T.CylinderGeometry(.68,1,1,9),84)
 const tip=bone(new T.ConeGeometry(1,1,7),136)
 const leaf=bone(quill(),96)
 const flare=bone(new T.OctahedronGeometry(1).scale(1,.5,1),150,true)
 const line=bone(new T.CylinderGeometry(1,1,1,5),96,true)
 const hex=bone(new T.CylinderGeometry(.87,1,1,6),48)
 function begin(){
  for(const mesh of meshes)mesh.count=0
 }
 function end(){
  for(const m of meshes){
   m.visible=!!m.count
   if(m.count)m.instanceMatrix.needsUpdate=m.instanceColor!.needsUpdate=true
  }
 }
 function dispose(){
  for(const m of meshes){m.removeFromParent();m.geometry.dispose();m.dispose()}
  mat.dispose()
  bright.dispose()
 }
 return {space,oval,taper,tip,leaf,flare,line,hex,begin,end,dispose}
}

type Kit=ReturnType<typeof guardianKit>

// A double curve runs from the tail through the mane. Belly pearls, gold
// scales and the dorsal fringe all follow the same moving joints.
export function dragon(k:Kit,t:number,power:number,low:boolean){
 const {oval,taper,tip,leaf,flare,line}=k
 const n=low?18:26
 const tail=.89*sin(.29*sin(t*2))-.16+.2*sin(t*2)
 for(let i=0;i<=n;i++){
  const u=i/n,a=u*tau*1.2+.29*sin(t*2)*(1-u)
  const x=-2.45+3.73*u+.28*sin(u*tau*1.4),y=.89*sin(a)-.16+.2*(1-u)*sin(t*2),z=-.72*cos(a)
  const r=.114+.3*sin(u*1.79)
  oval(i%2?teal:0x109680,x,y,z,r+.18,r,r)
  if(!low||i%2===0)oval(i%3?0xf5bc63:ivory,x,y-.14,z+r*.43,r*.92+.11,r*.68,r*.5)
  leaf(i%3?jade:gold,x,y+.09,z,x-.35,y+r+.37,z-.05,.14)
  if(!low)tip(jade,x+.1,y+.08,z+r*.91,x-.15,y,z+r*1.16,.09)
 }
 for(let i=-2;i<=2;i++)leaf(i%2?gold:jade,-2.37,tail,-.64,-3.25,tail+.21*i+.14*sin(t*2+i),-.55,.148)
 const jaw=.17*power
 oval(teal,1.37,.52,-.04,.71,.53,.53,-.15)
 oval(0x36c9a0,1.91,.47,.15,.65,.29,.44,-.2)
 oval(ink,2,.235-jaw*.48,.17,.58,.13+jaw*.48,.32)
 oval(gold,2,.12-jaw,.15,.6,.105,.39,-jaw*.66)
 for(const s of sides){
  const z=s*.33
  for(let j=0;j<5;j++)leaf(j%2?teal:jade,1.39,.6,.06+z,.48-.15*sin(j),1.33-j*.36,z*2,.18)
  taper(gold,1.2,.89,z,.82,1.42,z*1.6,.106)
  tip(ivory,.83,1.41,z*1.6,.32,1.72,z*1.91,.087)
  tip(gold,.96,1.25,z*1.48,1.03,1.79,z*1.94,.083)
  tip(0x0fae9b,1.44,.76,z,.85,1,z*2.34,.21)
  oval(ink,1.7,.65,.08+z*1.32,.25,.131,.074,.23)
  flare(pearl,1.52,.59,.07+z*1.5,1.9,.72,.07+z*1.49,.078)
  tip(gold,1.94,.76,.07+z*1.29,1.11,.94,z*2,.125)
  oval(ink,2.36,.53,.16+z*.82,.081,.045,.053,-.38)
  for(let j=0;j<3;j++)tip(ivory,2.42-j*.16,.32,.14+z*.82,2.4-j*.16,.12+.04*j,.16+z*.82,.046)
  let px=2.37,py=.4,pz=z+.19
  for(let j=1;j<=10;j++){
   const u=j/10
   const x=2.37+sin(u*5.82)*.42-.62*u,y=.42-.95*u+.21*u*sin(t*3+u*5),v=z+.19+s*.71*u
   line(ivory,px,py,pz,x,y,v,.028-u*.013)
   px=x;py=y;pz=v
  }
  // The two front talons are hooked into the cloud beneath its head.
  taper(teal,.85,.29,z,.37,-.59,z*2.15,.186)
  taper(jade,.37,-.59,z*2.15,.96,-.71,z*2.17,.158)
  oval(gold,.81,-.678,z*2.16,.079,.182,.15,-.11)
  for(let j=-1;j<=1;j++)tip(ivory,.94,-.7,z*2.17,1.28,-.96+j*.14,z*2.37,.066)
 }
 flare(0x82fff6,1.48,.83,.34,1.49,1.17,.38,.115)
}

export function tiger(k:Kit,t:number,power:number,low:boolean){
 const {oval,leaf,tip,taper,line,flare}=k
 const white=0xe9f7ff,grey=0x7da4c6
 oval(white,-.11,.11,0,1.48,.69,.68,.11)
 oval(grey,-1.05,.09,0,.67,.65,.65)
 oval(white,.8,.31,0,.88,.83,.74)
 // Alternating shoulder, wrist and hock arcs produce a bounding stride.
 for(const s of sides){
  const stride=sin(t*6+s*1.1)*.31,z=.43*s
  for(const front of [true,false]){
   const hip=front?.69:-1.02
   const knee=front?.69+stride:-.76-stride
   const ankle=front?1.24+stride+power*.49:-1.55-stride
   const lift=.18*cos(t*6+s*1.1)+(front?power*.5:0)
   oval(white,hip,.02,z,.49,.62,.36)
   oval(white,knee,-.54+lift,z*1.19,.238,.246,.252)
   taper(white,hip,.03,z,knee,-.58+lift,z*1.19,.35)
   taper(white,knee,-.49+lift,z*1.19,ankle,-.99+lift,z*1.34,.238)
   oval(gold,ankle-.06,-.89+lift,z*1.34,.255,.111,.223,.18)
   oval(white,ankle+.08,-1.07+lift,z*1.34,.35,.18,.22)
   for(let j=-1;j<=1;j++)tip(blue,ankle+.28,-1.04+lift,z*1.36+j*.131,ankle+.54,-1.16+lift,z*1.36+j*.131,.051)
   for(let j=0;j<3;j++)tip(ink,hip-.24,.29-.19*j,z+s*.27,hip+.22,.15-.19*j,z+s*.4,.105)
  }
  for(let i=0;i<5;i++){
   const x=-.87+i*.32
   tip(ink,x,.78,z*.66,x+.25,.13+.17*(i%2),z*1.75,.154)
  }
 }
 let x=-1.32,y=.28
 for(let i=1;i<=13;i++){
  const a=i*.19
  const nx=-1.32-1.34*sin(a),ny=.28+.73*(1-cos(a))+.154*sin(a*2+t*3)
  taper(i%2?ink:white,x,y,0,nx,ny,0,.122)
  x=nx;y=ny
 }
 oval(white,1.41,.65,.21,.716,.691,.76)
 oval(ink,1.94,.32,.39,.413,.23+power*.111,.433)
 for(const s of sides){
  const z=.21+s*.615
  oval(ink,1.19,1.15,z,.22,.314,.18,.21)
  oval(gold,1.22,1.17,z+.06,.17,.219,.15,.27)
  for(let i=0;i<4;i++)leaf(i===1?grey:white,1.48,.83-i*.18,z,.72,.71-i*.34,z+s*.26,.16)
  for(let i=0;i<2;i++)tip(ink,1.22,.67-i*.24,z+s*.164,1.91,.47-i*.222,z+s*.013,.088)
  oval(white,1.977,.45,.39+s*.248,.35,.229,.265)
  tip(ivory,2.173,.382,.39+s*.279,2.21,.054,.39+s*.24,.082)
  const ez=.32+s*.52
  oval(ink,1.806,.838,ez,.246,.144,.122,-.29)
  flare(blue,1.654,.923,ez+s*.128,1.996,.797,ez+s*.109,.091)
  tip(ink,1.49,1.184,z,1.939,.929,.27+s*.48,.111)
  if(!low)for(let j=0;j<3;j++)line(ivory,2,.53,.39+s*.4,2.36-j*.12,.38-j*.112,.39+s*1.2,.013)
 }
 oval(ink,2.244,.58,.442,.104,.083,.172)
 oval(gold,1.362,1.262,.32,.27,.117,.237)
 for(let i=0;i<3;i++)tip(ink,1.69-.18*i,1.22+.058*i,.35,1.71-.18*i,1.08,.78,.112)
}

export function phoenix(k:Kit,t:number,power:number,low:boolean){
 const {oval,tip,leaf,flare,taper}=k
 const vermilion=0xee3908,sun=0xff8a0c
 const beat=sin(5.5*t)*.625+.5-power*.55
 for(const s of sides){
  const y=s===1?beat:.56*beat+.53
  const joint=.76+y*.59
  taper(crimson,.4,.18,.19*s,-.32,joint,.97*s,.325)
  for(let i=0;i<10;i++){
   const u=i/9
   const x=-2.24+u*(s===1?2.29:3.11)
    const endY=.41+(s===1?1.06:1.23)*y+u*.63-.65*(1-u)**2
   const z=s*(1.26+u*1.27-y*.39)
   leaf(i%3===0?sun:vermilion,.31-.47*(1-u),.32,.38*s,x,endY,z,.265)
   leaf(i%2?gold:crimson,.38,.22,.31*s,x*.63,endY*.71,z*.83,.23)
   if(!low||i%2===0)flare(0xffe774,x*.51,endY*.55,z*.59,x,endY,z,.032)
  }
 }
 const tails=low?5:9
 for(let i=0;i<tails;i++){
  const u=i/(tails-1)-.5
  const y=-.69+1.86*u+.33*sin(t*4+i*1.2),z=u*1.92
  const x=-3.1+Math.abs(u)
  leaf(i%2?vermilion:gold,.18,0,0,-1.68,y*.58,z*.48,.27)
  leaf(i%2?gold:crimson,-1.13,y*.45,z*.39,x,y,z,.141)
  flare(i%2?sun:pearl,-1.11,y*.45,z*.39,x-.18,y,z,.061)
 }
 oval(crimson,.36,.09,0,1.06,.51,.498,.26)
 oval(sun,.8,.07,.11,.733,.413,.398,.48)
 taper(crimson,.85,.2,0,1.26,.9,.06,.278)
 oval(vermilion,1.38,.879,.07,.422,.325,.35)
 for(let i=-1;i<=1;i++)leaf(i===0?gold:vermilion,1.271,1,.1,.48,1.62+i*.31,.09+i*.31,.093)
 tip(gold,1.64,.823,.11,2.156,.62,.141,.211)
 tip(ivory,1.882,.744,.116,1.962,.49,.113,.083)
 for(const s of sides){
  oval(ink,1.568,.97,.07+s*.265,.173,.081,.05,.25)
  flare(pearl,1.445,.924,.07+s*.31,1.686,1.024,.07+s*.31,.049)
  taper(gold,.34,-.19,s*.219,.28,-.594,s*.418,.076)
  for(let i=-1;i<=1;i++)tip(gold,.28,-.58,s*.418,.61,-.812+i*.109,s*.43,.053)
 }
}

export function turtle(k:Kit,t:number,power:number,low:boolean){
 const {oval,tip,taper,leaf,hex,flare,line}=k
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
   flare(azure,x+.055*a,y+.116,b*1.16,x+.221*a,y+.34+power*.178,b*1.52,.084)
  }
 }
 for(const s of sides){
  for(let i=-1;i<=1;i+=2){
   const x=-.24+i*1.19,z=s*.81,f=.16*sin(t*2.2+i*1.9+s)
   taper(0x2d5367,x,-.24,z,x+i*.38+f,-.91,z*1.26,.376)
   oval(dark,x+i*.38+f,-1,z*1.26,.43,.286,.37)
   oval(gold,x+i*.38+f,-.864,z*1.26,.424,.071,.377)
   for(let j=-1;j<=1;j++)tip(ivory,x+i*.39+f,-1.09,z*1.26+j*.173,x+i*.38+f+.381,-1.25,z*1.26+j*.181,.085)
  }
  for(let j=0;j<5;j++){
   const x=(j-2)*.62
   leaf(0x1d4561,x-.2,-.17,s*1.28,x-.44,-.46,s*1.63,.287)
   flare(blue,x-.239,-.182,s*1.31,x-.44,-.48,s*1.65,.046)
  }
 }
 // A separate indigo serpent circles up behind the shell, then strikes
 // from over the turtle's brow. The tail wraps across its front.
 const n=low?25:38
 let x0=0,y0=0,z0=0
 for(let i=0;i<=n;i++){
  const u=i/n,a=u*tau-1.72
  const x=-.27+1.98*cos(a)+.111*sin(2*t+3*a),y=-.57+u*1.79+.61*sin(2*a+.16*t),z=1.53*sin(a)
  if(i)taper(i%4===0?gold:0x1659a4,x0,y0,z0,x,y,z,.079+.127*u)
  if(i&&!low)line(blue,x0,y0+.076,z0,x,y+.076,z,.019)
  x0=x;y0=y;z0=z
 }
 for(let i=1;i<=9;i++){
  const u=i/9
  const x=x0+(1.51+.31*power-x0)/(10-i)
  const y=1.13+.68*sin(u*2.94)+.113*sin(t*2.1+u)
  const z=-1.46+1.7*u
  taper(i%3?0x186fb2:gold,x0,y0,z0,x,y,z,.18)
  x0=x;y0=y;z0=z
 }
 oval(0x185495,x0+.26,y0,z0,.397,.176,.24,-.19)
 flare(jade,x0+.252,y0+.096,z0+.238,x0+.443,y0+.075,z0+.206,.056)
 for(const s of sides){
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
 const {oval,taper,tip,flare,line,leaf}=k
 const white=0xe4fbff, cloth=0x1b5592, trim=0x78fffc
 // Sleeves and sash stream behind a rider balancing on a broad flying sword.
 sword(k,trim,-1.55,-1.571,0,.102,3.06)
 for(let i=0;i<(low?4:7);i++){
  const v=i*.91
  const y=-.48+.31*sin(v+t*4)
  leaf(i%2?white:cloth,-.19,.02,.19*cos(v),-1.44,y,.41*cos(v),.172)
  leaf(i%2?trim:cloth,-1.29,y,.41*cos(v),-2.64,.18*sin(v+.57*t)+y+.241,.65*cos(v+.71),.099)
 }
 for(const s of sides){
  const x=s*.488,z=s*.222
  taper(ink,0,-.19,z,x,-.94,z,.17)
  taper(ink,x,-.94,z,x-.242,-1.352,z,.127)
  oval(gold,x-.24,-1.2,z,.131,.071,.132)
  oval(ink,x-.15,-1.356,z,.247,.117,.149)
 }
 taper(cloth,-.36,-1.124,0,0,-.062,0,.597)
 taper(white,-.27,-1.137,.231,.03,-.083,.144,.397)
 for(const s of sides){
  leaf(white,-.11,.118,s*.19,-.86,-1.226,s*.448,.273)
  tip(gold,.16,-.156,s*.277,-.6,-1.156,s*.454,.069)
 }
 taper(white,0,-.08,0,-.064,.71,0,.366)
 taper(cloth,-.044,.109,0,-.086,.737,0,.311)
 line(0xffdf9e,-.256,.7,.287,.169,.11,.316,.031)
 line(0xffdf9e,.17,.7,.281,-.15,.12,.322,.026)
 taper(gold,0,-.07,0,-.018,.059,0,.418)
 oval(teal,.046,0,.367,.116,.124,.063)
 for(const s of sides){
  const armX=s===1?1.07+.24*power:-.993
  const armY=s===1?.51+.25*power:.141+.127*sin(t*2)
  const z=s*.244
  taper(white,armX*.78,armY,z,-.08,.621,z,.334)
  oval(gold,-.062,.667,z,.287,.128,.22,.08*s)
  taper(cloth,armX*.857,armY,z,armX*.768,armY,z,.326)
  taper(gold,armX*.875,armY,z,armX*.847,armY,z,.334)
  leaf(white,armX*.722,armY,z,armX*.45,armY-.768,z,.23)
  oval(ivory,armX*.98,armY,z,.177,.098,.093,.1*s)
 }
 // Long black hair, jade pin, bun and golden coronet.
 oval(ivory,.084,1.064,.083,.264,.334,.273)
 oval(ink,-.107,1.191,.013,.331,.358,.301)
 oval(ink,-.228,1.508,-.062,.172,.195,.184)
 for(let j=0;j<4;j++){
  const y=.459+.17*sin(t*3+j)
  leaf(ink,-.152,1.178,.073*j,-1.328,y+.079*j,.09*j,.122)
  leaf(ink,-1.223,y+.085*j,.09*j,-1.864,y+.233*sin(t*3.65+j),.061*j,.057)
 }
 taper(gold,-.179,1.402,0,-.219,1.522,0,.203)
 tip(gold,-.111,1.36,.037,.119,1.805,.006,.122)
 line(trim,-.492,1.56,.173,.136,1.431,.173,.028)
 tip(ink,.082,1.19,.351,.336,1.122,.222,.048)
 flare(0x397995,.092,1.127,.348,.328,1.059,.226,.032)
 // Blades move around an inclined ellipse, alternating behind and in
 // front of the caster. At release they align with the casting hand.
 const n=low?4:6
 for(let i=0;i<n;i++){
  const a=t*1.264+i*tau/n
  const x=1.878*cos(a),y=.36+1.258*sin(a),z=1.32*cos(a+.688)
  sword(k,i%2?blue:trim,x+power*.358,y,z,(1-power)*(.93+.369*sin(a)),.655)
 }
}
