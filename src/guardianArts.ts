import {MathUtils} from 'three'
import {sword,type guardianKit} from './guardianModels'
import {skillDuration} from './guardianCombat'
import type {SummonId} from './command'

type Kit=ReturnType<typeof guardianKit>
const {sin,cos,PI}=Math,tau=PI*2,smooth=MathUtils.smoothstep

// Local space, shared by battle and the paused shrine. This envelope is
// cosmetic only. Damage, shields and invulnerability use the simulation clock.
export function stance(id:SummonId,age:number){
 const length=skillDuration[id]
 return smooth(age,0,.18)*(1-smooth(age,length-.41,length))
}
export function survivalArt(k:Kit,id:SummonId,t:number,low:boolean){
 const strength=k.stance
 if(strength<=.001)return
 const open=smooth(t,.06,.31),burst=1-smooth(t,.38,1.06)
 const force=strength*(.74+.26*burst)
 if(id==='dragon'){
  // Jagged coils wrap around the spine. The three splits turn in opposite
  // directions and meet at the crest, leaving the muzzle clear.
  const n=low?15:26
  for(let j=0;j<3;j++){
   let x=0,y=0,z=0
   for(let i=0;i<=n;i++){
    const u=i/n,f=(u-.5)*2,phase=4.5*PI*u+(j===1?-1:1)*t*2.5+j*tau/3
    const r=(.87+.34*open+.13*burst)*(.68+.32*sin(PI*u))
    const shake=.135*sin(125*i+13*j+Math.floor(t*15)*12.17)
    const a=f*(2.32+.42*open),b=.32+sin(phase)*r+shake,c=cos(phase)*r+shake
    if(i){
     const w=(.018+.022*sin(PI*u))*force
     k.line(0x55eaff,x,y,z,a,b,c,w*.55)
     k.ribbon(0x08d7ff,x,y,z,a,b,c,w*3.8,w*3.5,.86,.38,1,.34)
     if(i%5===2)k.flare(0x87ffdf,x,y,z,x+.31,y+.34*cos(phase),z+.16,w*1.1)
    }
    if(i%8===4)k.shine(0x4effff,a,b,c,.6,.92*force)
    x=a;y=b;z=c
   }
  }
 }else if(id==='tiger'){
  // A pair of spectral paws closes from above. Claw tips rake backwards
  // in layered strokes, following the forward shoulder during the pounce.
  const n=low?6:11
  for(let side=-1;side<=1;side+=2){
   for(let i=-1;i<=1;i++){
    const time=t*.98+.067*i
    const drive=.33+.64*(.5+.5*sin(time*tau-1.1))
    let x=0,y=0,z=0,width=0
    for(let j=0;j<=n;j++){
     const f=j/n,a=1.41+.64*drive+.23*i-3.22*f
     const b=-.81+.48*drive+1.84*sin(f*2.18)+.24*i
     const c=side*(.69+.42*sin(PI*f)+.08*i)
     const w=force*(.025+.18*sin(f*PI))
     if(j){
      k.ribbon(i===0?0xff4213:0xff9d23,x,y,z,a,b,c,width,w,.91,.54,1,.28*side)
      if(!low||i===0)k.line(0xffd35a,x,y,z,a,b,c,w*.07)
     }else k.shine(0xff650b,a,b,c,.74,1.25*force)
     x=a;y=b;z=c;width=w
    }
   }
  }
 }else if(id==='phoenix'){
  // An incandescent seed envelops the breast, then peels into two fans
  // of curved pinions as the bird breaks upwards out of the embers.
  const unfold=smooth(t,.22,.8),n=low?9:15
  const heart=force*(1-unfold)
  if(heart>.01){
   k.oval(0xff6012,0,0,0,.96*heart,1.14*heart,.9*heart)
   k.shine(0xff5a09,0,0,.91*heart,2.7,2.1*heart)
  }
  for(let i=0;i<n;i++){
   const a=tau*i/n+.66*t,depth=sin(a),f=cos(a),rise=(i%4)*.2
   const radius=(.54+open*.64+unfold*1.15)*force
   const x=radius*f,z=radius*depth
   const y=-1.15*force+.56*unfold
   const top=(1.16+rise)*force+.72*unfold
   const tip=1.52*unfold+.24
   const w=force*(.24+.07*sin(i*8+t*6))
   k.ribbon(0xff3e08,x*.47,y,z*.47,x,.35,z,.09*force,w,.98,-depth,.14,f)
   k.ribbon(0xff8211,x,.35,z,x*tip+.14*depth,top,z*tip,w,0,.93,-depth,.14,f)
   k.flare(0xff9f22,x,.28,z,x*tip+.15,top+.14,z*tip,.046*force)
   if(i%2===0)k.shine(0xff7312,x,.33,z,.94,1.27*force)
  }
 }else if(id==='turtle'){
  // Thin ribs and translucent facets leave the head and the next attack clear.
  const n=low?7:11
  for(let i=0;i<n;i++){
   const a=i*tau/n+.21
   const x=cos(a)*2.32-.17,z=sin(a)*1.88
   const h=(1.38+.22*cos(3*a)+.14*sin(4*t+i))*open
   const q=.38+.25*sin(2*a)
   const dx=-sin(a),dz=cos(a),mid=(h-.77)*.5
   k.ribbon(0x247bff,x,-.77,z,x*.91,mid,z*.91,.04,.59*force,.6,dx,0,dz)
   k.ribbon(0x47aaff,x*.91,mid,z*.91,x*.82,h,z*.82,.59*force,.03,.58,dx,0,dz)
   for(let sign=-1;sign<=1;sign+=2){
    const qx=x*.91+sign*dx*.28,qz=z*.91+sign*dz*.28
    k.line(0xffcf63,x,-.76,z,qx,mid,qz,.016*force)
    k.line(0x92ddff,qx,mid,qz,x*.82,h,z*.82,.021*force)
   }
   k.flare(0xffea97,x*.82,h-.18,z*.82,x*.79,h+.28,z*.79,.079*force)
   k.shine(0x498eff,x*.82,h,z*.82,.65,.94*force)
   let px=x*.82,py=h,pz=z*.82
   for(let j=1;j<=5;j++){
    const u=j/5,b=(1-u)*.82
    const nx=x*b,ny=h+(2.02-h)*u+q*sin(PI*u),nz=z*b
    k.line(j===1?0xffc65a:0x8adfff,px,py,pz,nx,ny,nz,.015*force)
    k.ribbon(0x359aff,px,py,pz,nx,ny,nz,.14*force,.11*force,.56,dx,0,dz)
    px=nx;py=ny;pz=nz
   }
  }
 }else{
  // Staggered sword formation behind the caster's shoulders. Eight blades
  // match the maximum number of counterattacks in a single cast.
  for(let i=0;i<8;i++){
   const a=(i-3.5)*.327
   const draw=smooth(t,i*.028,.21+i*.028)
   const dive=smooth(t,.51+i*.024,.99+i*.024)
   const x=-.3+sin(a)*(1.32+.45*draw+.74*dive)
   const y=cos(a)*1.29-.41+.41*draw-1.37*dive
   const z=-.58-.16*cos(a*4)+.44*dive
   const r=force*draw
   if(r<.002)continue
   sword(k,i%2?0x90fcff:0x78c7ff,x,y,z,PI*.5-a-PI*dive,r*(.83-.25*dive))
   k.shine(0x67eaff,x,y,z,.41,.97*r)
   k.flare(0x49d8ff,x,y,z,x-.64*sin(a),y-.98*cos(a)+2*dive,z-.43,.073*r)
  }
 }
}
