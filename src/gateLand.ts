import * as T from 'three'

const {sin,cos,PI}=Math
const up=new T.Vector3(0,1,0)
export function dice(seed:number){
 return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
}

// Bake the stonework, beams, and cast trim into batches rather than thousands of scene nodes.
export class GateBatch{
 private positions:number[]=[]
 private normals:number[]=[]
 private colours:number[]=[]
 private uvs:number[]=[]
 private normal=new T.Matrix3()
 private matrix=new T.Matrix4()
 private vector=new T.Vector3()
 private tint=new T.Color()
 private orientation=new T.Quaternion()
 private dims=new T.Vector3()
 private cube=new T.BoxGeometry()
 private rod=new T.CylinderGeometry(1,1,1,7)
 private ball=new T.IcosahedronGeometry(1)
 put(shape:T.BufferGeometry,c:number,x:number,y:number,z:number,w:number,h:number,d:number,rotation?:T.Quaternion,value=1){
  const {position,normal,uv}=shape.attributes
  this.matrix.compose(this.vector.set(x,y,z),rotation??this.orientation.identity(),this.dims.set(w,h,d))
  this.normal.getNormalMatrix(this.matrix)
  this.tint.setHex(c).multiplyScalar(value)
  for(let i=0,n=shape.index?.count??position.count;i<n;i++){
   const j=shape.index?shape.index.getX(i):i,v=this.vector
   if(shape instanceof T.PlaneGeometry)this.uvs.push(uv.getX(j),uv.getY(j))
   v.fromBufferAttribute(position,j).applyMatrix4(this.matrix)
   this.positions.push(v.x,v.y,v.z)
   v.fromBufferAttribute(normal,j).applyNormalMatrix(this.normal)
   this.normals.push(v.x,v.y,v.z)
   this.colours.push(this.tint.r,this.tint.g,this.tint.b)
  }
 }
 block(c:number,x:number,y:number,z:number,w:number,h:number,d:number,yaw=0,value=1){
  this.put(this.cube,c,x,y,z,w,h,d,this.orientation.setFromAxisAngle(up,yaw),value)
 }
 post(c:number,x:number,y:number,z:number,r:number,h:number){
  this.put(this.rod,c,x,y,z,r,h,r)
 }
 orb(c:number,x:number,y:number,z:number,r:number){
  this.put(this.ball,c,x,y,z,r,r,r)
 }
 span(c:number,a:T.Vector3,b:T.Vector3,w:number,d=w,round=false){
  const mid=a.clone().lerp(b,.5)
  this.orientation.setFromUnitVectors(up,b.clone().sub(a).normalize())
  this.put(round?this.rod:this.cube,c,mid.x,mid.y,mid.z,w,a.distanceTo(b),d,this.orientation)
 }
 mesh(mat:T.Material=new T.MeshStandardMaterial({vertexColors:true,roughness:.85})){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(this.positions,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(this.normals,3))
  g.setAttribute('color',new T.Float32BufferAttribute(this.colours,3))
  if(this.uvs.length===2*this.positions.length/3)g.setAttribute('uv',new T.Float32BufferAttribute(this.uvs,2))
  return new T.Mesh(g,mat)
 }
}

function pineSpray(){
 const c=document.createElement('canvas')
 c.width=256;c.height=192
 const ctx=c.getContext('2d')!,random=dice(88)
 // Branch fans are drawn once into an alpha cutout, then scattered through the canopies.
 for(let i=0;i<92;i++){
  const a=i*2.4,r=105*Math.sqrt(random()),x=128+cos(a)*r,y=94+sin(a)*r*.5+22*(r/105)**2
  const green=100+Math.floor(random()*100-y*.39)
  ctx.strokeStyle='rgb('+green*.68+','+green+','+green*.75+')'
  ctx.beginPath();ctx.moveTo(128,120);ctx.lineTo(x,y);ctx.stroke()
  for(let j=0;j<34;j++){
   const u=x+(random()-.5)*35,v=y-random()*24
   ctx.beginPath();ctx.moveTo(x,y)
   ctx.lineTo(u,v);ctx.lineTo(u+1,v+6);ctx.lineTo(x+2,y)
   ctx.fillStyle=ctx.strokeStyle;ctx.fill()
  }
 }
 const tex=new T.CanvasTexture(c)
 tex.colorSpace=T.SRGBColorSpace
 return tex
}

// Project a shared colour and relief map along each stone face's dominant axis.
export function weatherStone(mesh:T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>,granite:T.Texture,tile:number){
 const {position,normal,color}=mesh.geometry.attributes
 const uv=new Float32Array(position.count*2)
 for(let i=0;i<position.count;i++){
  const x=position.getX(i),y=position.getY(i),z=position.getZ(i)
  const a=Math.abs(normal.getX(i)),b=Math.abs(normal.getY(i)),c=Math.abs(normal.getZ(i))
  uv[i*2]=(a>b&&a>c?z:x)/tile
  uv[i*2+1]=(b>a&&b>c?z:y)/tile
  const lift=1.86
  color.setXYZ(i,lift*color.getX(i),lift*color.getY(i),lift*color.getZ(i))
 }
 mesh.geometry.setAttribute('uv',new T.BufferAttribute(uv,2))
 mesh.material.map=mesh.material.bumpMap=granite
 mesh.material.bumpScale=.10
 mesh.material.roughness=.74
}

export function gateLand(granite:T.Texture){
 const group=new T.Group(),rng=dice(719)
 const cliff=new GateBatch(),wood=new GateBatch(),tree=new GateBatch()
 const rock=new T.IcosahedronGeometry(1,1)
 const shape=rock.attributes.position
 for(let i=0;i<shape.count;i++){
  const x=shape.getX(i),y=shape.getY(i),z=shape.getZ(i)
  const k=1+.12*sin(8*x+2*z+5*y)+.07*cos(15*z+7*y)
  shape.setXYZ(i,x*k+y*.2,Math.sign(y)*Math.pow(Math.abs(y),.56)*k,z*k)
 }
 rock.computeVertexNormals()
 const spray=new T.PlaneGeometry(1,1)
 const turn=new T.Quaternion(),rot=new T.Euler()
 const p=(x:number,y:number,z:number)=>new T.Vector3(x,y,z)
 function pine(x:number,y:number,z:number,h:number){
  const tilt=rng()-.5,base=p(x,y-.25,z),top=p(x+tilt*h*.45,y+h*.96,z)
  const leaf=sin(x*1.6+z*2.5)>.84?0xff923a:cos(x-z)>.1?0xa4c165:0x5c9f78
  wood.span(0x35271b,base,top,h*.021,h*.021,true)
  for(let i=0;i<6;i++){
   const k=i/6,w=h*(.44-k*.33)
   const centre=base.clone().lerp(top,.36+k*.71)
   const a=i*2.4+x
   const end=centre.clone().add(p(w*cos(a),w*.27,w*sin(a)))
   if(i<4)wood.span(0x352c25,centre,end,h*.018)
   for(let j=0;j<3;j++){
    turn.setFromEuler(rot.set(-rng()*.53-.23,j*1.12,rng()*.42-.21,'YXZ'))
    tree.put(spray,leaf,end.x,end.y,end.z,w*3.02,w*2.45,w*2,turn,1.1+k*2.71)
   }
  }
 }
 const slate=[0x56626a,0x616269,0x364554,0x716457,0x656668]
 function crag(x:number,z:number,h:number,w:number,deep:number,forest:boolean){
  const q=turn.setFromEuler(rot.set(.15*rng(),.23+1.9*rng(),.18*rng()-.09))
  const r=slate[Math.floor(rng()*slate.length)]
  cliff.put(rock,r,x,.28*h-.18,z,w,h*.731,deep,q,.66)
  if(forest){
   pine(x,h-.5,z,(1.23+2.09*rng())*Math.min(2.1,h/5+.21))
  }
 }
 cliff.block(0x424d59,15,2.8,-36,25,6.4,15)
 for(let i=0;i<72;i++){
  const a=i/72*2*PI,x=cos(a),z=sin(a)
  const d=1/Math.max(Math.abs(x),Math.abs(z))
  const edge=Math.abs(x*d)<.22&&z>0
  crag(15+x*d*12.35,-36+z*d*7.3,4.2+rng()*1.88,1.8+rng()*1.5,1.8+rng(),!edge&&rng()<.51)
  if(!edge)crag(15+x*d*(14+rng()*2),-36+z*d*(9+rng()*2),.4+2.6*rng(),1.7,2.1,rng()<.36)
 }
 // Side ridges recede past the island, opening a channel toward the sunrise.
 for(const [x,z,h,r] of [[-32,-40,24,12],[-22,-49,11,9],[-26,-25,11,9],[53,-65,23,13],[52,-36,12,10],[36,-20,9,8],[30,-8,8,7],[-16,-5,8,6]]){
  for(let i=0;i<19;i++){
   const a=i*2.4,k=Math.sqrt(i/19)
   crag(x+cos(a)*r*k,z+sin(a)*r*k,h*(1-.82*k)*(.58+rng()*.52),r*(.19+rng()*.24),r*.35,rng()<.74)
  }
 }
 const wall=cliff.mesh()
 // World-space stone grain follows the full cliff rather than individual triangle UVs.
 weatherStone(wall as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>,granite,4)
 const stone=wall.material as T.MeshStandardMaterial
 stone.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 crag;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n crag=position;')
  s.fragmentShader=`varying vec3 crag;
   float hashRock(vec2 p){vec3 p3=fract(p.xyx*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
   float stoneNoise(vec2 p){
    vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(hashRock(i),hashRock(i+vec2(1.,0.)),f.x),mix(hashRock(i+vec2(0.,1.)),hashRock(i+1.),f.x),f.y);
   }\n`+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec2 rockUV=vec2(crag.x+crag.z*.81-crag.y*.17,crag.y+crag.z*.17);
   float strata=stoneNoise(rockUV*vec2(1.,3.))*.55+stoneNoise(rockUV*vec2(15.,5.))*.5+stoneNoise(rockUV*26.)*.48;
   diffuseColor.rgb*=mix(.38,1.,smoothstep(.0,1.1,crag.y))*(.24+strata);
   diffuseColor.rgb+=.13*(1.-smoothstep(.0,.18,abs(crag.y-.15)));
   `)
 }
 const crowns=tree.mesh(new T.MeshLambertMaterial({map:pineSpray(),side:T.DoubleSide,vertexColors:true,alphaTest:.27}))
 const trunks=wood.mesh()
 trunks.layers.set(1)
 group.add(wall,trunks,crowns)
 return group
}
