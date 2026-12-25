import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

const turn=Math.PI*2
const {sin,cos}=Math
const point=(x:number,y:number,z=0)=>new T.Vector3(x,y,z)

// The carved crest sits closer to the camera than the silk lanterns.
// The fluted face and gold edges share a profile, in three relief layers.
function tideCarving(){
 const root=new T.Group()
 const shape=new T.Shape()
 shape.moveTo(-12,-18)
 shape.bezierCurveTo(55,8,44,75,90,63)
 shape.bezierCurveTo(109,59,103,39,92,41)
 shape.bezierCurveTo(83,42,84,52,90,50)
 shape.bezierCurveTo(87,47,94,45,95,51)
 shape.bezierCurveTo(96,61,79,62,74,53)
 shape.bezierCurveTo(55,22,109,-9,155,1)
 shape.bezierCurveTo(116,-13,73,11,70,32)
 shape.bezierCurveTo(68,-19,98,-36,163,-27)
 shape.bezierCurveTo(80,-74,45,-72,-12,-35)
 shape.closePath()
 const strains=[
  [point(-8,-22),point(34,13),point(66,58),point(90,63),point(102,54),point(98,43),point(88,42),point(86,48),point(90,50)],
  [point(67,47),point(67,27),point(81,5),point(104,-5),point(153,1)],
  [point(2,-17),point(41,7),point(67,52),point(84,64)],
  [point(7,-15),point(46,6),point(62,24),point(69,50)],
  [point(22,-15),point(53,4),point(62,14),point(60,5),point(53,2),point(52,6)]
 ]
 const wires=strains.map((path,i)=>new T.TubeGeometry(new T.CatmullRomCurve3(path),64,i===0?1.65:.79,6))
 const filigree=new T.Mesh(mergeGeometries(wires),new T.MeshStandardMaterial({color:0xffba50,metalness:.78,roughness:.3}))
 filigree.position.z=6
 const face=new T.Mesh(new T.ExtrudeGeometry(shape,{depth:4,bevelThickness:1.6,bevelSize:1.4,bevelSegments:3}),
  new T.MeshStandardMaterial({color:0x08283d,roughness:.28,metalness:.76}))
 for(const [x,y,size,angle] of [[-26,34,1.25,.47],[47,-14,1.08,-.15],[-14,-29,1.55,.04]]){
  const crest=new T.Group()
  crest.add(face.clone(),filigree.clone())
  crest.position.set(x,y,root.children.length*13)
  crest.rotation.z=angle
  crest.scale.setScalar(size)
  root.add(crest)
 }
 return root
}

// Silk lanterns hang from a pivot under the eaves. Bake all the metal and
// lacquer into a single batch per fixture, leaving the glowing silk separate.
function lantern(){
 const solid:T.BufferGeometry[]=[]
 const brass=0xefac44,red=0x7b1006,iron=0x300f14
 function join(input:T.BufferGeometry,tint:number){
  const g=input.index?input.toNonIndexed():input
  const rgb=new Float32Array(g.attributes.position.count*3)
  const c=new T.Color(tint)
  for(let i=0;i<rgb.length;i+=3)c.toArray(rgb,i)
  g.setAttribute('color',new T.BufferAttribute(rgb,3))
  solid.push(g)
 }
 function strand(line:T.Vector3[],radius:number,tint:number){
  join(new T.TubeGeometry(new T.CatmullRomCurve3(line),line.length*2,radius,5),tint)
 }
 const ring=(r:number,s:number,y:number,color:number)=>
  join(new T.TorusGeometry(r,s,6,36).rotateX(Math.PI/2).translate(0,y,0),color)
 const vase=(a:number,b:number,y:number,h:number,color:number)=>
  join(new T.CylinderGeometry(a,b,h,16).translate(0,y,0),color)
 vase(.034,.034,-.12,1.6,iron)
 vase(.095,.31,-.87,.25,brass)
 vase(.37,.42,-1.04,.2,red)
 vase(.44,.68,-1.22,.21,iron)
 vase(.66,.38,-2.66,.22,iron)
 vase(.38,.35,-2.84,.22,red)
 vase(.32,.08,-3.01,.15,brass)
 for(const [r,y] of [[.31,-.97],[.42,-1.13],[.69,-1.31],[.68,-2.55],[.42,-2.76],[.36,-2.94]])ring(r,.045,y,brass)
 for(const h of [-1.47,-2.39])ring(.762,.018,h,0xc34911)
 for(let j=0;j<16;j++){
  const a=j*turn/16
  const p=(r:number,y:number,b=0)=>point(r*sin(a+b),y,r*cos(a+b))
  strand([p(.62,-1.28),p(.82,-1.62),p(.85,-1.93),p(.82,-2.24),p(.62,-2.59)],.016,red)
  for(const dy of [1,-1]){
   const y=-1.93+dy*.64
   strand([p(.65,y),p(.76,y-dy*.12,.09),p(.785,y-dy*.15,.20),p(.76,y-dy*.12,.30),p(.65,y,.39)],.024,brass)
  }
  if(j%2===0)join(new T.SphereGeometry(.055,7,5).translate(...p(.6,-2.68).toArray()),brass)
 }
 const base=new T.Group()
 const frame=new T.MeshStandardMaterial({metalness:.59,roughness:.29,vertexColors:true})
 const body=new T.Mesh(mergeGeometries(solid),frame)
 const profile=[.61,.716,.777,.815,.836,.843,.846,.843,.836,.815,.777,.716,.61]
 const geo=new T.LatheGeometry(profile.map((r,i)=>new T.Vector2(r,-2.57+i*1.28/12)),48)
 const v=geo.attributes.position
 const colors=new Float32Array(v.count*3)
 for(let i=0;i<v.count;i++){
  const dy=Math.abs(v.getY(i)+1.93)
  const c=new T.Color(0xfff4a1).lerp(new T.Color(0xff4401),Math.min(1,dy*1.6+Math.abs(v.getX(i))*.27))
  c.toArray(colors,i*3)
 }
 geo.setAttribute('color',new T.BufferAttribute(colors,3))
 const silk=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false})
 base.add(body,new T.Mesh(geo,silk))
 const tassel=new T.Group()
 tassel.position.y=-3
 const strands:T.BufferGeometry[]=[]
 for(let j=0;j<14;j++){
  const a=j*turn/14
  strands.push(new T.CylinderGeometry(.026,.055,1.1+j%3*.06,5).translate(.135,0,0).rotateZ(.09).translate(0,-.84,0).rotateY(a))
 }
 tassel.add(new T.Mesh(mergeGeometries(strands),new T.MeshStandardMaterial({color:0xe4200b,roughness:.5})),
  new T.Mesh(new T.SphereGeometry(.17,16,8).translate(0,-.23,0),new T.MeshStandardMaterial({color:brass,metalness:.5,roughness:.3})))
 base.add(tassel)
 return {base,tassel,silk}
}
function leafGeometry(){
 const blade=new T.Shape()
 blade.moveTo(0,-.75)
 for(const s of [-1,1]){
  const line=[[0,-.75],[.05,-.26],[.53,-.2],[.34,-.06],[.86,.34],[.38,.23],[.6,.8],[.17,.48],[0,1.2]]
  for(const [x,y] of s===-1?line:line.reverse())blade.lineTo(s*x,y)
 }
 const g=new T.ShapeGeometry(blade)
 const pos=g.getAttribute('position')
 for(let i=0;i<pos.count;i++)pos.setZ(i,Math.abs(pos.getX(i))*.37+pos.getY(i)**2*.11)
 g.computeVertexNormals()
 return g
}
function glimmer(){
 const map=document.createElement('canvas')
 map.width=map.height=128
 const ctx=map.getContext('2d')!,g=ctx.createRadialGradient(64,64,0,64,64,64)
 g.addColorStop(0,'white');g.addColorStop(.14,'#fffcd4bf');g.addColorStop(.48,'#ff991932');g.addColorStop(1,'#ff751000')
 ctx.fillStyle=g;ctx.fillRect(0,0,128,128)
 const texture=new T.CanvasTexture(map)
 texture.colorSpace=T.SRGBColorSpace
 return texture
}

export function gateScene(environment:T.Texture){
 const scene=new T.Scene()
 const camera=new T.OrthographicCamera(0,1,1,0,1,3000)
 camera.position.z=1200
 scene.environment=environment;scene.environmentIntensity=.76
 const sun=new T.DirectionalLight(0xffcf77,3.6)
 sun.position.set(4,5,2)
 scene.add(sun,new T.HemisphereLight(0xffedc0,0xff783e,1.3))
 const map=new T.TextureLoader().load(import.meta.env.BASE_URL+'gate.webp')
 map.colorSpace=T.SRGBColorSpace
 const backdrop=new T.Mesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({map,toneMapped:false}))
 scene.add(backdrop)
 const glow=glimmer()
 const light=()=>new T.SpriteMaterial({map:glow,transparent:true,depthWrite:false,toneMapped:false,blending:T.AdditiveBlending})
 const lamp=lantern(),aura=new T.Sprite(light())
 aura.position.set(0,-1.93,.91);aura.scale.set(4.3,4.3,1);aura.material.opacity=.55
 lamp.base.add(aura)
 const lanterns=[lamp.base,lamp.base.clone()],tide=tideCarving()
 scene.add(...lanterns,tide)
 const leaves=new T.InstancedMesh(leafGeometry(),new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.47,emissive:0x661508,emissiveIntensity:.44}),23)
 const spark=new T.InstancedMesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({map:glow,toneMapped:false,transparent:true,depthWrite:false,blending:T.AdditiveBlending}),65)
 leaves.frustumCulled=spark.frustumCulled=false
 scene.add(leaves,spark)
 const mover=new T.Object3D()
 const color=new T.Color()
 for(let j=0;j<leaves.count;j++)leaves.setColorAt(j,color.setHex([0xbe1605,0xff4409,0xff821b,0xe63900][j%4]))
 const pointer=new T.Vector2(),offset=new T.Vector2()
 const aim=(e:PointerEvent)=>{
  if(e.pointerType==='mouse')pointer.set(e.clientX/innerWidth-.5,.5-e.clientY/innerHeight)
 }
 window.addEventListener('pointermove',aim)
 return {
  render(renderer:T.WebGLRenderer,t:number,quiet:boolean){
   const w=innerWidth,h=innerHeight
   const narrow=w/h<1.07
   const height=Math.max(narrow?h*.71:h,w*941/1672)
   const width=height*1672/941
   const left=(w-width)*(narrow?.796:.735)
   camera.right=w;camera.top=h;camera.updateProjectionMatrix()
   backdrop.position.set(left+width/2,h-height/2+(height>h?(height-h)*.27:0),-520)
   backdrop.scale.set(width,height,1)
   if(quiet)offset.set(0,0)
   else offset.lerp(pointer,.08)
   tide.visible=!narrow
   const unit=Math.min(w/1430,h/780)
   tide.position.set((-26+offset.x*9)*unit,(-16+offset.y*8)*unit,380)
   tide.scale.setScalar(unit)
   tide.rotation.y=offset.x*.29+.045*sin(.67*t)
   for(const [i,l] of lanterns.entries()){
    const k=(i?.018:.03)*height*(h<500?.72:1)
    const x=left+(i?.348:.288)*width
    const y=(i?.084:.113)*height-Math.max(0,height-h)*.27
    l.visible=!narrow&&x>k&&y>-.06*height
    l.position.set(x+offset.x*k*.56,h-y+offset.y*k*.25,120-i*35)
    l.scale.setScalar(k)
    l.rotation.set(.07,.1+.23*sin(t*.6),.12*sin(t*1.5+i)+.028)
    l.children[2].rotation.z=.19*sin(t*1.5+i-.78)
   }
   lamp.silk.color.setScalar(.94+.043*sin(t*6))
   for(let i=0;i<leaves.count;i++){
    const phase=i*23.71
    const z=(i*17%23)/23
    const travel=(i*.382+t*(.032+.046*z))%1
    const x=(i*.719+t*.024+.048*sin(t*1.34+phase))%1
    mover.position.set((1.1*x-.05)*w+offset.x*75*z,(1.1-1.2*travel)*h+offset.y*36*z,180+z*230)
    mover.rotation.set(t*1.5+phase,sin(t+phase)*1.1,t*1.16+phase)
    mover.scale.setScalar((.004+.015*z*z)*height)
    mover.updateMatrix();leaves.setMatrixAt(i,mover.matrix)
   }
   leaves.instanceMatrix.needsUpdate=true
   for(let i=0;i<spark.count;i++){
    const a=i*.456
    const wave=.5+.5*sin(t*2.1+i*1.56)
    const sea=i<27
    const x=sea?left+width*(.49+.40*(a%1)):w*((a+t*.006)%1)
    const y=sea?h-height*(.48+.17*((i*.313)%1)):h*((i*.353+t*.027)%1)
    mover.position.set(x,y,sea?-320:15)
    mover.rotation.set(0,0,0)
    const r=height*(.003+.009*wave)
    mover.scale.set(sea?2.5*r:r,sea?r*.38:r,1)
    mover.updateMatrix();spark.setMatrixAt(i,mover.matrix)
    spark.setColorAt(i,color.setHex(sea?0xffedcb:0xffb42e).multiplyScalar(wave))
   }
   spark.instanceMatrix.needsUpdate=true;spark.instanceColor!.needsUpdate=true
   renderer.render(scene,camera)
  },
  dispose(){
   window.removeEventListener('pointermove',aim)
   scene.traverse(m=>{if(m instanceof T.Mesh||m instanceof T.Sprite){m.geometry.dispose();m.material.dispose()}})
   map.dispose();glow.dispose();spark.dispose();leaves.dispose()
  }
 }
}
