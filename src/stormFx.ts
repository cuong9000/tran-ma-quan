import * as T from 'three'
import {contactTime,type ThunderChain} from './storm'

type Strip=(path:T.Vector3[],width:number,alpha:number,hot:number,first?:number)=>void
type Glint=(x:number,y:number,z:number,w:number,h:number,power:number,violet:number,halo:number)=>void
type Charm=(x:number,y:number,z:number,scale:number,tilt:number,alpha:number,hot:number)=>void
const smooth=T.MathUtils.smoothstep
const {sin,cos,PI}=Math
const path=(steps:number)=>Array.from({length:steps+1},()=>new T.Vector3())
function jitter(k:number){
 const v=sin(k*13.31+7.1)*23751.14
 return 2*(v-Math.floor(v))-1
}

// Share the same ribbon and flare batches as the classic thunder. A single
// leader propagates from the sky, then each return stroke feeds the next arc.
export function stormFx(strip:Strip,glint:Glint,charm:Charm){
 const leader=path(48),bridge=path(24),twig=path(12)
 const point=new T.Vector3(),prev=new T.Vector3(),delta=new T.Vector3()
 const lateral=new T.Vector3(),up=new T.Vector3(),view=new T.Vector3()
 function branch(p:T.Vector3,seed:number,k:number,length:number,width:number,alpha:number){
  twig[0].copy(p)
  const a=seed*2.4
  for(let j=1;j<=12;j++){
   const u=j/12,f=Math.sqrt(u)*length
   twig[j].set(p.x+f*(cos(a)+.18*jitter(k+j)),p.y+length*(.21*u-u*u+.1*jitter(k+2*j)),
    p.z+f*(sin(a)+.21*jitter(k+3*j)))
  }
  strip(twig,width,alpha,1.6)
 }
 function descend(p:T.Vector3,t:number,seed:number,size:number,low:boolean){
  const charge=smooth(t,-.3,-.1),fade=1-smooth(t,.34,.91)
  if(!fade)return
  const flash=smooth(t,-.035,0)*(1-smooth(t,.079,.23))
  const frame=seed+Math.floor(t*24)*31
  const height=Math.max(28,-p.z*.9),wind=height*(p.x>0?-1:1)*.42
  for(let j=0;j<=48;j++){
   const u=j/48,d=size*Math.min(1,6*u)
   const bend=sin(seed+j*.59)*1.68+cos(seed+j*1.54)*.77
   leader[j].set(p.x+wind*u+d*(bend+.51*jitter(frame+j)),p.y+height*u,
    p.z+d*(1.4*cos(seed+j*.31)+.42*jitter(frame+4*j)))
  }
  // Hold the tip just above its target before the last jump closes the gap.
  const first=Math.ceil((1-charge)*45+(1-smooth(t,-.042,0))*3)
  const alpha=fade*(.62+.37*charge)
  const width=size*(.5+.71*charge+.48*flash)*(.51+.49*fade)
  strip(leader,width,alpha,1.47+flash*1.63,first)
  for(let j=0;j<7;j++){
   if(low&&j%2)continue
   const i=j*5+3
   if(i<first)continue
   branch(leader[i],seed+j*4,frame+j*19,size*(4.5+3.8*sin(j)**2),width*.42,alpha*.91)
  }
  // Four thunder talismans unfold in pairs. The second pair remains
  // suspended through the return strokes, shedding sparks as it burns up.
  const yaw=Math.atan2(-p.x,-p.z)
  for(let i=0;i<4;i++){
   const side=i%2?-1:1,outer=i>>1
   const rise=smooth(t,-.29+outer*.064,-.075+outer*.064)
   const dissipate=smooth(t,.32+.11*outer,.72+.11*outer)
   const d=size*side*((3.3+outer*3.2)*rise+dissipate*1.27)
   const h=size*(3.9+rise*(2.3+outer*2.64)+1.8*dissipate+.33*cos(t*6+i))
   const x=p.x+d*cos(yaw),z=p.z-d*sin(yaw)
   const scale=size*rise*(1-.17*outer)*(1+.2*flash-.44*dissipate)
   const power=rise*(1-dissipate)
   charm(x,p.y+h,z,scale,-side*(.2+.25*outer+.12*sin(t*6)),power,flash)
   glint(x,p.y+h-scale*1.64,z,.92*scale,1.1*scale,power,.41,.73)
  }
  if(t<0){
   const tip=leader[first],r=size*(.44+charge*1.26)
   glint(tip.x,tip.y,tip.z,r,r,charge,1,.76)
   for(let j=0;j<(low?6:12);j++){
    const a=j*2.4+3*t,h=size*(1+(.6+j%4)*(1-charge))
    glint(p.x+cos(a)*h,p.y+h*1.15,p.z+sin(a)*h,.35*size,.64*size,charge,.51,1)
   }
  }
 }
 function connect(a:T.Vector3,b:T.Vector3,t:number,seed:number,size:number,low:boolean){
  if(t<-.13||t>.74)return
  const progress=smooth(t,-.13,0),fade=1-smooth(t,.26,.74)
  const frame=seed+Math.floor(t*24)*29
  delta.subVectors(a,b)
  const length=delta.length(),lift=size*2.3+Math.min(5,length*.25)
  view.set(-b.x,7-b.y,-b.z).normalize()
  lateral.crossVectors(delta,view)
  if(lateral.lengthSq()<.00001)lateral.set(1,0,0)
  lateral.normalize()
  up.crossVectors(lateral,delta).normalize()
  const spread=Math.min(2.6,size*.67+length*.019)
  // Generate backwards so the shared strip writer reveals the link from a.
  bridge[0].copy(b);bridge[24].copy(a)
  for(let j=1;j<24;j++){
   const u=j/24,bulge=sin(PI*u)
   const f=bulge*spread
   const p=bridge[j].copy(b).addScaledVector(delta,u)
   p.y+=bulge*lift
   p.addScaledVector(lateral,f*(sin(seed+j*.68)+.64*jitter(frame+j)))
   p.addScaledVector(up,f*(cos(seed+j*.79)+.71*jitter(frame+5*j)))
  }
  const first=Math.round((1-progress)*24)
  const pulse=1-smooth(t,0,.21)
  const width=size*(.67+.29*pulse)*(.48+.52*fade)
  strip(bridge,width,fade,1.55+pulse*1.1,first)
  if(first<=15)branch(bridge[15],seed,frame,size*1.6,width*.39,fade*.9)
  if(!low&&first<=6)branch(bridge[6],seed+3,frame+6,size*1.9,width*.31,fade*.83)
  if(t<0){
   const tip=bridge[first]
   glint(tip.x,tip.y,tip.z,size*1.3,size*1.3,.96,.34,1.25)
  }
 }
 function shock(p:T.Vector3,t:number,seed:number,size:number,low:boolean){
  if(t<0||t>.9)return
  const energy=1-smooth(t,.27,.69),flash=1-smooth(t,.04,.22)
  const key=seed+Math.floor(t*24)*41
  const r=size*(.97+.48*sin(t*PI*2))
  // Jagged surface discharges crawl around the victim, with the ends
  // closing back onto its body. Filaments fade before the falling sparks.
  for(let j=0;energy&&j<(low?2:3);j++){
   const angle=seed+j*2.094+t*4
   for(let k=0;k<=12;k++){
    const u=k/12,h=sin(PI*u),a=angle+2.56*u
    const d=r*h*(1+.28*jitter(key+3*k+j))
    twig[k].set(p.x+cos(a)*d,p.y+r*(1-2*u+.29*h*jitter(key+k+j)),p.z+sin(a)*d)
   }
   strip(twig,size*(.25+.12*flash),energy,1.3+.8*flash)
  }
  const glow=size*(1.43+2.7*flash)
  glint(p.x,p.y,p.z,glow*1.38,glow,.45*energy+.55*flash,.6,1.27)
  for(let j=0;j<(low?6:13);j++){
   const a=seed+j*2.4,f=.5+.5*jitter(j+seed)
   const d=size*(.37+5.6*f*t),h=size*(.12+(2+7*f)*t-10*t*t)
   const w=size*(.09+.14*f)
   glint(p.x+cos(a)*d,p.y+h,p.z+sin(a)*d,w,2.4*w,
    1-smooth(t,.24,.55+.35*f),j%2,.91)
  }
 }
 return function draw(storm:ThunderChain,low:boolean){
  let first=true
  for(let i=0;i<storm.nodes.length;i++){
   const node=storm.nodes[i],t=storm.age-contactTime(i)
   if(node.missed)continue
   if(t<-.3)break
   const seed=storm.ids[i]*.073+2.7*i
   const size=T.MathUtils.clamp(-node.z*.021,.66,1.78)*(node.reach>2?1.31:1)
   view.set(-node.x,7-node.y,-node.z).normalize()
   point.set(node.x,node.y,node.z).addScaledVector(view,node.reach)
   if(first)descend(point,t,seed,size,low)
   else connect(prev,point,t,seed,size,low)
   shock(point,t,seed,size,low)
   prev.copy(point)
   first=false
  }
 }
}
