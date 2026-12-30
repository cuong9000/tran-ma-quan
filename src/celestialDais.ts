import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

const turn=Math.PI*2, step=turn/8
const gilt=0xd4964f, edge=0xffdc91, bronze=0x794423, recess=0x182a38
const realms:Record<string,number>={
 coast:0x41fbe0,mountain:0xffaa55,grove:0x9aff7e,heaven:0xffecb3,abyss:0xff5137
}
const energies=[0x47ffdf,0xff7318,0xbf7aff]

// Batches are local to one moving part. Rotate each finished wheel, not every
// individual inscription. All dimensions here are measured on the top slab.
function batch(parent:T.Group){
 const parts=new Map<T.Material,T.BufferGeometry[]>()
 function add(g:T.BufferGeometry,m:T.Material,tint:number,angle=0){
  if(angle)g.rotateY(angle)
  const rgb=new T.Color(tint),n=g.attributes.position.count
  const colors=new Float32Array(n*3)
  for(let i=0;i<n;i++)rgb.toArray(colors,i*3)
  g.setAttribute('color',new T.BufferAttribute(colors,3))
  if(!g.index)g.setIndex(Array.from({length:n},(_,i)=>i))
  if(!parts.has(m))parts.set(m,[])
  parts.get(m)!.push(g)
 }
 function block(m:T.Material,c:number,a:number,x:number,y:number,z:number,w:number,h:number,d:number,roll=0){
  add(new T.BoxGeometry(w,h,d).rotateZ(roll).translate(x,y,z),m,c,a)
 }
 function band(m:T.Material,c:number,y:number,r:number,width:number,angle=0,span=turn){
  const n=Math.max(8,Math.ceil(112*span/turn))
  add(new T.TorusGeometry(r,width,5,n,span).rotateX(-Math.PI/2).translate(0,y,0),m,c,angle)
 }
 function finish(){
  for(const [mat,geometries] of parts){
   const combined=mergeGeometries(geometries)
   parent.add(new T.Mesh(combined,mat))
   for(const g of geometries)g.dispose()
  }
  parts.clear()
 }
 return {add,block,band,finish}
}

// The feathered edge works both as a soft contact shadow and as a glint map.
function feather(){
 const n=64,pixels=new Uint8Array(n*n*4)
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const i=4*(x+y*n),r=Math.hypot(2*(x+.5)/n-1,2*(y+.5)/n-1)
  pixels[i]=pixels[i+1]=pixels[i+2]=255
  pixels[i+3]=255*Math.max(0,1-r*r)**3
 }
 const map=new T.DataTexture(pixels,n,n)
 map.magFilter=map.minFilter=T.LinearFilter
 map.needsUpdate=true
 return map
}

function slateGrain(){
 const n=128,pixels=new Uint8Array(n*n*4)
 let seed=2026
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  seed=seed*16807%2147483647
  const i=4*(x+y*n)
  const wave=Math.sin(turn*(x+3*y)/n+.85*Math.sin(turn*4*x/n))
  const grain=204+35*seed/2147483647+14*wave
  pixels[i]=pixels[i+1]=pixels[i+2]=grain
  pixels[i+3]=255
 }
 const map=new T.DataTexture(pixels,n,n)
 map.wrapS=map.wrapT=T.RepeatWrapping
 map.repeat.set(4,4)
 map.magFilter=T.LinearFilter
 map.minFilter=T.LinearMipmapLinearFilter
 map.generateMipmaps=true
 map.needsUpdate=true
 return map
}

export function celestialDais(){
 const scene=new T.Scene()
 scene.environmentIntensity=.53
 const base=new T.Group()
 base.name='Thiên Cơ Đài'
 // Incline the entire model under a straight-on orthographic camera. Span
 // of the feet is ±.93 and the surface is centred just above the origin.
 base.scale.setScalar(.26)
 base.rotation.x=.215
 base.position.y=.028
 scene.add(base)
 const sunlight=new T.DirectionalLight(0xffdfad,2.7)
 sunlight.position.set(-4,7,5)
 const rim=new T.DirectionalLight(0x9beaff,3.5)
 rim.position.set(2,3,-4)
 const lamp=new T.PointLight(0x35fadb,.19,1.6,2)
 lamp.position.set(0,.38,.13)
 scene.add(sunlight,rim,lamp,new T.HemisphereLight(0xa9dafc,0x915336,.84))
 const metal=new T.MeshStandardMaterial({vertexColors:true,metalness:.82,roughness:.32})
 const grain=slateGrain()
 const slate=new T.MeshStandardMaterial({vertexColors:true,metalness:.28,roughness:.59,map:grain,bumpMap:grain,bumpScale:.022})
 const lit=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false})
 const runes=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false})
 const qi=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false})
 const stone=batch(base)
 function tier(top:number,bottom:number,y:number,height:number,m:T.Material,c:number){
  stone.add(new T.CylinderGeometry(top,bottom,height,8,1,false,step/2).translate(0,y,0),m,c)
 }
 tier(3.87,3.84,-.49,.11,slate,0x1b2b39)
 tier(3.81,3.87,-.41,.056,metal,bronze)
 tier(3.74,3.81,-.37,.032,metal,gilt)
 tier(3.59,3.74,-.282,.154,slate,0x536272)
 tier(3.55,3.61,-.184,.043,metal,edge)
 tier(3.58,3.54,-.125,.078,metal,recess)
 tier(3.61,3.59,-.085,.019,runes,0xd6ffff)
 tier(3.68,3.61,-.048,.058,metal,gilt)
 tier(3.63,3.68,0,.052,slate,0x354555)
 for(const [r,w,c] of [[3.32,.024,gilt],[3.25,.013,edge],[3.02,.074,recess],[2.91,.031,gilt],
  [2.74,.018,gilt],[2.16,.031,bronze],[1.64,.037,gilt],[1.55,.012,edge],[.88,.058,recess],[.83,.023,gilt]]){
  stone.band(metal,c,.039,r,w)
 }
 for(const r of [3.17,2.1,.7])stone.band(runes,0xffffff,.047,r,.02)
 for(let j=0;j<8;j++){
  const a=step*j
  // Riveted corner straps and layered lozenges over dressed slate blocks.
  for(let k=-2;k<=2;k++){
   stone.block(slate,recess,a,k*.47,-.284,3.39,.023,.155,.153)
   stone.block(metal,gilt,a,k*.47+.023,-.284,3.39,.014,.126,.146)
  }
  for(const s of [-1,1]){
   stone.block(metal,gilt,a,s*1.28,-.28,3.404,.14,.214,.156)
   stone.block(metal,bronze,a,s*1.28,-.28,3.49,.084,.084,.03,step)
   const points=[[0,.73],[.37,1.21],[.24,1.89],[0,2.66]].map(([x,z])=>new T.Vector3(x*s,.073,z))
   stone.add(new T.TubeGeometry(new T.CatmullRomCurve3(points),16,.021,5),metal,edge,a)
  }
  stone.block(metal,bronze,a,0,-.28,3.445,.49,.23,.105)
  stone.block(metal,edge,a,0,-.28,3.50,.27,.27,.048,step)
  stone.block(metal,recess,a,0,-.28,3.53,.19,.19,.034,step)
  stone.block(runes,0xffffff,a,0,-.28,3.55,.114,.114,.036,step)
  // Three whole/broken strokes encode the eight distinct trigrams.
  for(let k=0;k<3;k++){
   const r=2.35+k*.117
   if(j&(1<<k)){
    for(const s of [-1,1])stone.block(lit,edge,a,s*.122,.073,r,.18,.026,.054)
   }else stone.block(lit,edge,a,0,.073,r,.424,.026,.054)
  }
 }
 for(let j=0;j<128;j++){
  const major=j%4===0
  stone.block(major?lit:metal,major?0xffedb4:gilt,turn*j/128,0,.115,3.02,.026,.016,major?.132:.082)
 }
 stone.finish()

 function wheel(radius:number,y:number,m:T.Material,n:number){
  const rotor=new T.Group(),inlay=batch(rotor)
  base.add(rotor)
  inlay.band(m,0xffffff,0,radius,.014)
  for(let j=0;j<n;j++){
   const a=j*turn/n
   inlay.band(m,0xffffff,0,radius-.078,.02,a+.11,turn/n*.58)
   inlay.block(m,0xffffff,a,0,0,radius,.096,.096,.089,step)
  }
  inlay.finish()
  rotor.position.y=y
  return rotor
 }
 const amber=new T.MeshBasicMaterial({vertexColors:true,color:0xffde88,toneMapped:false})
 const outer=wheel(2.65,.14,amber,8)
 const middle=wheel(2.33,.235,qi,6)
 const inner=wheel(1.92,.37,amber,5)
 const orbit=wheel(1.17,.106,qi,4)
 const threads=new T.Group(),ribbons=batch(threads)
 base.add(threads)
 for(let i=0;i<3;i++){
  const path=Array.from({length:36},(_,k)=>{
   const u=k/35,a=i*turn/3+u*1.8,r=3.15+.26*Math.sin(Math.PI*u)
   return new T.Vector3(r*Math.cos(a),.16+.77*u,r*Math.sin(a))
  })
  ribbons.add(new T.TubeGeometry(new T.CatmullRomCurve3(path),36,.007,4),i===1?amber:qi,0xffffff)
 }
 ribbons.finish()
 const texture=feather()
 const shadow=new T.MeshBasicMaterial({map:texture,color:0x010815,transparent:true,opacity:.66,depthWrite:false})
 const contact=new T.Mesh(new T.PlaneGeometry(5.8,3.1).rotateX(-Math.PI/2),shadow)
 contact.position.set(0,.114,.16)
 base.add(contact)
 const wash=new T.SpriteMaterial({map:texture,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false})
 const pool=new T.Sprite(wash)
 pool.scale.set(1.62,.352,1)
 pool.position.set(0,.125,.22)
 scene.add(pool)

 // One instanced pass for both hot cores and their wider, low-energy halos.
 const glints=new T.MeshBasicMaterial({map:texture,transparent:true,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false})
 const count=78
 const motes=new T.InstancedMesh(new T.PlaneGeometry(),glints,count*2)
 motes.instanceMatrix.setUsage(T.DynamicDrawUsage)
 motes.frustumCulled=false
 motes.renderOrder=2
 scene.add(motes)
 const mat=new T.Matrix4(),color=new T.Color()
 const hash=(i:number)=>T.MathUtils.euclideanModulo(Math.sin(i*127.1+31.2)*43758.5453,1)
 const seeds=Array.from({length:count},(_,i)=>({
  angle:turn*hash(i),radius:.23+.61*hash(i+103),size:.006+.016*hash(i+204),
  rate:.15+.17*hash(i+303),phase:hash(i+401),height:.34+.79*hash(i+508)
 }))
 function pose(time:number,weapon:number,region:string,flash:number){
  const pulse=.5+.5*Math.sin(time*2.1)
  runes.color.setHex(realms[region]??realms.coast)
  qi.color.setHex(energies[weapon]??energies[0])
  lamp.color.copy(qi.color).lerp(runes.color,.27)
  lamp.intensity=.15+.045*pulse+.32*flash
  wash.color.copy(lamp.color)
  wash.opacity=.18+.074*pulse+.32*flash
  shadow.opacity=.57+.09*pulse
  outer.rotation.y=.15*time
  middle.rotation.y=-.31*time
  middle.position.y=.205+.055*pulse+.21*flash
  inner.rotation.y=.32*time
  orbit.rotation.y=-.48*time
  threads.rotation.y=-.19*time
  const ember=weapon===1
  for(let i=0;i<count;i++){
   const seed=seeds[i],t=(seed.phase+time*seed.rate*(ember?1.83:1))%1
   const a=seed.angle+t*(weapon===2?2.3:.82)
   const r=seed.radius*(ember?1-.46*t:.89+t*.23)
   const x=Math.sin(a)*r,z=Math.cos(a)*r
   const y=.069+seed.height*(ember?t*(2-t):t*t)-z*.19+.15*flash
   const size=seed.size*Math.sin(t*Math.PI)*(1+.75*flash)
   if(i%3===0)color.setHex(ember?0xffd179:0xffdb8d)
   else color.copy(qi.color)
   mat.makeScale(size,size*(ember?3.5:1.53),1).setPosition(x,y,z)
   motes.setMatrixAt(i,mat)
   motes.setColorAt(i,color)
   mat.makeScale(size*5,size*5,1).setPosition(x,y,z)
   motes.setMatrixAt(i+count,mat)
   motes.setColorAt(i+count,color.multiplyScalar(.11))
  }
  motes.instanceMatrix.needsUpdate=true
  if(motes.instanceColor)motes.instanceColor.needsUpdate=true
 }
 pose(0,0,'coast',0)
 function dispose(){
  scene.traverse(object=>{
   if(object instanceof T.Mesh)object.geometry.dispose()
  })
  motes.dispose()
  texture.dispose()
  grain.dispose()
  for(const m of [metal,slate,lit,runes,qi,amber,glints,wash,shadow])m.dispose()
  scene.clear()
 }
 return {scene,pose,dispose}
}
