import * as T from 'three'
import type {Enemy} from './game'
import balance from './balance.json'

export const heart=new T.Vector3(0,7.6,4.8)
const {sin,cos,PI}=Math
const smooth=T.MathUtils.smoothstep
type P=[number,number,number]
type Knot=[...P,number]
const ink=0x041525,deep=0x06384c,scale=0x0c6375,teal=0x158390,jade=0x39d2c6
const bronze=0x84421c,gold=0xe99b31,leaf=0xffdc84,ivory=0xffefcb
const pearl=0xc8e4ee,white=0xfcffff,silver=0x7898bc,crimson=0x76282d
const bodyMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.39,metalness:.22})
const goldMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.25,metalness:.52})
const glow=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false,fog:false})
const point=(a:Knot|P)=>new T.Vector3(a[0],a[1],a[2])
const axisZ=new T.Vector3(0,0,1),axisX=new T.Vector3(1,0,0)
const sides=[-1,1]

// Each moving bone is drawn as one indexed mesh with baked color variation.
// The swept cross sections keep a transported frame so hair and horns taper
// continuously through the bends, even at the inflection of the neck.
class Part{
 private positions:number[]=[]
 private colors:number[]=[]
 private indices:number[]=[]
 private rgb=new T.Color()
 vertex(v:T.Vector3,c:number,light:number){
  this.positions.push(v.x,v.y,v.z)
  this.rgb.setHex(c).multiplyScalar(light)
  this.colors.push(this.rgb.r,this.rgb.g,this.rgb.b)
 }
 private join(row:number,n:number){
  for(let j=0;j<n;j++){
   const a=row+j,b=row+(j+1)%n
   this.indices.push(a,b,a+n,b,b+n,a+n)
  }
 }
 sweep(path:Knot[],c:number,n=7,steps=9,flat=1,tip=c){
  const spline=new T.CatmullRomCurve3(path.map(point))
  const dir=new T.Vector3(),v=new T.Vector3(),p=new T.Vector3(),w=new T.Vector3(),u=new T.Vector3()
  const count=path.length-1
  const start=this.positions.length/3
  for(let i=0;i<=steps;i++){
   const t=i/steps,k=Math.min(count-1,Math.floor(t*count))
   const r=Math.max(.003,T.MathUtils.lerp(path[k][3],path[k+1][3],t*count-k))
   spline.getPoint(t,p);spline.getTangent(t,dir)
   if(!i)u.copy(Math.abs(dir.z)>.92?axisX:axisZ)
   w.crossVectors(dir,u).normalize()
   u.crossVectors(w,dir).normalize()
   const hue=i>=steps*.73?tip:c
   for(let j=0;j<n;j++){
    const a=j*2*PI/n
    v.copy(p).addScaledVector(u,r*flat*cos(a)).addScaledVector(w,r*sin(a))
    this.vertex(v,hue,(.66+.54*t)*(.85+.2*cos(a)+.11*cos(a*3)))
   }
   if(i)this.join(start+n*(i-1),n)
  }
  for(let i=1;i<n-1;i++){
   const end=start+steps*n
   this.indices.push(start,start+i+1,start+i,end,end+i,end+i+1)
  }
 }
 oval(center:P,rad:P,c:number,tilt=0,n=10,rows=7){
  const p=point(center),v=new T.Vector3(),start=this.positions.length/3
  for(let i=0;i<=rows;i++){
   const phi=PI*(i/rows-.5)
   for(let j=0;j<n;j++){
    const a=j*PI*2/n,x=cos(phi)*cos(a)*rad[0],y=sin(phi)*rad[1]
    v.set(x*cos(tilt)-y*sin(tilt),x*sin(tilt)+y*cos(tilt),-sin(a)*cos(phi)*rad[2]).add(p)
    this.vertex(v,c,.81+.29*sin(phi))
   }
   if(i)this.join(start+(i-1)*n,n)
  }
 }
 // Overlapping ridged scales laid tangent to the spine.
 plate(center:T.Vector3,right:T.Vector3,up:T.Vector3,normal:T.Vector3,width:number,length:number,c:number,edge:number){
  const a=this.positions.length/3,v=new T.Vector3()
  const row=(x:number,y:number,z:number,hue:number,k=1)=>{
   v.copy(center).addScaledVector(right,width*x).addScaledVector(up,length*y).addScaledVector(normal,width*z)
   this.vertex(v,hue,k)
  }
  row(0,.71,0,c,.26)
  row(-1,.21,-.08,c,.45)
  row(-.86,-.31,.04,c,.84)
  row(0,-.78,.23,edge,1.38)
  row(.86,-.31,.04,c,.79)
  row(1,.21,-.08,c,.4)
  row(0,-.12,.39,c,1.49)
  for(let i=0;i<6;i++)this.indices.push(a+i,a+(i+1)%6,a+6)
 }
 finish(parent:T.Group,name:string,mat:T.Material=bodyMat,offset?:P){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(this.positions,3))
  g.setAttribute('color',new T.Float32BufferAttribute(this.colors,3))
  g.setIndex(this.indices);g.computeVertexNormals()
  const m=new T.Mesh(g,mat)
  m.name=name
  if(offset){g.translate(-offset[0],-offset[1],-offset[2]);m.position.set(...offset)}
  parent.add(m)
  return m
 }
}

function serpent(p:Part,spine:Knot[],rows:number,belly:boolean){
 p.sweep(spine,deep,18,rows*2)
 const curve=new T.CatmullRomCurve3(spine.map(point))
 const dir=new T.Vector3(),front=new T.Vector3(),side=new T.Vector3(),around=new T.Vector3()
 const center=new T.Vector3(),v=new T.Vector3(),normal=new T.Vector3()
 for(let i=0;i<rows;i++){
  const t=(i+.4)/rows
  curve.getPoint(t,center);curve.getTangent(t,dir)
  side.crossVectors(dir,axisZ).normalize();front.crossVectors(side,dir)
  const step=t*(spine.length-1),idx=Math.floor(step)
  const r=T.MathUtils.lerp(spine[idx][3],spine[idx+1][3],step-idx)
  const h=curve.getPoint(Math.min(1,t+1/rows),v).distanceTo(center)
  for(let j=-6;j<=6;j++){
   const a=(j+.48*(i%2))*.32
   const bellyPlate=belly&&Math.abs(a)<.54
   normal.copy(front).multiplyScalar(cos(a)).addScaledVector(side,sin(a))
   around.copy(side).multiplyScalar(cos(a)).addScaledVector(front,-sin(a))
   v.copy(center).addScaledVector(normal,r*1.015)
   const dye=(i+3*j+67)%5===0?teal:scale
   p.plate(v,around,dir,normal,r*.201,h*1.22,bellyPlate?ivory:dye,bellyPlate?gold:jade)
  }
  if(i%2===0){
   const x=center.x-side.x*r,y=center.y-side.y*r,z=center.z-side.z*r
   p.sweep([[x,y,z,r*.18],[x-side.x*.7,y+.42,z-.29,r*.11],[x-side.x*1.44,y+1.18,z-.91,.008]],bronze,5,4,1,leaf)
  }
 }
}

function chest(root:T.Group){
 const p=new Part(),rim=new Part()
 serpent(p,[[2.9,-4,-1,4.4],[1.6,1.2,.4,4.7],[-.12,6,.42,4.04],[-2.6,9.8,-.13,3.34],[-3.2,13.2,-.59,2.91],[-1.44,15.01,.38,2.6],[1.93,14.4,2.03,2.03]],27,true)
 for(let i=0;i<6;i++){
  const y=i*1.16,x=1.83-i*.32
  p.sweep([[x-2.4,y+.66,4.13,.1],[x-1.38,y+.56,4.82,.59],[x,y+.1,5.2,.65],[x+1.38,y+.56,4.93,.59],[x+2.4,y+.66,4.03,.04]],ivory,8,10,.46)
  rim.sweep([[x-2.32,y+.35,4.22,.02],[x-1.13,y+.06,5.03,.088],[x,y-.36,5.31,.12],[x+1.13,y+.06,5.08,.088],[x+2.32,y+.35,4.27,.02]],gold,5,9)
 }
 p.oval([0,7.6,4.12],[2.25,2.14,.49],ink,0,24,10)
 for(let i=0;i<14;i++){
  const a=PI*2*i/14,large=i%2===0
  const ray=(d:number,z:number,r:number,bend=0):Knot=>[d*sin(a+bend),heart.y+d*cos(a+bend),z,r]
  rim.sweep([ray(1.37,4.75,.31),ray(1.91,4.82,.43,.06),ray(large?2.47:2.13,4.55,.23,.16),ray(large?3.23:2.68,4.02,.004,.06)],gold,7,7,.57,leaf)
  rim.sweep([ray(1.61,5.01,.14),ray(1.99,5.08,.12,.035),ray(large?2.57:2.29,4.71,.005,.12)],leaf,5,5)
 }
 for(const [r,s,z,hue] of [[1.59,.19,4.86,bronze],[1.45,.103,5.05,leaf],[1.34,.08,4.97,gold]]){
  const path:Knot[]=[]
  for(let i=0;i<=32;i++)path.push([r*sin(i*PI/16),7.6+r*cos(i*PI/16),z,s])
  rim.sweep(path,hue,7,48)
 }
 p.finish(root,'scales')
 rim.finish(root,'sun crown',goldMat)
 const tail=new Part()
 serpent(tail,[[-4,-4,-4,3.56],[-9,3.14,-5,2.59],[-12.7,7.25,-7,1.82],[-11.5,10,-10,1.35],[-7.12,10.77,-12,1.06],[-2.19,7.16,-12,.52],[3,6.4,-9,.02]],20,false)
 tail.finish(root,'tail',bodyMat,[-4,0,-4])
}
function forelimb(root:T.Group,s:number){
 const p=new Part(),armor=new Part(),arm=new T.Group()
 arm.name=s<0?'port':'starboard'
 root.add(arm)
 arm.position.set(0,s<0?-.98:0,s<0?-.74:.5)
 const x=s*9.83
 p.sweep([[s*2,1.3,-1.2,1.61],[s*4.5,2.24,-1,1.97],[s*6.53,5.3,-1.31,1.82],[s*8.1,6.67,-.38,1.66],[s*9.37,6.94,2.06,1.35],[x,6.46,4.19,1.35]],deep,14,18)
 for(let i=0;i<8;i++){
  const a=i/7,t=sin(a*PI/2),cx=s*(3.4+5.76*t),y=2.1+5.36*a,z=.51+.71*a
  for(let j=-1;j<=1;j++){
   const at=new T.Vector3(cx+j*.8,y+.64-j*.23,z-.25*j*j)
   p.plate(at,axisX,new T.Vector3(0,1,0),axisZ,.57,.91,scale,j===0?leaf:jade)
  }
 }
 p.oval([x,6.16,4.27],[2.05,1.19,1.9],scale,.17*s,16,9)
 for(let j=-1;j<=1;j++){
  const dx=s*j*1.26,cx=x+dx,y=6.6-Math.abs(j)*.43
  p.oval([cx,y,5.13],[.81,.87,1.22],deep,.12*s,12)
  armor.sweep([[cx-.65,y-.05,5.66,.06],[cx,y+.65,5.68,.19],[cx+.65,y-.05,5.66,.06]],gold,6,8)
  p.sweep([[cx,y+.06,5.44,.56],[cx+dx*.23,y-.32,6.39,.55],[cx+dx*.4,y-1.49,6.97,.36],[cx+dx*.26,y-2.98,6.44,.018]],ivory,9,10)
  p.sweep([[cx,y+.29,5.86,.17],[cx+dx*.27,y-.39,6.86,.13],[cx+dx*.4,y-1.58,7.27,.01]],white,5,5)
 }
 p.sweep([[x-s*1.44,5.97,4.03,.7],[x-s*2.46,5.42,5.08,.46],[x-s*2.73,4.56,5.72,.23],[x-s*2.61,4.12,6.1,.01]],ivory,8,9)
 for(let j=0;j<3;j++){
  const h=7.18+j*.46,z=4.6-j*1.02
  armor.sweep([[x-s*1.52,h-.98,z,.05],[x-s*.74,h-.03,z,.18],[x,h+.26,z+.29,.31],[x+s*.89,h+.04,z,.17],[x+s*1.44,h-.73,z,.04]],gold,7,10,.7,leaf)
 }
 p.finish(arm,'knuckles');armor.finish(arm,'bracer',goldMat)
}

function face(root:T.Group){
 const head=new T.Group(),jaw=new T.Group()
 head.name='skull';jaw.name='jaw'
 root.add(head);head.add(jaw)
 const skull=new Part(),horns=new Part(),eyes=new Part(),mane=new Part()
 const lower=new Part(),beard=new Part(),whisker=new Part()
 skull.oval([0,.88,.18],[2.69,2.35,2.19],deep,0,19,11)
 skull.sweep([[0,1.47,.77,1.66],[0,1.06,2.19,1.64],[0,.94,3.62,1.29],[0,1.08,4.58,1.38]],scale,16,12,.69)
 skull.oval([0,1.12,4.46],[1.43,.92,1.02],deep,0,16,9)
 skull.oval([0,-.45,2.26],[1.51,1.69,.67],ink)
 skull.oval([0,-.56,2.78],[1.04,1.26,.23],crimson)
 skull.oval([0,.32,3.48],[1.63,.52,1.48],crimson)
 lower.oval([0,-.43,2.78],[1.57,.6,2.09],deep)
 lower.oval([0,-.11,3.12],[1.38,.37,1.74],crimson)
 lower.oval([0,.04,3.64],[.92,.19,1.12],0xc44354)
 for(const s of sides){
  // Jaw joints, curled lip, canines and a row of smaller incisors.
  lower.sweep([[s*1.67,0,.53,.54],[s*1.37,-.33,2.77,.49],[s*.89,-.53,4.54,.34],[0,-.48,4.89,.25]],teal,8,10)
  lower.sweep([[s*1.58,-.08,1,.03],[s*1.53,-.08,3.15,.11],[s*1.18,-.27,4.41,.1],[0,-.3,5.04,.065]],leaf,6,9)
  skull.sweep([[s*2.17,.38,1.66,.39],[s*1.69,.37,3.26,.31],[s*.99,.22,4.88,.26],[0,.18,5.07,.12]],teal)
  skull.sweep([[s*1.87,.17,2.31,.07],[s*1.74,.17,3.32,.12],[s*1.03,.09,4.91,.085],[0,.14,5.11,.03]],leaf,5,10)
  for(let i=0;i<6;i++){
   const x=s*(.15+i*.26),z=4.91-i*i*.038,r=i===4?.28:.142
   skull.sweep([[x,.19,z,r],[x*1.04,.09-r*2,z+.13,r*.75],[x*.92,.09-r*(i===4?5:3.21),z,.01]],ivory,6,5)
   lower.sweep([[x*.92,-.25,z-.17,r*.79],[x*.89,.12,z-.04,r*.42],[x*.79,r*(i===4?3.15:2.6),z-.12,.008]],ivory,6,4)
  }
  // Socket, white-hot slit and a raised brow casting a sharp angular silhouette.
  skull.oval([s*1.78,1.62,2.02],[1.02,.51,.56],ink,s*.46)
  eyes.oval([s*1.83,1.58,2.56],[.7,.252,.27],0x10edff,s*.48)
  eyes.oval([s*1.83,1.57,2.76],[.34,.15,.14],white,s*.48)
  horns.sweep([[s*.71,1.52,2.94,.12],[s*1.47,2.14,2.38,.38],[s*2.6,2.64,1.75,.34],[s*3.67,3.66,.41,.01]],gold,8,10,1,leaf)
  mane.sweep([[s*.93,1.74,2.86,.084],[s*1.92,2.42,2.43,.27],[s*2.49,2.78,1.94,.25],[s*3.17,3.62,1.51,.01]],white)
  skull.oval([s*.69,1.35,5.16],[.432,.255,.285],ink,-s*.5)
  skull.sweep([[s*.31,1.46,5.37,.039],[s*.64,1.73,5.26,.129],[s*1.06,1.51,5.01,.13],[s*1.29,1.14,4.89,.012]],jade,6,8)
  // Overlapping cheek scutes fan out from the jaw hinge. The three gold
  // whisker cuffs stay fixed to the whisker root as the dragon inhales.
  for(let j=0;j<5;j++){
   const y=1.27-j*.256,x=1.61+j*.074
   skull.sweep([[s*x,y,2.415,.356],[s*(x+.778),y-.31,2.369,.424],
    [s*(x+1.65),y-.123,1.499,.234],[s*(x+2.163),y+.426,1.021,.004]],j%2?deep:scale,6,7,.56,jade)
   horns.sweep([[s*x,y+.019,2.611,.045],[s*(x+.778),y-.086,2.62,.092],
    [s*(x+1.65),y-.027,1.624,.056],[s*(x+2.163),y+.426,1.048,.004]],gold,4,7,1,leaf)
  }
  for(let i=0;i<3;i++){
   const x=1.286+i*.237,y=.751-i*.027,z=4.912-i*.046
   horns.sweep([[s*x,y,z,.185],[s*(x+.143),y-.021,z-.028,.171]],i===1?bronze:leaf,8,2)
  }
  for(let i=0;i<4;i++){
   const z=4.194-i*.451
   skull.sweep([[s*.039,1.907+i*.103,z,.084],[s*.576,1.986+i*.125,z-.184,.198],
    [s*1.15,1.713+i*.14,z-.47,.019]],i%2?scale:teal,5,5,.75,jade)
  }
  // Forked golden antlers, swept outward above the mane.
  horns.sweep([[s*1.21,2.17,.41,.68],[s*2.23,3.68,-.35,.53],[s*4.43,4.11,-1.37,.47],[s*5.94,4.85,-2.25,.32],[s*6.95,6.36,-2.59,.01]],gold,9,16,1,leaf)
  horns.sweep([[s*1.62,3.29,.15,.28],[s*1.3,4.22,-.21,.31],[s*1.85,5.71,.11,.005]],leaf)
  horns.sweep([[s*3.61,3.94,-1.12,.31],[s*4.04,4.64,-1.04,.35],[s*3.83,5.34,-1.46,.25],[s*4.14,6.19,-1.47,.01]],gold,7,9,1,leaf)
  horns.sweep([[s*5.09,4.39,-1.75,.24],[s*6.12,4.26,-1.71,.25],[s*7.81,5.13,-2.19,.01]],leaf)
  horns.sweep([[s*1.82,3.06,.28,.1],[s*2.7,3.66,-.15,.12],[s*4.12,4.07,-.88,.09],[s*5.96,4.87,-1.89,.01]],leaf,5,13)
  skull.sweep([[s*2.22,1.04,.9,.66],[s*3.48,1.11,.02,.71],[s*4.81,1.66,-.93,.004]],teal)
  for(let i=0;i<3;i++){
   const y=.97-i*.51
   skull.sweep([[s*1.53,y,2.36,.31],[s*2.54,y+.08,1.61,.5],[s*(3.99-i*.2),y+.24,.47,.01]],scale)
   horns.sweep([[s*1.73,y-.13,2.71,.03],[s*2.71,y+.08,2.03,.1],[s*3.94,y+.26,.5,.008]],leaf,5,7)
  }
  // Long asymmetric mane locks. A second, finer filament picks up the rim.
  for(let j=0;j<19;j++){
   const t=j/18,k=sin(j*8.77+s),y=3.16-t*5.17
   const length=4.72+3.14*sin(t*PI)+k*.97+(s<0?1.78:0)
   const dy=(.45-t)*6.71
   const lock:Knot[]=[
    [s*.86,y*.66,-.68,.37],[s*2.57,y,-.56+k*.63,.67],
    [s*length*.58,y+.53*dy+k*.41,-1.56,.53],
    [s*length*.81,y+.7*dy+k,-2.08+k*.73,.27],
    [s*length,y+dy+k*.63,-3,.01]]
   mane.sweep(lock,j%3===0?silver:pearl,6,10,.76,white)
   const strand=lock.map(([x,y,z,r]):Knot=>[x,y+.21*r,z+r*.76,r*.17])
   mane.sweep(strand,white,4,9)
  }
  for(let i=0;i<4;i++){
   const x=.16+i*.25
   beard.sweep([[s*x,-.56,4.57,.28],[s*x*1.1,-1.45,4.76,.29],[s*(x+.23),-1.92,4.66,.23],[s*(x+.18),-3.23+i*.34,4.11,.01]],i%2===0?pearl:white,6,9)
  }
  const thread:Knot[]=[[s*1.03,.74,4.94,.123],[s*2.71,.52,4.61,.117],[s*5.03,-.19,4.38,.106],[s*7.37,.32,4.08,.074],[s*9.76,1.63+s*.91,3.63,.058],[s*12.65,1.14+s*.81,2.86,.01]]
  whisker.sweep(thread,0x71ffee,6,30,1,white)
 }
 skull.sweep([[0,1.76,4.62,.02],[0,2,3.13,.18],[0,2.67,2.11,.31],[0,3.47,.86,.06]],teal)
 horns.sweep([[0,2.28,2.25,.06],[0,2.93,1.62,.38],[0,4.16,.63,.005]],gold,7,8,1,leaf)
 // A river-pearl diadem above the brow, separate from the target on the breast.
 for(const s of sides){
  horns.sweep([[0,2.032,2.891,.09],[s*.72,2.69,2.443,.231],[s*1.087,3.433,1.713,.17],
   [s*.84,4.04,1.39,.005]],bronze,7,9,.77,leaf)
  horns.sweep([[0,2.25,2.948,.06],[s*.484,2.793,2.711,.119],[s*.416,3.417,2.056,.008]],leaf,5,7)
 }
 skull.oval([0,2.694,2.381],[.463,.667,.405],ink)
 eyes.oval([0,2.664,2.576],[.341,.481,.297],0x04aece)
 eyes.oval([-.077,2.819,2.826],[.146,.181,.072],white)
 for(let j=-3;j<=3;j++){
  const x=j*.38
  mane.sweep([[x,2.64,.47,.44],[x*.95,3.74,-.32,.39],[x*1.41+.38,4.21,-1.58,.26],[x*1.66+.31,5.17-.24*Math.abs(j),-2.39,.01]],pearl,7,9,1,white)
 }
 skull.finish(head,'snout')
 eyes.finish(head,'eyes',glow)
 horns.finish(head,'antlers',goldMat)
 mane.finish(head,'mane')
 lower.finish(jaw,'fangs')
 beard.finish(jaw,'beard')
 whisker.finish(head,'whiskers',glow,[0,.74,4.94])
 const spark=new Part()
 spark.oval([0,0,0],[.72,.91,.73],0x00bdff)
 spark.oval([0,0,.52],[.44,.62,.31],0xc7faff)
 spark.finish(head,'throat',glow).position.set(0,-.91,3.13)
 const socket=new T.Object3D()
 socket.name='breath';socket.position.set(0,-.81,4.96)
 head.add(socket)
}

// One independent hit mesh for the exposed heart, with a hot filament vortex
// below its surface. The geometry never drifts with the head animation.
const core=new T.ShaderMaterial({
 uniforms:{power:{value:0},t:{value:0},heat:{value:0}},
 vertexShader:`
 varying vec3 v;
 void main(){
  v=normalMatrix*normal;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`,
 fragmentShader:`
 varying vec3 v;
 uniform float power,t,heat;
 void main(){
  vec3 n=normalize(v+vec3(1.e-6));
  vec2 p=n.xy;
  float r=length(p),a=atan(p.y,p.x+.00001);
  float band=.5+.5*sin(r*23.-a*3.+t*6.);
  float flare=exp(-r*r*6.);
  float rim=smoothstep(.74,1.,r);
  vec3 closed=mix(vec3(.027,.012,.026),vec3(.09,.42,.51),max(flare,.47*rim));
  vec3 open=mix(vec3(1.71,.34,.009),vec3(1.88,.092,.004),heat);
  open+=vec3(.86,.72,.11)*band+vec3(2.,1.63,1.13)*flare+rim*vec3(.9,.73,.52);
  gl_FragColor=vec4(mix(closed,open,power),0.);
  #include <colorspace_fragment>
 }`
})
let template:T.Group|undefined
function build(){
 const m=new T.Group()
 chest(m);face(m)
 for(const side of sides)forelimb(m,side)
 const gem=new T.Mesh(new T.SphereGeometry(1.29,28,16),core)
 gem.name='weak';gem.position.copy(heart)
 m.add(gem)
 return m
}

function rig(m:T.Group){
 const node=(name:string)=>m.getObjectByName(name)!
 const gem=node('weak') as T.Mesh<T.SphereGeometry,T.ShaderMaterial>
 const horn=node('antlers') as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>
 const eye=node('eyes') as T.Mesh<T.BufferGeometry,T.MeshBasicMaterial>
 const scales=node('scales') as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>
 const throat=node('throat') as T.Mesh<T.BufferGeometry,T.MeshBasicMaterial>
 const sun=node('sun crown') as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>
 gem.material=core.clone()
 horn.material=goldMat.clone();sun.material=horn.material
 scales.material=bodyMat.clone()
 eye.material=glow.clone();throat.material=eye.material
 return {head:node('skull'),tail:node('tail'),whiskers:node('whiskers'),jaw:node('jaw'),mane:node('mane'),
  beard:node('beard'),port:node('port'),starboard:node('starboard'),gem,horn,eye,scales,throat}
}
const rigs=new WeakMap<T.Group,ReturnType<typeof rig>>()
export function longVuong(){
 template??=build()
 const m=template.clone(),r=rig(m)
 rigs.set(m,r)
 r.head.position.set(1.83,14.3,1.86)
 r.jaw.rotation.x=.43
 return m
}

export function animateLongVuong(m:T.Group,e:Enemy,reduced:boolean,death=0){
 let r=rigs.get(m)
 if(!r){r=rig(m);rigs.set(m,r)}
 const b=balance.boss
 const t=reduced?0:e.age,fade=smooth(death,.12,.74),rage=Number(e.phase===2)
 const charge=1-smooth(e.attack,0,b.warning)
 const recoil=reduced||e.lastSurge===undefined?0:1-smooth(t-e.lastSurge,0,.67)
 const lift=reduced?0:charge-.78*recoil
 const wave=sin(t*1.8),sway=sin(t*1.03)
 r.head.position.set(1.83+.46*sway,14.3+.23*wave+.66*lift-1.6*fade,1.86+.24*sway+1.12*recoil)
 r.head.rotation.set(.205-.125*lift+.54*fade,.12+.138*sway,-.066+.087*wave+.27*fade,'YXZ')
 r.jaw.rotation.x=.28+.074*wave+.35*charge+.11*rage+.21*recoil-.26*fade
 r.throat.scale.setScalar((.45+.6*charge+.22*rage+.058*wave)*(1-fade))
 r.whiskers.rotation.z=.062*sin(t*2.17)
 r.whiskers.rotation.y=reduced?0:.084*sin(t*1.82-.73)-.083*recoil
 r.mane.rotation.z=.048*sin(t*2.43)+.06*lift
 r.mane.rotation.x=.098*lift-.163*recoil
 r.beard.rotation.x=.07*sin(t*2.31)+.13*lift-.086*recoil
 r.tail.rotation.z=.099*sin(t*1.62)-.084*lift+.33*fade
 r.tail.rotation.y=.14*sway
 r.port.rotation.z=.043*sway-.093*lift+.25*fade
 r.starboard.rotation.z=.053*wave+.14*lift-.34*fade
 r.port.rotation.x=-.14*lift+.064*wave
 r.starboard.rotation.x=-.08*lift-.071*sway
 const u=r.gem.material.uniforms
 u.t.value=t;u.heat.value=rage
 u.power.value=(death>0?1:Number(e.weak))*(1-fade)
 r.horn.material.emissive.setHex(rage?0xff3105:0xff9c22).multiplyScalar((.049+.24*rage+.2*charge)*(1-fade))
 r.scales.material.color.setHex(e.frozen?0x9deeff:rage?0xffb492:0xffffff)
 r.scales.material.emissive.setHex(rage?0xd42208:0x027699).multiplyScalar((.06+.15*rage+.04*charge)*(1-fade))
 r.eye.material.color.setRGB(rage?7:1.21,rage?.34:1.29,rage?.055:1.69).multiplyScalar(1-.96*fade)
}
