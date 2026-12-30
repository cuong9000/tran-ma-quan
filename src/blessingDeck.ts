import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

import {aspectColours,gradeColours,absorption,relicPool,relicStage,disposeProps,type Absorption} from './relicStage'

// The visible metalwork is in the WebGL scene. The DOM owns the text,
// focus, accessible names and hit boxes, independent of the floating pose.
type Point = [number,number]
const brass=0x88451a, gilt=0xe59b42, pale=0xffdd87, bronze=0x411600
const rad=Math.PI/180
const transform=(points:Point[],x:number,y:number,dx=1,dy=1):Point[]=>points.map(([a,b])=>[x+a*dx,y+b*dy])

function lacquer(w:number,h:number,horizontal:boolean){
 const c=document.createElement('canvas')
 c.width=Math.ceil(w*2);c.height=Math.ceil(h*2)
 const ctx=c.getContext('2d')!
 ctx.scale(2,2)
 const dye=ctx.createLinearGradient(0,0,0,h)
 dye.addColorStop(0,'#102841');dye.addColorStop(.57,'#183a4d');dye.addColorStop(1,'#020f20')
 ctx.fillStyle=dye;ctx.fillRect(0,0,w,h)
 ctx.lineWidth=.72
 for(let y=h;y>0;y-=11){
  const alpha=horizontal?.16:.21
  ctx.strokeStyle='rgba(139,195,196,'+alpha+')'
  for(let x=0;x<w+32;x+=32)for(const r of [3,6,9,12,15]){
   const center=x-(((h-y)/11)%2)*16
   ctx.beginPath();ctx.arc(center,y,r,Math.PI,Math.PI*2);ctx.stroke()
  }
 }
 const shade=ctx.createRadialGradient(w*.5,h*.72,0,w*.5,h*.72,w*.53)
 shade.addColorStop(0,'#041127e8');shade.addColorStop(.7,'#030e2288');shade.addColorStop(1,'#0f385036')
 ctx.fillStyle=shade;ctx.fillRect(0,0,w,h)
 const map=new T.CanvasTexture(c)
 map.colorSpace=T.SRGBColorSpace
 return map
}

function cut(w:number,h:number,d:number):Point[]{
 const k=22+.42*d
 return [[k,d],[w-k,d],[w-d,k],[w-d,h-k],[w-k,h-d],[k,h-d],[d,h-k],[d,k]]
}

function mold(w:number,h:number,horizontal:boolean){
 const shape=(pts:Point[])=>new T.Shape(pts.map(([x,y])=>new T.Vector2(x-w/2,h/2-y)))
 const parts:T.BufferGeometry[]=[]
 function press(pts:Point[],depth:number,z:number,color:number,b:number,hole?:Point[]){
  const form=shape(pts)
  if(hole)form.holes.push(shape(hole))
  const geo=new T.ExtrudeGeometry(form,{depth,bevelEnabled:b>0,bevelSize:b,bevelThickness:b*.86,bevelSegments:1,steps:1})
  geo.translate(0,0,z)
  const rgb=new Float32Array(geo.attributes.position.count*3)
  const v=new T.Color(color)
  for(let j=0;j<rgb.length;j+=3)v.toArray(rgb,j)
  geo.setAttribute('color',new T.BufferAttribute(rgb,3))
  parts.push(geo)
 }
 press(cut(w,h,1),13,-14,0x211e32,1)
 press(cut(w,h,2),5,-4,bronze,1.8,cut(w,h,12))
 press(cut(w,h,2.3),3,.5,gilt,1.5,cut(w,h,4.7))
 press(cut(w,h,7),2,.9,brass,1.3,cut(w,h,9))
 press(cut(w,h,11),1,2,pale,.52,cut(w,h,11.8))
 // Stepped fretwork and sculpted corner leaves on both sides of the frame.
 const guard:Point[]=[[0,48],[0,21],[21,0],[52,0],[42,5],[25,5],[5,25],[5,40]]
 const fret:Point[]=[[7,38],[7,26],[26,7],[38,7],[28,12],[19,17],[12,28]]
 const leaf:Point[]=[[19,4],[15,15],[4,19],[9,10]]
 for(const dx of [-1,1])for(const dy of [-1,1]){
  const corner=(points:Point[])=>transform(points,dx===1?0:w,dy===1?0:h,dx,dy)
  press(corner(guard),2,4,gilt,1.6)
  press(corner(fret),1.3,4,brass,.9)
  press(corner(leaf),2.7,4,pale,1.3)
  press(corner([[2,46],[6,39],[3,83]]),1,3,pale,.54)
  press(corner([[42,5],[52,1],[92,3]]),1,3,gilt,.65)
 }
 const line=horizontal?h:h*.612
 const mid=horizontal?h/2:w/2
 function divider(pts:Point[],side:number):Point[]{
  return horizontal?pts.map(([x,y])=>[line-y,mid+side*x]):transform(pts,mid,line,side)
 }
 for(const side of [-1,1]){
  press(divider([[0,-2],[mid-12,-2],[mid-12,2],[0,2]],side),1.5,2,gilt,.88)
  press(divider([[13,6],[28,4],[51,-5],[63,-6],[42,1],[30,8],[5,11]],side),2,4,brass,1.1)
  press(divider([[8,-5],[28,-5],[52,-14],[45,-7],[30,-2],[0,1]],side),1,4,gilt,1.2)
  press(divider([[15,3],[28,1],[46,-5],[36,1],[27,4]],side),1,5,pale,.58)
  press(divider([[mid-9,17],[mid-13,7],[mid-23,3],[mid-48,2],[mid-24,-2],[mid-14,-9],[mid-9,-20]],side),2,3,gilt,1.4)
 }
 const socket:Point=horizontal?[line,mid]:[mid,line]
 const diamond=(x:number,y:number,r:number):Point[]=>[[x-r,y],[x,y-r*.85],[x+r,y],[x,y+r*.85]]
 press(diamond(...socket,19),4,4,gilt,2)
 press(diamond(...socket,15),1,9,bronze,.6)
 const metal=mergeGeometries(parts)
 parts.forEach(part=>part.dispose())
 const face=shape(cut(w,h,8))
 const panel=new T.ShapeGeometry(face)
 const pp=panel.attributes.position
 for(let j=0;j<pp.count;j++)panel.attributes.uv.setXY(j,.5+pp.getX(j)/w,.5+pp.getY(j)/h)
 panel.translate(0,0,.4)
 const side=horizontal?h:w
 const photo=new T.ShapeGeometry(shape(cut(w,h,9).map(([x,y])=>[horizontal?Math.min(x,line):x,horizontal?y:Math.min(y,line)])))
 // Enamel landscape fills the opening behind the floating relic.
 const ps=photo.attributes.position
 for(let j=0;j<ps.count;j++){
  const x=(ps.getX(j)+w*.5)/side,y=(h*.5-ps.getY(j))/side
  photo.attributes.uv.setXY(j,x,1-y*side/(horizontal?h:line))
 }
 photo.translate(0,0,1.4)
 const jewel=new T.OctahedronGeometry(13.6,0)
 jewel.scale(1,.85,.59);jewel.translate(socket[0]-w/2,h/2-socket[1],10)
 const skin=lacquer(w,h,horizontal)
 return {metal,panel,photo,jewel,skin,dispose(){
  metal.dispose();panel.dispose();photo.dispose();jewel.dispose();skin.dispose()
 }}
}

// A transparent contact shadow plus a thin glow on the selected metal lip.
function aura(w:number,h:number,light:boolean){
 const canvas=document.createElement('canvas')
 canvas.width=Math.ceil(w+136);canvas.height=Math.ceil(h+136)
 const c=canvas.getContext('2d')!
 c.translate(68,68)
 c.beginPath()
 for(const [x,y] of cut(w,h,0))c.lineTo(x,y)
 c.closePath()
 c.shadowColor=light?'#ff9220':'#00020b';c.shadowBlur=light?32:19;c.shadowOffsetY=light?0:13
 c.fillStyle=light?'#ffbe63':'#010512'
 c.fill();c.fill()
 if(light){
  c.shadowBlur=8;c.shadowColor='#ffdf75';c.lineWidth=3.2
  c.strokeStyle='#fff9c3';c.stroke()
 }
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace
 return map
}

function build(w:number,h:number,horizontal:boolean){
 const model=mold(w,h,horizontal)
 const shadow=aura(w,h,false),glow=aura(w,h,true)
 const plane=new T.PlaneGeometry(w+136,h+136)
 const group=new T.Group()
 const stock=new T.MeshBasicMaterial({map:model.skin,toneMapped:false})
 const cards=Array.from({length:3},()=>{
  const pivot=new T.Group()
  const metal=new T.MeshStandardMaterial({vertexColors:true,roughness:.24,metalness:.69})
  const jewel=new T.MeshPhysicalMaterial({roughness:.14,metalness:.35,flatShading:true,clearcoat:1})
  const ink=new T.MeshBasicMaterial({toneMapped:false})
  const stage=relicStage()
  const size=horizontal?h*.351:h*.193
  stage.root.position.set(horizontal?(h-w)*.5:0,horizontal?0:h*.168,size*.83+2.4)
  stage.root.scale.setScalar(size)
  pivot.add(stage.root)
  const shade=new T.MeshBasicMaterial({map:shadow,transparent:true,depthWrite:false,toneMapped:false})
  const lit=new T.MeshBasicMaterial({map:glow,transparent:true,depthWrite:false,toneMapped:false})
  const back=new T.Mesh(plane,shade),halo=new T.Mesh(plane,lit)
  back.position.z=-17;halo.position.z=-16
  pivot.add(back,halo,new T.Mesh(model.metal,metal),new T.Mesh(model.panel,stock),
   new T.Mesh(model.jewel,jewel),new T.Mesh(model.photo,ink))
  group.add(pivot)
  return {pivot,metal,jewel,ink,stage,lit,shade,id:-1,pulse:0,active:0,rx:0,ry:0}
 })
 return {group,cards,dispose(){
  model.dispose();shadow.dispose();glow.dispose();plane.dispose();stock.dispose()
  for(const c of cards){
   c.metal.dispose();c.jewel.dispose();c.ink.dispose();c.lit.dispose();c.shade.dispose()
   c.stage.crown.clear();disposeProps(c.stage.root)
  }
 }}
}

export function blessingDeck(environment:T.Texture){
 const scene=new T.Scene()
 const camera=new T.OrthographicCamera(0,1,1,0,1,2000)
 camera.position.z=800
 scene.environment=environment
 scene.environmentIntensity=.5
 const key=new T.DirectionalLight(0xffe8c4,1.45)
 key.position.set(-3,6,5)
 const rim=new T.DirectionalLight(0xc4eeff,.84)
 rim.position.set(2,-3,1)
 scene.add(key,rim,new T.HemisphereLight(0xfff6eb,0x8eaac9,.72))
 const pool=relicPool(),flight=absorption()
 scene.add(flight.root)
 let destination:HTMLElement|null=null
 let set:ReturnType<typeof build>|undefined,layout=''
 let nodes:HTMLButtonElement[]=[]
 let focus=-1,px=0,py=0,age=0,justOpened=false
 function refresh(receipt?:Absorption){
  const opening=!nodes.length
  nodes=Array.from(document.querySelectorAll<HTMLButtonElement>('.blessing'))
  focus=-1
  if(!nodes.length){destination=null;flight.stop();return}
  destination=document.querySelector('.rewards .decision .seal')
  if(opening||receipt){age=0;justOpened=true}
  if(receipt)flight.start(receipt,pool.get(receipt.id).root)
  nodes.forEach((button,i)=>{
   button.onpointermove=e=>{
    if(button.disabled||e.pointerType==='touch')return
    const rect=button.getBoundingClientRect()
    focus=i;px=(e.clientX-rect.left)/rect.width-.5;py=(e.clientY-rect.top)/rect.height-.5
   }
   button.onpointerleave=button.onpointercancel=()=>{focus=-1}
  })
 }
 function render(renderer:T.WebGLRenderer,dt:number,still:boolean){
  if(!nodes.length)return false
  const bounds=nodes.map(n=>n.getBoundingClientRect())
  const {width,height}=bounds[0]
  if(!width||!height)return false
  const horizontal=width>height
  const scale=horizontal?height/205:width/300
  const w=width/scale,h=height/scale
  const keySize=Math.round(w)+'/'+Math.round(h)
  if(!set||layout!==keySize){
   layout=keySize
   if(set){scene.remove(set.group);set.dispose()}
   set=build(w,h,horizontal)
   scene.add(set.group)
   justOpened=true
  }
  camera.right=innerWidth;camera.top=innerHeight;camera.updateProjectionMatrix()
  if(destination&&flight.root.visible)flight.update(dt,still,bounds[flight.index],destination.getBoundingClientRect(),horizontal)
  const instant=still||dt===0
  if(!still)age+=dt
  const travel=instant?1:1-Math.exp(-16*dt)
  key.position.x=-2.4+(still?0:Math.sin(age*.92)*1.4)
  for(const [index,card] of set.cards.entries()){
   const node=nodes[index],rect=bounds[index]
   const id=Number(node.dataset.art)
   if(horizontal&&node.style.getPropertyValue('--art-span')!==rect.height+'px')node.style.setProperty('--art-span',rect.height+'px')
   const tier=Number(node.dataset.rank)||1
   const relic=pool.get(id)
   if(id!==card.id){
    card.id=id
    card.ink.map=pool.sky(id)
    card.stage.crown.clear()
    card.stage.crown.add(relic.root)
    card.jewel.color.setHex(aspectColours[id]);card.jewel.emissive.copy(card.jewel.color)
   }
   const chosen=node.getAttribute('aria-pressed')==='true'
   const dim=node.disabled&&!chosen
   const over=focus===index&&!still
   if(chosen&&(justOpened||card.active<.015))card.pulse=1
   card.pulse=still?0:Math.max(0,card.pulse-dt*1.9)
   const mix=justOpened||instant?1:travel
   card.active+=(Number(chosen)-card.active)*mix
   const a=card.active
   const tilt=horizontal?0:(index-1)*(1-a)*13
   const entry=instant?0:Math.max(0,1-(age-index*.035)/.32)**3
   card.rx+=((over?py*13:0)-card.rx)*mix
   card.ry+=((over?px*19:tilt)-card.ry)*mix
   const lift=horizontal?0:(a*.024+(over?.009:0))*height
   const bob=still||horizontal?0:Math.sin(age*1.55+index*.7)*height*.0045
   const offset=lift+bob-Math.min(1,entry)*height*.115
   const factor=1+a*(horizontal?.018:.066)+(over?.01:0)
   const g=card.pivot
   g.position.set(rect.left+width/2,innerHeight-rect.top-height/2+offset,a*35)
   g.scale.setScalar(scale*factor)
   g.rotation.set((card.rx-1-entry*12)*rad,(card.ry+entry*(1-index)*17)*rad,horizontal?0:(1-index)*2.45*(1-a)*rad)
   const same=flight.index===index
   const draw=same?1-T.MathUtils.smoothstep(flight.progress,.02,.51):0
   const appear=same?T.MathUtils.smoothstep(flight.progress,.44,.94):1
   const pulse=Math.sin(card.pulse*Math.PI)
   const t=still?0:age
   card.stage.update(t,id,tier,a,pulse,draw)
   const crown=card.stage.crown
   crown.scale.setScalar((dim?.68:.88+.11*a+.03*Number(over)+pulse*.07)*(1-.78*Math.min(1,entry))*appear)
   crown.rotation.set(-.065+.055*Math.sin(t*1.4),still?0:.28*Math.sin(t*1.09+index*.86)+card.ry*.018+Math.min(1,entry)*1.44,.032*Math.sin(t*1.45))
   crown.position.y=.059+.038*Math.sin(t*2)+.04*pulse
   relic.update(t,pulse)
   card.ink.color.setScalar(dim?.24:.72+.28*a)
   card.jewel.emissiveIntensity=dim?.06:.22+.36*a
   card.metal.emissive.setHex(gradeColours[tier])
   card.metal.emissiveIntensity=dim?.016:.066+(over?.052:0)+a*.13+pulse*.27
   card.metal.color.setScalar(dim?.28:.72)
   card.lit.color.setHex(gradeColours[tier]).multiplyScalar(1.8)
   card.lit.opacity=a*(still?.92:.9+.09*Math.sin(age*2))
   const css=node.firstElementChild as HTMLElement
   // Keep the small phone inscriptions on the pixel grid as the frame expands.
   css.style.transform=horizontal?'translateY('+Math.round(-offset)+'px)':
    'translateY('+Math.round(-offset)+'px) scale('+factor+') rotateZ('+(-g.rotation.z)+'rad) rotateY('+g.rotation.y+'rad) rotateX('+g.rotation.x+'rad)'
  }
  justOpened=false
  renderer.render(scene,camera)
  return true
 }
 return {refresh,render,clear(){nodes=[];destination=null;flight.stop()},dispose(){set?.dispose();pool.dispose();flight.dispose()}}
}
