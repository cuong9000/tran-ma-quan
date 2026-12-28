import {displayed} from './i18n'
import * as T from 'three'
import {aimHeight, type Campaign} from './campaigns'
import type {Enemy,Game} from './game'
import type {DepthUniforms} from './post'
import {lesson,suggestedSpell} from './tutor'
import {bossArts} from './challenge'
import './omenFx.css'

type Event=NonNullable<Game['director']['active']>
type Cue='danger'|'blast'|'critical'|'loot'
const smooth=T.MathUtils.smoothstep
const {sin,cos,PI}=Math
const regions:Record<Campaign,number>={mountain:0xff732a,coast:0x40eaff,grove:0x9af14f,heaven:0x54b4ff,abyss:0xff362d}
const amethyst=0xdc6bff,fortune=0xffbd35,jade=0x32ffb7
const nextTier=[5,15,30]
const keepHint=new Set(['shield','mana','rage','mist','rescue'])

// All the runes, ruptures and soul filaments share one depth-tested draw.
// Edges stay dark on bright sky, and the hot spine triggers existing HDR bloom.
class Ink {
 eye=7
 private xyz=new T.BufferAttribute(new Float32Array(3072*3),3).setUsage(T.DynamicDrawUsage)
 private color=new T.BufferAttribute(new Float32Array(3072*4),4).setUsage(T.DynamicDrawUsage)
 private edge=new T.BufferAttribute(new Float32Array(3072),1)
 private tint=new T.Color()
 private from=new T.Vector3()
 private normal=new T.Vector3()
 private first=true
 private radius=0
 private opacity=0
 private count=0
 private mesh:T.Mesh<T.BufferGeometry,T.ShaderMaterial>
 constructor(root:T.Object3D,depth?:DepthUniforms){
  const geo=new T.BufferGeometry()
  for(let n=0;n<this.edge.count;n+=6)this.edge.array.set([-1,1,-1,1,1,-1],n)
  geo.setAttribute('position',this.xyz)
  geo.setAttribute('ink',this.color)
  geo.setAttribute('edge',this.edge)
  const mat=new T.ShaderMaterial({
   depthWrite:false,side:T.DoubleSide,transparent:true,forceSinglePass:true,toneMapped:false,
   uniforms:depth?{...depth}:{uDepth:{value:null},uScreen:{value:new T.Vector2(1,1)},uHasDepth:{value:0},uNear:{value:.1},uFar:{value:200}},
   vertexShader:`
    attribute vec4 ink;attribute float edge;
    varying vec4 tint;varying float across;
    void main(){
     tint=ink;across=edge;
     gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
   fragmentShader:`
    uniform sampler2D uDepth;
    uniform vec2 uScreen;
    uniform float uNear,uFar,uHasDepth;
    varying vec4 tint;varying float across;
    float viewZ(float v){return uNear*uFar/max(.0001,uFar-v*(uFar-uNear));}
    void main(){
     float x=abs(across);
     float soft=1.;
     if(uHasDepth>.5){
      float sceneZ=texture2D(uDepth,gl_FragCoord.xy/max(vec2(1.),uScreen)).r;
      soft=smoothstep(0.,.36,viewZ(sceneZ)-viewZ(gl_FragCoord.z));
     }
     float rim=1.-smoothstep(.42,.92,x);
     vec3 body=tint.rgb*(.11+rim*1.2);
     body+=(vec3(.54)+tint.rgb*.64)*(1.-smoothstep(.01,.30,x)+.45*(1.-soft));
     gl_FragColor=vec4(body,tint.a*soft*(1.-smoothstep(.72,1.,x)));
     #include <colorspace_fragment>
    }`
  })
  this.mesh=new T.Mesh(geo,mat)
  this.mesh.name='Điềm báo'
  this.mesh.frustumCulled=this.mesh.visible=false
  root.add(this.mesh)
 }
 start(color:number,opacity:number){
  this.first=true
  this.tint.setHex(color)
  this.opacity=opacity
 }
 to(x:number,y:number,z:number,radius:number){
  const p=this.from
  if(!this.first&&this.count+6<=this.xyz.count){
   // Local cross product with sightline, preserving width along the depth axis.
   const dx=x-p.x,dy=y-p.y,dz=z-p.z
   const n=this.normal.set(dy*z-dz*(y-this.eye),dz*x-dx*z,dx*(y-this.eye)-dy*x)
   if(n.lengthSq()<1e-8)n.set(1,0,0)
   n.normalize()
   const c=this.tint
   for(let i=0;i<6;i++){
    const end=i===2||i>=4
    const r=this.edge.getX(this.count)*(end?radius:this.radius)
    this.xyz.setXYZ(this.count,(end?x:p.x)+r*n.x,(end?y:p.y)+r*n.y,(end?z:p.z)+r*n.z)
    this.color.setXYZW(this.count++,c.r,c.g,c.b,this.opacity)
   }
  }
  this.first=false
  this.radius=radius
  p.set(x,y,z)
 }
 finish(){
  this.mesh.visible=!!this.count
  if(this.count){
   this.mesh.geometry.setDrawRange(0,this.count)
   this.xyz.needsUpdate=this.color.needsUpdate=true
   this.count=0
  }
 }
 dispose(){
  this.mesh.removeFromParent()
  this.mesh.geometry.dispose()
  this.mesh.material.dispose()
 }
}

export class OmenFx {
 private ink:Ink
 private trails=Array.from({length:12},()=>({origin:new T.Vector3(),age:1}))
 private slot=0
 private director?:Game['director']
 private last?:Event
 private released=false
 private touch=matchMedia('(pointer: coarse)')
 private host=0
 private level=0
 private ribbon=document.createElement('div')
 private title:HTMLElement
 private hint:HTMLElement
 private clock:HTMLElement
 private meter:HTMLElement
 constructor(root:T.Scene|T.Group,depth?:DepthUniforms){
  this.ink=new Ink(root,depth)
  const r=this.ribbon
  r.className='omen'
  r.hidden=true
  r.innerHTML=`<svg viewBox="0 0 32 42" fill="none" stroke="currentColor" aria-hidden="true">
   <path d="M16 1 30 20 16 41 2 20Z M16 5 26 20 16 36 6 20Z"/>
   <path fill="currentColor" stroke="none" d="m16 8 2 9 9 3-9 2-2 10-2-10-9-2 9-3Z"/>
  </svg><div role="status"><strong></strong><span></span></div><b></b><i></i>`
  this.title=r.querySelector('strong')!
  this.hint=r.querySelector('span')!
  this.clock=r.querySelector('b')!
  this.meter=r.querySelector('i')!
  document.querySelector('#hud header')!.appendChild(r)
 }
 fallen(e:Enemy){
  if(!this.host||e.uid===this.host||e.launch||e.hidden||e.reserve)return
  const trail=this.trails[this.slot]
  this.slot=(this.slot+1)%this.trails.length
  trail.age=0
  trail.origin.set(e.x,e.y+aimHeight(e),e.z)
 }
 private banner(kind:string,title:string,hint:string,clock:string,remaining:number){
  const node=this.ribbon
  node.hidden=false
  if(node.dataset.kind!==kind)node.dataset.kind=kind
  if(this.title.textContent!==displayed(title))this.title.textContent=title
  if(this.hint.textContent!==displayed(hint))this.hint.textContent=hint
  if(this.clock.textContent!==displayed(clock))this.clock.textContent=clock
  this.meter.style.transform='scaleX('+T.MathUtils.clamp(remaining,0,1).toFixed(3)+')'
 }
 private renderHud(g:Game,a?:Event){
  const d=g.director
  if(a){
   const t=a.age-a.warning
   if(t<0){
    const direction=keepHint.has(a.effect)&&a.kind==='aid'?'':a.side<0?'Cánh trái':'Cánh phải'
    this.banner(a.kind,a.clue,direction,Math.ceil(-t)+'s',-t/a.warning)
    return
   }
   if(t<3||keepHint.has(a.effect)){
    if((a.effect==='treasure'&&!d.treasureUid)||(a.effect==='evolve'&&!d.hostUid)){
     this.ribbon.hidden=true
     return
    }
    const left=a.duration-t,showTime=keepHint.has(a.effect)&&left>0
    this.banner(a.kind,a.title,a.hint,showTime?Math.ceil(left)+'s':'',showTime?left/a.duration:1)
    return
   }
  }
  if(d.treasureUid&&d.treasureLeft>0){
   this.banner('treasure','Mục tiêu vàng','Hạ trước khi hết giờ',Math.ceil(d.treasureLeft)+'s',d.treasureLeft/12)
  }else if(d.hostUid){
   const goal=nextTier[d.tier]
   this.banner('soul',goal?'Hấp thụ linh hồn':'Đã tiến hóa tối đa','Nhắm dấu tím',goal?d.souls+'/'+goal:'',goal?d.souls/goal:1)
  }else{
   const ward=g.challenge.wardLeft(g)
   if(ward){
    this.banner('aid','Hộ thành','Chặn mọi sát thương',Math.ceil(ward)+'s',ward/7)
    return
   }
   if(g.wave===10){
    const boss=g.enemies.find(e=>e.strategy)
    if(boss?.strategy&&(!boss.awakening||boss.awakening.left>0)){
     const art=boss.strategy
     this.banner('tactic',bossArts[art],art==='iron'?'Phá chiêu để gỡ giáp':
      art==='ambush'?'Ngắt chiêu chặn viện binh':'Ngắt chiêu để chặn hồi máu','',1)
     return
    }
   }
   const i=suggestedSpell(g)
   if(i<0){this.ribbon.hidden=true;return}
   const {title,hint}=lesson(i,this.touch.matches)
   this.banner('aid',title,hint,'',1)
  }
 }
 private forecast(a:Event,zone:Campaign){
  const t=a.age-a.warning
  if(t>1.45)return
  // Gather during warning, duck just before release, kick outwards, then dissipate.
  const u=smooth(a.age,0,a.warning),burst=t<0?0:1-smooth(t,.04,.55)
  const fade=smooth(a.age,0,.42)*(1-smooth(t,.36,1.45))
  const weight=fade*(t<0?1-.45*smooth(t,-.13,-.035):1)
  const side=a.side||((a.id%2)?1:-1)
  const z=zone==='coast'?-42:-49
  const x=side*16
  const color=a.effect==='rage'?0xff3225:a.effect==='mist'?0x9cf2ff:
    a.kind==='aid'?jade:a.kind==='rare'?fortune:
    a.effect==='evolve'||a.kind==='tactic'?amethyst:regions[zone]
  const ink=this.ink,age=a.age,width=.12+.18*u+.32*burst
  const base=zone==='coast'?.65:zone==='heaven'?10:1.38
  if(a.kind==='aid'){
   // A pair of feathered wings closes on the approach, then unfolds.
   for(let n=0;n<12;n++){
    const i=n%6,s=n<6?1:-1
    ink.start(i%2?jade:fortune,.9*weight)
    for(let j=0;j<=8;j++){
     const f=j/8,spread=6+i*(1+burst)
     ink.to(x+s*(1+spread*f),base+4+f*(i+.7)+sin(f*PI)*1.6+u*2,z+1.6*sin(f*PI),width*sin(f*PI))
    }
   }
  }else if(zone==='coast'){
   // Cresting combers taper to foam on the outer tips.
   for(let n=0;n<4;n++){
    ink.start(n%2?color:0xbfffff,weight*(.84-.11*n))
    for(let j=0;j<=22;j++){
     const f=j/22,r=sin(f*PI)
     const h=r*(.6+u*2+3*burst+.51*sin(age*3+n+f*13))
     ink.to(x+(f-.5)*19,base+h+.38*n,z-5+n*2.6+h*.71+2*sin(f*PI+n+age),width*r)
    }
   }
  }else if(zone==='grove'){
   // Thorn whips emerging out of the forest.
   for(let n=0;n<6;n++){
    ink.start(n%2?color:0x3eb586,weight*.91)
    for(let j=0;j<=16;j++){
     const f=j/16,turn=n*2.4+f*4.1+age*.6
     const r=(1-f*.86)*(4+2*burst)
     ink.to(x+r*cos(turn),base+(5+u*6+burst*3+n*.75)*f,z+r*sin(turn),width*(1-f)*1.55)
    }
   }
  }else if(zone==='heaven'||a.effect==='sky'){
   // Needle-like blades focus high over the arriving squadron.
   for(let i=-3;i<=3;i++){
    ink.start(i%2?color:0xe5faff,weight*.91)
    const y=base+13+Math.abs(i)-4*u-4*burst
    const w=2.5-u
    ink.to(x+i*(w+1),y+7,z,0)
    ink.to(x+i*w,y+2,z-1,width*1.42)
    ink.to(x+i*(w-.45),y,z-1,0)
   }
  }else{
   // Split earth at Sơn Môn, hanging rifts in Ma Vực.
   const vertical=zone==='abyss'
   for(let i=-2;i<=2;i++){
    ink.start(i%2?color:0xff9d35,weight*.92)
    for(let j=0;j<=14;j++){
     const f=j/14,crack=sin(j*67.3+i*39.6)*.74
     const run=f*(6+11*u+3*burst)
     ink.to(x+(vertical?i*2.7:f*i*5)+crack,base+(vertical?run:Math.abs(crack)*.52),z+(vertical?crack:run-8),width*(1-.8*f))
    }
   }
  }
  // Flecks of debris or spray break away from the source and cool.
  for(let i=0;i<32;i++){
   const f=(i*.618+age*(.61+.06*(i%4)))%1
   const px=x+(4+4*u+burst*3)*sin(i*7.1),pz=z+5*cos(i*2.2)+burst*1.4
   const py=base+(zone==='heaven'?7:0)+(3+i%5+burst*4)*f
   ink.start(color,weight*sin(f*PI))
   ink.to(px,py,pz,0);ink.to(px+.18,py+.5,pz,.095+.065*burst);ink.to(px+.22,py+.73,pz,0)
  }
 }
 private rescue(g:Game){
  const target=g.director.rescueHit
  if(!target)return
  const u=(g.run.seconds-target.at)/.54
  if(u<0||u>=1)return
  const {x,y,z}=target,ink=this.ink
  // Shaft retracts from the sky as the blade strikes, leaving a star at the victim.
  const k=1-smooth(u,.1,1),r=T.MathUtils.clamp(-z*.013,.3,1.35)
  const side=x<0?-1:1
  ink.start(jade,k)
  ink.to(x+side*4*k,y+14*k,z-4*k,0)
  ink.to(x+side*2*k,y+7*k,z-2*k,.32*r)
  ink.to(x,y,z,.06*r)
  for(let i=0;i<6;i++){
   const a=i*PI/3+u*.4
   ink.start(i%2?jade:fortune,k)
   ink.to(x,y,z,.22*r)
   ink.to(x+r*cos(a)*(1+u*2),y+r*sin(a)*(1+u*2),z+.2,0)
  }
 }
 private mark(e:Enemy,g:Game,treasure:boolean,dt:number,reduced:boolean){
  const t=reduced?0:g.run.seconds,ink=this.ink
  const x=e.x,z=e.z,h=aimHeight(e),elevation=e.y+h
  const radius=T.MathUtils.clamp(-z*.017,.42,1.55)
  const scale=e.omenScale??1
  const y=e.y+2*h*scale+radius*(1.4+.15*sin(t*3))
  ink.start(treasure?fortune:amethyst,.99)
  ink.to(x,y+radius,z,.14*radius)
  ink.to(x+.65*radius,y,z,.27*radius)
  ink.to(x,y-radius,z,.14*radius)
  ink.to(x-.65*radius,y,z,.27*radius)
  ink.to(x,y+radius,z,.14*radius)
  ink.start(0xfff2d3,1)
  ink.to(x,y+.44*radius,z,0);ink.to(x,y,z,.18*radius);ink.to(x,y-.44*radius,z,0)
  if(treasure||reduced)return
  for(let i=0;i<this.trails.length;i++){
   const trail=this.trails[i]
   if(trail.age>=1)continue
   trail.age=Math.min(1,trail.age+dt/.81)
   const f=trail.age,p=trail.origin
   ink.start(amethyst,.93*(1-smooth(f,.8,1)))
   for(let j=0;j<=12;j++){
    const a=j/12,u=Math.max(0,f-(1-a)*.44)
    const curve=sin(u*PI),sway=sin(i*32+4*u)
    ink.to(p.x+(x-p.x)*u+curve*2*sway,p.y+(elevation-p.y)*u+curve*5,p.z+(z-p.z)*u+curve*1.3,
     (.035+.17*a)*smooth(a,0,.2))
   }
  }
 }
 update(g:Game,dt:number,reduced:boolean,play:(cue:Cue)=>void){
  const active=g.unified&&g.state==='combat'
  const d=g.director
  if(this.director!==d){
   this.director=d
   this.last=undefined
   this.host=this.level=0
   this.slot=0
   for(const trail of this.trails)trail.age=1
  }
  if(!active){
   this.ribbon.hidden=true
   this.ink.finish()
   return
  }
  const a=d.active
  this.ink.eye=g.beach?19.5:7
  if(this.last!==a){
   this.last=a
   this.released=false
   if(a&&a.age<a.warning&&dt>0)play(a.kind==='aid'?'loot':'danger')
  }
  if(a){
   if(!this.released&&a.age>=a.warning){
    this.released=true
    if(dt>0&&a.age-a.warning<.3)play(a.kind==='aid'?'loot':a.kind==='rare'?'critical':'blast')
   }
   if(!reduced){
    this.forecast(a,g.campaign)
    if(d.effect==='rescue')this.rescue(g)
   }
  }
  if(this.host!==d.hostUid||reduced){
   this.host=d.hostUid
   this.level=d.tier
   for(const trail of this.trails)trail.age=1
  }
  if(this.host&&d.tier>this.level){
   this.level=d.tier
   if(dt>0)play('critical')
  }
  if(this.host||d.treasureUid)for(const e of g.enemies){
   if(e.hidden||e.hp<=0)continue
   if(e.uid===this.host||e.uid===d.treasureUid)this.mark(e,g,e.uid===d.treasureUid,dt,reduced)
  }
  // An open crown leaves the hit point unobscured. Each art has its own colour.
  for(const e of g.enemies)if(e.elite&&!e.hidden&&e.hp){
   const {art,charges}=e.elite
   const r=T.MathUtils.clamp(-e.z*.022,.48,1.8)
   const h=e.y+2*aimHeight(e)*(e.omenScale??1)+r*(1.3+(reduced?0:.16*sin(g.run.seconds*4)))
   const tone=art==='fury'?0xff4f3b:art==='mend'?jade:fortune
   this.ink.start(tone,charges?1:.48)
   for(let i=-2;i<=2;i++)this.ink.to(e.x+.46*i*r,h+(i%2?0:i?.62:1)*r,e.z,r*.14)
  }
  this.ink.finish()
  this.renderHud(g,a)
 }
 dispose(){
  this.ink.dispose()
  this.ribbon.remove()
 }
}
