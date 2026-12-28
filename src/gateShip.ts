import * as T from 'three'

type P=[number,number,number]
const pi=Math.PI, {sin,cos,abs}=Math

// Keep the raised rails, both decks, spars and all of the standing rigging
// in the same draw. A second material handles the brass and a third the lamps.
class Yard {
 private xyz:number[]=[]
 private rgb:number[]=[]
 private faces:number[]=[]
 private c=new T.Color()
 panel(a:P,b:P,c:P,d:P,tint:number,shade=1){
  const i=this.xyz.length/3
  this.xyz.push(...a,...b,...c,...d)
  this.faces.push(i,i+1,i+2,i,i+2,i+3)
  this.c.setHex(tint).multiplyScalar(shade)
  for(let j=0;j<4;j++)this.rgb.push(this.c.r,this.c.g,this.c.b)
 }
 beam(a:P,b:P,w:number,tint:number,end=w,n=4){
  const dir=new T.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize()
  const u=new T.Vector3(0,0,1)
  if(abs(dir.z)>.9)u.set(0,1,0)
  const v=new T.Vector3().crossVectors(dir,u).normalize()
  u.crossVectors(v,dir)
  const at=(p:P,r:number,k:number):P=>{
   const a=(k+.5)*pi*2/n,s=r*sin(a),c=r*cos(a)
   return [p[0]+s*v.x+c*u.x,p[1]+s*v.y+c*u.y,p[2]+s*v.z+c*u.z]
  }
  for(let k=0;k<n;k++)this.panel(at(a,w,k),at(a,w,k+1),at(b,end,k+1),at(b,end,k),tint)
 }
 mesh(name:string,material:T.Material){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(this.xyz,3))
  g.setAttribute('color',new T.Float32BufferAttribute(this.rgb,3))
  g.setIndex(this.faces)
  g.computeVertexNormals()
  const m=new T.Mesh(g,material)
  m.name=name
  return m
 }
}

// Dyed linen. Two rectangular bolts share the same weave and reinforced
// hems, only the centre mast carries the gilded eight-petal sun.
function linen(){
 let seed=409
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const w=512,h=256,pixels=new Uint8Array(w*h*4)
 for(let y=0;y<h;y++){
  const thread=rand()*.07,v=(y+.5)/h
  for(let x=0;x<w;x++){
   const u=(x%256+.5)/256,dx=(u-.5)*2,dy=(v-.48)*2.95
   const r=Math.hypot(dx,dy),angle=Math.atan2(dy,dx)
   const border=Math.min(u,1-u,v*1.5,(1-v)*1.5)
   const crest=x<256&&(abs(r-.485)<.018||abs(r-.54)<.009||
    r<.1||abs(r-.145)<.012||r>.18&&r<.432&&abs(sin(4*angle))<.78*sin((r-.18)*12.4))
   const gilt=crest||abs(border-.045)<.005
   const seam=abs(u*9-Math.round(u*9))<.023
   const factor=(.81+thread+.18*rand()+.05*sin(113*u+sin(9*v))+.055*cos(u*19+sin(v*7)))*(seam?.79:1)*(border<.026?.54:1)
   const k=4*(y*w+x)
   pixels[k]=Math.min(255,factor*(gilt?253:237))
   pixels[k+1]=factor*(gilt?167:42+17*v)
   pixels[k+2]=factor*(gilt?56:23+15*u)
   pixels[k+3]=255
  }
 }
 const t=new T.DataTexture(pixels,w,h)
 t.colorSpace=T.SRGBColorSpace
 t.magFilter=T.LinearFilter
 t.minFilter=T.LinearMipmapLinearFilter
 t.generateMipmaps=true
 t.needsUpdate=true
 return t
}

// +X is the bow. XZ is the water plane. All mutable vertices are in shared
// sail geometry, so distant boats cloned from root need no separate updates.
export function gateShip(){
 const root=new T.Group()
 root.name='Red sail junk'
 const wood=new Yard(),trim=new Yard(),light=new Yard()
 const oak=0x713321,pitch=0x23171d,rope=0x301b15,gilt=0xeaa34d,brass=0xae622c,teal=0x11303a
 const deck=(t:number)=>.72+.75*(1-t)**4+.92*t**6
 const section=(t:number,side:number,v=1,raise=0,lip=0):P=>{
  const width=.83+.31*sin(pi*t)-.78*t**4
  return [(2*t-1)*(4-.69*(1-v)),-.59+v*(deck(t)+.59)+raise,side*(width*(.31+.69*sin(1.62*v))+lip)]
 }
 const planks=[0x181822,0x24212a,0x322129,0x472123,0x583229,0x472723,0x663526,teal,0x772c23,pitch]
 for(const side of [-1,1]){
  for(let i=0;i<24;i++){
   const a=i/24,b=(i+1)/24
   planks.forEach((c,j)=>{
    const p=(u:number,k:number)=>section(u,side,k/10)
    wood.panel(p(a,j),p(b,j),p(b,j+1),p(a,j+1),c,.87+.12*cos(i*1.67+j))
   })
   for(const [level,y,w] of [[.46,0,.032],[.79,0,.05],[1,.02,.062],[1,.29,.034]]){
    const rail=(u:number)=>section(u,side,level,y,.018)
    const gold=level===.79||y>.1
    ;(gold?trim:wood).beam(rail(a),rail(b),w,gold?gilt:pitch)
   }
   if(i%2===0||i===23){
    const foot=section(a,side,1,0,.017)
    wood.beam(foot,section(a,side,1,.32,.017),.045,oak)
    trim.beam(section(a,side,1,.28,.017),section(a,side,1,.35,.017),.052,gilt,.029)
    wood.beam(section(a,side,.47,0,.02),foot,.034,pitch)
   }
   for(let j=0;j<4;j++){
    const p=(u:number,k:number)=>section(u,side*k/4,1,-.027)
    wood.panel(p(a,j),p(b,j),p(b,j+1),p(a,j+1),j%2?0x995c36:0x75432c)
   }
  }
  // Bronze-rimmed oculi, a painted eye near the high prow and knotted fenders.
  for(const t of [.21,.32,.43,.54,.65,.76,.91]){
   const [x,y,z]=section(t,side,t>.9?.87:.66)
   const r=t>.9?.103:.078
   trim.beam([x,y,z-.04*side],[x,y,z+.061*side],r,gilt,r,9)
   wood.beam([x,y,z+.059*side],[x,y,z+.076*side],r*.77,pitch,.001,9)
  }
  for(const t of [.29,.66]){
   const [x,y,z]=section(t,side,1,.26)
   wood.beam([x,y,z],[x,y-.48,z+side*.09],.027,rope)
   for(let j=0;j<10;j++){
    const at=(k:number):P=>[x+.147*sin(k*pi/5),y-.51+.147*cos(k*pi/5),z+side*.1]
    wood.beam(at(j),at(j+1),.043,j%2?0xaf8249:0x8b522e)
   }
  }
 }
 for(const end of [0,1]){
  for(let i=0;i<5;i++){
   const p=(side:number,j:number)=>section(end,side,j/5)
   wood.panel(p(-1,i),p(1,i),p(1,i+1),p(-1,i+1),oak)
  }
  for(const h of [.02,.3])trim.beam(section(end,-1,1,h),section(end,1,1,h),.039,gilt)
 }
 // Raised stern gallery with a cambered tile roof and latticework.
 for(const side of [-1,1]){
  const z=.821*side
  wood.panel([-3.87,1,z],[-2.14,.8,z],[-2.14,2.07,z],[-3.87,2.07,z],oak)
  for(let j=0;j<6;j++){
   const x=-3.81+j*.277,w=z+side*.016
   light.panel([x,1.49,w],[x+.211,1.49,w],[x+.211,1.91,w],[x,1.91,w],j%3?0xffc165:0xee772d)
   const p=w+side*.02
   wood.beam([x+.105,1.48,p],[x+.105,1.92,p],.021,pitch)
  }
  for(const h of [1.44,1.72,1.99])wood.beam([-3.89,h,z*1.06],[-2.14,h,z*1.06],.037,pitch)
  const roof=(t:number,v:number):P=>[-4+2.015*t,2.39-.34*v+.14*v*v+.18*(2*t-1)**4*v,side*v*1.078]
  for(let j=0;j<14;j++){
   const a=j/14,b=(j+1)/14
   for(let k=0;k<3;k++){
    const u=k/3,v=(k+1)/3
    wood.panel(roof(a,u),roof(b,u),roof(b,v),roof(a,v),teal)
   }
   wood.beam(roof(a,0),roof(a,1),.03,0x244451)
   trim.beam(roof(a,1),roof(b,1),.04,gilt)
  }
  for(const x of [-3.87,-2.14]){
   wood.panel([x,.95,0],[x,.95,z],[x,2.16,z],[x,2.38,0],x< -3?oak:pitch)
   wood.beam([x,1,z],[x,2.16,z],.071,pitch)
  }
  // Warm lamps are light-independent so they read in the shaded side.
  for(const [x,y,d] of [[-3.72,2.08,1.054],[-2.23,2.04,1.054],[3.29,1.91,.41]]){
   const p=(h:number):P=>[x,y+h,d*side]
   wood.beam(p(0),p(-.51),.018,pitch)
   const radii=[.048,.111,.139,.135,.108,.045]
   for(let j=1;j<radii.length;j++)light.beam(p(-.047-j*.062),p(.015-j*.062),radii[j],j===1||j===5?0xe95413:0xffb943,radii[j-1],8)
   for(const h of [-.083,-.375])trim.beam(p(h),p(h+.045),.076,brass)
  }
  wood.beam([3.29,1.13,0],[3.29,1.95,side*.41],.034,pitch)
 }
 trim.beam([-4,2.4,0],[-1.98,2.4,0],.044,gilt)
 wood.beam([-4,.97,0],[-3.82,-.43,0],.082,oak)
 wood.beam([3.18,1.17,0],[4,1.98,0],.129,oak,.092)
 trim.beam([3.94,1.92,0],[4,2.19,0],.101,gilt,.01)

 const position:number[]=[],uv:number[]=[],color:number[]=[],index:number[]=[]
 const gust:number[]=[],phase:number[]=[]
 function surface(cols:number,rows:number,emblem:boolean,point:(u:number,v:number)=>P,amplitude:(u:number,v:number)=>number,shade:(u:number,v:number)=>number){
  const base=position.length/3,stride=cols+1
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
   const u=i/cols,v=j/rows
   const p=point(u,v),l=shade(u,v)
   position.push(...p)
   uv.push((emblem?0:.5)+.001+u*.498,v)
   color.push(l,l,l)
   gust.push(amplitude(u,v))
   phase.push(p[0]*2.4+p[1]*1.37)
   if(i<cols&&j<rows){
    const a=base+j*stride+i
    index.push(a,a+1,a+stride+1,a,a+stride+1,a+stride)
   }
  }
 }
 function rig(x:number,base:number,top:number,width:number,count:number,main=false){
  const head=top-.44,r=main?.078:.056
  const pole=(h:number):P=>[x-.045*h,h,0]
  wood.beam(pole(deck((x+4)/8)-.1),pole(top),r,pitch,.55*r,7)
  for(const h of [base-.07,head-.5,top-.37,top-.08])trim.beam(pole(h),pole(h+.063),r*1.15,brass)
  trim.beam(pole(top),pole(top+.135),r,gilt,.001,6)
  // Scalloped leech and swept upper yard. The boom ends sit on the same
  // arc as the panels, which are slack only between adjacent battens.
  const cloth=(u:number,v:number):P=>{
   const swell=abs(sin(pi*count*v))
   const fore=.232-.156*v**3
   const aft=-.768-.09*sin(v*pi)+.212*v**2.75+.018*swell
   const dx=width*(aft+(fore-aft)*u)
   const h=base+(head-base)*v+(1-u)*width*(.071-.296*v)+.025*sin(17*u)*swell
   return [x-.045*h+dx,h,.097-.17*dx+width*(.024*swell+.097*sin(u*pi))]
  }
  surface(14,count*5,main,cloth,(u,v)=>width*.019*(1-.6*u)*abs(sin(pi*v*count)),(u,v)=>
   (.63+.36*abs(sin(pi*v*count))+.14*v)*(.84+.16*cos(u*pi)+.039*cos(41*u)))
  for(let j=0;j<=count;j++){
   const v=j/count
   const point=(u:number):P=>{
    const p=cloth(u,v)
    p[2]+=.017
    return p
   }
   for(let i=0;i<6;i++)wood.beam(point(i/6),point((i+1)/6),j===count||!j?.036:.019,j===count||!j?oak:0x572721)
   if(j>0)wood.beam(point(0),cloth(0,(j-1)/count),.017,brass)
   if(j%2===0)wood.beam(point(0),[x-width*.8,base-.46,.27],.008,rope,.008,3)
  }
  for(const side of [-1,1]){
   const t=(x+4)/8
   wood.beam(section(t-.062,side),pole(head-.06),.012,rope,.012,3)
   wood.beam(section(t+.062,side),pole(head-.06),.012,rope,.012,3)
  }
  const length=main?1.57:1.04
  surface(12,2,false,(u,v)=>{
   const d=length*(1-u)*(1-.23*sin(pi*v))
   return [pole(top)[0]-d,top-.09+.068*sin(7*u)-d*.093-(1-v)*.29,.13*sin(u*8)]
  },u=>.126*(1-u),()=>1.33)
  return pole(top-.39)
 }
 const aft=rig(-2.86,2.58,4.79,1.07,5)
 const mast=rig(.13,1.85,7.43,3.01,8,true)
 const fore=rig(2.53,1.63,5.81,1.99,6)
 for(const [a,b] of [[aft,mast],[mast,fore],[fore,[3.97,1.97,0] as P],[aft,[-3.97,2.43,0] as P]])wood.beam(a,b,.014,rope,.014,3)
 const sails=new T.BufferGeometry()
 const vertices=new T.Float32BufferAttribute(position,3).setUsage(T.DynamicDrawUsage)
 sails.setAttribute('position',vertices)
 sails.setAttribute('color',new T.Float32BufferAttribute(color,3))
 sails.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 sails.setIndex(index)
 sails.computeVertexNormals()
 const cloth=linen()
 const canvas=new T.Mesh(sails,new T.MeshStandardMaterial({
  side:T.DoubleSide,vertexColors:true,map:cloth,roughness:.91,emissiveMap:cloth,emissive:0xff3715,emissiveIntensity:.38
 }))
 canvas.name='Battened sails'
 const common={vertexColors:true,side:T.DoubleSide}
 root.add(wood.mesh('Hull and rigging',new T.MeshStandardMaterial({...common,roughness:.65})),
  trim.mesh('Brass railings',new T.MeshStandardMaterial({...common,metalness:.55,roughness:.36})),
  light.mesh('Gallery and lamps',new T.MeshBasicMaterial({...common,toneMapped:false})),canvas)
 function update(time:number){
  for(let i=0;i<gust.length;i++)vertices.setZ(i,position[i*3+2]+gust[i]*sin(3*time+phase[i]))
  vertices.needsUpdate=true
 }
 return {root,update}
}
