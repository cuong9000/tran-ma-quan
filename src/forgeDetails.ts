import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'

// A single translucent dial behind the weapon. The perspective camera is
// off-axis to fit the model, so align to its actual projection each frame.
export function forgeDial(){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=768
 const c=canvas.getContext('2d')!,turn=Math.PI*2
 c.translate(384,384)
 const light=c.createRadialGradient(0,0,70,0,0,380)
 light.addColorStop(0,'#fffaa970');light.addColorStop(.76,'#ffb34113');light.addColorStop(1,'#ffb34100')
 c.fillStyle=light;c.fillRect(-384,-384,768,768)
 function arc(r:number,width:number,tint:string,a=0,b=turn){
  c.lineWidth=width;c.strokeStyle=tint;c.beginPath();c.arc(0,0,r,a,b);c.stroke()
 }
 arc(328,2,'#ffc462bb');arc(312,1.6,'#ffefa7')
 arc(282,3,'#69ffef99');arc(272,1.5,'#74ffff66')
 for(let i=0;i<12;i++){
  c.rotate(turn/12)
  arc(338,4,'#f7bf50b0',.07,.45)
  arc(344,2,'#ffe285b0',.16,.36)
  arc(261,3,'#adffed99',.12,.41)
  c.fillStyle='#fad27e'
  for(let j=0;j<10;j++){
   if(j)c.fillRect(291,0,j===5?17:8,j===5?3:2)
   c.rotate(turn/120)
  }
  c.beginPath();c.moveTo(265,0);c.lineTo(318,14);c.lineTo(367,0);c.lineTo(318,-14);c.closePath()
  c.fillStyle='#5b390a88';c.fill();c.lineWidth=3;c.strokeStyle='#ffd575';c.stroke()
  c.beginPath();c.moveTo(296,0);c.lineTo(318,7);c.lineTo(338,0);c.lineTo(318,-7)
  c.fillStyle='#a0fffc';c.fill()
 }
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace
 const mat=new T.SpriteMaterial({map,toneMapped:false,depthWrite:false})
 const sprite=new T.Sprite(mat)
 function pose(camera:T.PerspectiveCamera,time:number,flash:number){
  const m=camera.projectionMatrix.elements,d=8
  const diameter=2*d/Math.max(m[0],m[5])*(1+.06*flash)
  sprite.scale.set(diameter,diameter,1)
  sprite.position.set(d*m[8]/m[0],d*m[9]/m[5],camera.position.z-d)
  mat.rotation=.18+time*.036
  mat.opacity=.43+.5*flash
 }
 return {sprite,pose,dispose(){map.dispose();mat.dispose()}}
}

type Point=[number,number,number]
const gilt=0xe69937,light=0xffcf76,brass=0x7c3e13,iron=0x192331,ink=0x0d1724,red=0x78100c
const axis=new T.Vector3(0,1,0)
const shades=[0x00aaa4,0xec4910,0x872efc]
const paint=new T.MeshPhysicalMaterial({vertexColors:true,metalness:.13,roughness:.39,clearcoat:.67,clearcoatRoughness:.24})
const metal=new T.MeshStandardMaterial({vertexColors:true,metalness:.92,roughness:.31})
const steel=new T.MeshStandardMaterial({vertexColors:true,metalness:.77,roughness:.4})
const jewel=shades.map(tint=>new T.MeshPhysicalMaterial({
 color:tint,emissive:tint,emissiveIntensity:.23,roughness:.13,metalness:.6,clearcoat:1,clearcoatRoughness:.11
}))
const glow=shades.map(tint=>new T.MeshStandardMaterial({
 color:tint,emissive:tint,emissiveIntensity:1.7,roughness:.24
}))

// Display copies have independent finish and lighting. Never edit the pooled
// weapon materials or attributes shared with the first-person model.
export function finishPreview(group:T.Group,weapon:number){
 group.traverse(part=>{
  if(!(part instanceof T.Mesh)||!part.geometry.hasAttribute('color'))return
  const m=part.material
  if(m.isMeshBasicMaterial)part.material=part.name==='energy'&&weapon===1?jewel[1]:glow[weapon]
  else if(['body','lacquer'].includes(part.name))part.material=paint
  else if(part.name==='steel')part.material=steel
  else if(part.name==='jade')part.material=jewel[weapon]
  else part.material=metal
  // Add shade at lower edges, timber grain along each limb and rubbed
  // highlights on raised ridges without changing the source vertex colors.
  const original=part.geometry as T.BufferGeometry
  const g=new T.BufferGeometry()
  for(const [name,attribute] of Object.entries(original.attributes))g.setAttribute(name,attribute)
  g.setIndex(original.index)
  const tint=g.attributes.color.clone()
  const p=g.attributes.position,n=g.attributes.normal
  const units=part.name&&weapon!==0?1000:1
  for(let j=0;j<tint.count;j++){
   const x=p.getX(j)*units,y=p.getY(j)*units,z=p.getZ(j)*units
   const height=T.MathUtils.clamp((y+(weapon===1?295:200))*.004,-.28,.28)
   const phase=.46*y+.078*z+4*Math.sin(x*.038)+1.3*Math.sin(x*.081+.2*y)
   const patina=part.material===paint?.14*Math.sin(phase)+.11*Math.cos(2.23*phase):.023*Math.sin(x+y+z)
   const value=part.material===glow[weapon]?1:.93+height+.13*n.getY(j)+patina
   tint.setXYZ(j,tint.getX(j)*value,tint.getY(j)*value,tint.getZ(j)*value)
  }
  g.setAttribute('color',tint)
  part.geometry=g
 })
}

// The original rigs terminate behind the first-person camera. These continuous
// forms close the stock, muzzle and grip for inspection from the reverse side.
export function displayDetails(weapon:number){
 const parts=new Map<T.Material,T.BufferGeometry[]>()
 const toVec=(p:Point)=>new T.Vector3(...p)
 const gem=shades[weapon]
 function add(g:T.BufferGeometry,c:number){
  const material=c===red?paint:c===gem?jewel[weapon]:c===iron||c===ink?steel:metal
  if(!parts.has(material))parts.set(material,[])
  const rgb=new T.Color(c),p=g.attributes.position
  const colors=new Float32Array(3*p.count)
  for(let n=0;n<p.count;n++){
   const x=p.getX(n),y=p.getY(n),z=p.getZ(n)
   const striation=Math.sin(y*.26+.9*Math.sin(x*.032+z*.04))
   const v=c===red?1+.19*striation+.08*Math.sin(y*.79+striation):1
   colors[n*3]=rgb.r*v;colors[n*3+1]=rgb.g*v;colors[n*3+2]=rgb.b*v
  }
  g.setAttribute('color',new T.BufferAttribute(colors,3))
  if(!g.index)g.setIndex(Array.from({length:p.count},(_,j)=>j))
  parts.get(material)!.push(g)
 }
 function bar(a:Point,b:Point,r:number,c:number,end=r,n=14,open=false){
  const x=toVec(a),y=toVec(b),dir=y.clone().sub(x)
  const g=new T.CylinderGeometry(end,r,dir.length(),n,1,open)
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(axis,dir.normalize()))
  add(g.translate(...x.lerp(y,.5).toArray()),c)
 }
 function line(points:Point[],r:number,c:number,steps=16){
  const arc=new T.CatmullRomCurve3(points.map(toVec))
  add(new T.TubeGeometry(arc,steps,r,6),c)
 }
 function cap(p:Point,w:number,h:number,d:number,c:number,r=7){
  add(new RoundedBoxGeometry(w,h,d,2,r).translate(...p),c)
 }
 function wheel(p:Point,dir:Point,r:number){
  const rotation=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,0,1),toVec(dir).normalize())
  const put=(g:T.BufferGeometry,c:number,z:number)=>add(g.translate(0,0,z).applyQuaternion(rotation).translate(...p),c)
  put(new T.SphereGeometry(r,20,10).scale(1,1,.3),brass,0)
  for(const [size,width,depth,tint] of [[.94,.08,.09,gilt],[.86,.025,.17,light],[.62,.105,.22,iron],[.51,.06,.29,gilt]]){
   put(new T.TorusGeometry(r*size,r*width,6,30),tint,r*depth)
  }
  for(let j=0;j<12;j++){
   put(new T.BoxGeometry(.135*r,.23*r,r*.11).translate(0,.762*r,0).rotateZ(j*Math.PI/6),gilt,.2*r)
  }
  put(new T.SphereGeometry(.46*r,16,9).scale(1,1,.72),gem,r*.27)
 }
 if(weapon===0){
  // Bevelled cheek pieces and carved butt, finished with a cabochon and
  // a pair of symmetrical cloud scrolls around the tail of the bolt.
  cap([0,-198,-199],157,130,82,brass,21)
  cap([0,-198,-185],159,134,62,gilt,22)
  cap([0,-198,-167],151,129,60,iron,23)
  cap([0,-198,-151],135,113,52,red,23)
  wheel([0,-198,-121],[0,0,1],47)
  cap([0,-179,-930],149,105,116,iron,14)
  cap([0,-198,-982],140,110,25,gilt,11)
  cap([0,-198,-990],130,102,25,ink,11)
  wheel([0,-198,-1003],[0,0,-1],46)
  // Tail ferrule and a seated crystal bolt above the twin rails.
  cap([0,-131,-181],95,25,70,iron,11)
  cap([0,-120,-181],88,11,58,gilt,5)
  cap([0,-115,-181],81,11,44,red,5)
  bar([0,-108,-195],[0,-108,-165],21,brass,22,10)
  bar([0,-108,-191],[0,-108,-169],22,gilt,22,10)
  bar([0,-109,-194],[0,-109,-165],15,gem)
  cap([0,-251,-587],127,28,735,brass,13)
  cap([0,-266,-577],101,24,705,red,11)
  for(const s of [-1,1]){
   const p=(x:number,y:number,d:number):Point=>[x*s,-y,-d]
   for(const [d,span] of [[345,233],[584,224],[803,160]]){
    cap(p(71,202,d),14,107,span,gilt,7)
    cap(p(76,202,d),10,98,span-8,iron,5)
    cap(p(80,202,d),6,69,span-25,red,3)
    for(const j of [-1,1])for(const k of [-1,1]){
     const z=d+j*(span*.5-16),y=202+k*38
     bar(p(80,y,z),p(86,y,z),5.4,light,4,8)
    }
    const f=(u:number,v:number)=>p(84,202+v,d+u*span*.5)
    line([f(-.83,25),f(-.32,20),f(.11,-14),f(.39,-20),f(.53,-8),f(.39,-1),f(.35,-6)],3,gilt)
    line([f(-.82,13),f(-.49,12),f(.04,-22),f(.28,-24)],2,light)
   }
   for(const d of [385,658]){
    wheel(p(84,204,d),[s,0,0],d===385?54:41)
   }
   line([p(58,137,212),p(58,137,152),p(50,149,124),p(19,160,118),p(10,153,119),p(24,150,120)],5,light)
   line([p(73,174,284),p(83,160,211),p(79,168,143),p(60,205,124),p(58,241,125),p(9,253,120)],5,gilt)
   line([p(49,138,224),p(44,121,189),p(22,117,153)],4,gilt)
   line([p(23,273,243),p(23,278,459),p(23,277,789),p(22,274,910)],4,gilt)
   // Protective ridge along the far side of the limbs.
   for(const k of [-1,1]){
    line([p(152,204+k*34,856),p(214,210+k*29,859),p(305,212+k*27,835),p(455,213+k*20,799),p(535,221+k*29,773)],4,gilt)
   }
   cap(p(76,198,944),22,100,85,brass,11)
   wheel(p(80,198,944),[s,0,0],42)
  }
  // The slim hooked lever sits in a curved brass guard.
  line([[0,-259,-368],[0,-310,-380],[0,-323,-441],[0,-310,-510],[0,-264,-530]],10,gilt)
  line([[0,-262,-405],[0,-295,-411],[0,-302,-436]],8,brass)
 }else if(weapon===1){
  // Turned muzzle with an open dark bore. A recessed amber lens sits below
  // the crowns and vanes so its concentric rings occlude during rotation.
  const cylinder=(a:number,b:number,r:number,c:number,end=r,open=false)=>
   bar([0,-295,-a],[0,-295,-b],r,c,end,40,open)
  const ring=(z:number,r:number,w:number,c:number)=>
   add(new T.TorusGeometry(r,w,8,40).translate(0,-295,-z),c)
  cylinder(1082,1130,181,iron,161)
  cylinder(1130,1172,161,brass,185,true)
  cylinder(1170,1209,184,iron,172,true)
  cylinder(1131,1133,147,ink)
  cylinder(1133,1136,104,gem)
  cylinder(1136,1141,93,iron)
  ring(1141,86,5,brass)
  ring(1143,81,2,light)
  ring(1145,51,4,gem)
  add(new T.SphereGeometry(45,24,12).scale(1,1,.6).translate(0,-295,-1144),gem)
  for(const [z,r,w,c] of [[1086,180,6,gilt],[1135,163,6,gilt],[1165,181,5,light],[1175,183,6,gilt],[1205,165,12,gilt],[1211,155,5,light],[1144,122,11,brass],[1150,108,5,gilt],[1161,120,4,light],[1178,127,5,brass],[1192,136,5,iron],[1199,147,5,brass]]){
   ring(z,r,w,c)
  }
  for(let j=0;j<12;j++){
   const a=j*Math.PI/6
   const p=(r:number,d:number,b=0):Point=>[r*Math.sin(a+b),-295+r*Math.cos(a+b),-d]
   bar(p(177,1178),p(173,1197),9,gilt,4,6)
   bar(p(62,1141),p(72,1141),6,gilt,3,6)
   bar(p(120,1136),p(149,1206),12,iron,6,8)
   line([p(154,515),p(161,536,.08),p(167,560),p(161,585,-.08),p(155,622)],4,gilt)
   bar(p(158,696),p(159,859),6,gilt,4,8)
   bar(p(163,720),p(164,838),3,gem)
  }
  for(const s of [-1,1]){
   const p=(x:number,y:number,d:number):Point=>[x*s,-295+y,-d]
   wheel(p(168,0,546),[s,0,0],67)
   wheel(p(231,107,952),[s,.4,0],49)
   bar(p(136,65,979),p(234,108,954),31,brass,37)
   bar(p(155,101,478),p(163,98,430),23,gilt,12)
   line([p(130,-97,407),p(144,-114,548),p(148,-121,847),p(157,-93,1043)],14,brass)
   line([p(135,-94,408),p(158,-106,546),p(158,-116,845),p(158,-91,1047)],6,gilt)
  }
  cylinder(519,623,156,red,150)
  ring(530,156,5,gilt)
  ring(606,153,5,gilt)
  cylinder(927,1059,158,iron,155)
  for(const d of [941,1017,1034])ring(d,143,6,gilt)
 }else{
  // Brocade grip, archer's saddle, split feather fletching and a faceted
  // spearhead. Work in the tilted local basis of the longbow limbs.
  const p=(u:number,v:number,z:number):Point=>[-184-u*.615-v*.788,-202+u*.788-v*.615,-z]
  for(let j=-5;j<=5;j++){
   const k=j*14
   bar(p(k-7,0,815),p(k+6,0,815),40,j%2===0?red:iron)
  }
  for(const s of [-1,1]){
   bar(p(s*76,0,813),p(s*98,0,813),45,gilt,48)
   bar(p(s*97,0,814),p(s*117,0,814),47,brass,42)
   wheel(p(s*91,0,777),[0,0,1],31)
   line([p(s*176,12,860),p(s*245,32,868),p(s*322,45,837),p(s*470,24,742)],5,gilt)
   for(const u of [202,266,330,394]){
    const z=858-(u-202)*.31
    line([p(s*(u-10),-26,z-10),p(s*(u+9),0,z),p(s*(u+36),24,z-9)],3.8,gilt)
   }
   const v=(t:number,x:number):Point=>[-134-29*t+x*s,-158+21*t,-375-815*t]
   line([v(.015,4),v(.052,24),v(.138,12),v(.215,2)],6,gem)
   line([v(.79,2),v(.87,33),v(.952,18),v(1,0)],5,gilt)
   bar(v(.82,12),v(.996,0),13,gem,1,5)
  }
 }
 const result=new T.Group()
 if(weapon!==0)result.scale.setScalar(.001)
 for(const [material,list] of parts){
  result.add(new T.Mesh(mergeGeometries(list),material))
  list.forEach(g=>g.dispose())
 }
 return result
}
