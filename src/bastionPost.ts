import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import type {Formation} from './command'

// Bake trim, stone courses and the lotus petals together. No canvas or per-part materials.
export function relief(){
 const pieces:T.BufferGeometry[]=[]
 function put(g:T.BufferGeometry,tint:number,y:number,angle=0,r=0,tilt=0){
  const geo=g.index?g.toNonIndexed():g
  geo.deleteAttribute('uv')
  geo.rotateX(tilt).translate(0,y,r).rotateY(angle)
  const c=new T.Color(tint),colors=new Float32Array(geo.attributes.position.count*3)
  for(let i=0;i<colors.length;i+=3)c.toArray(colors,i)
  geo.setAttribute('color',new T.BufferAttribute(colors,3))
  pieces.push(geo)
  if(geo!==g)g.dispose()
 }
 function drum(radius:number,h:number,y:number,color:number,top=radius,n=8){
  put(new T.CylinderGeometry(top,radius,h,n,1,false,Math.PI/n),color,y)
 }
 function finish(metal=.3){
  const geometry=mergeGeometries(pieces)
  for(const p of pieces)p.dispose()
  pieces.length=0
  const mesh=new T.Mesh(geometry,new T.MeshStandardMaterial({vertexColors:true,metalness:metal,roughness:.49}))
  mesh.receiveShadow=mesh.castShadow=true
  return mesh
 }
 return {put,drum,finish}
}

// Two staggered belts cut facets into the long crystal, including the crown.
function cutCrystal(){
 const pos:number[]=[],rgb:number[]=[]
 const point=(i:number,top:boolean)=>{
  const a=(i+(top?.5:0))*Math.PI*.25,r=top?.9:1
  return [Math.cos(a)*r,top?.24:-.29,Math.sin(a)*r]
 }
 const face=(a:number[],b:number[],c:number[],light:number)=>{
  pos.push(...a,...b,...c)
  for(let k=0;k<3;k++)rgb.push(light,light,light)
 }
 for(let j=0;j<8;j++){
  const a=point(j,false),b=point(j+1,false),c=point(j,true),d=point(j+1,true)
  face([0,1,0],d,c,j%2?.68:.14)
  face([0,-1,0],a,b,j%2?.29:.08)
  face(a,c,b,j%2?.13:.33)
  face(b,c,d,j%2?.34:.87)
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 geo.computeVertexNormals()
 return geo
}

export function crystalShrine(){
 const root=new T.Group(),kit=relief()
 const bronze=0x985012,gold=0xffc459
 kit.drum(1.4,.13,.065,0x514752,1.3,16)
 kit.drum(1.32,.065,.16,gold,1.3,16)
 kit.drum(1.25,.24,.3,0x203543,1.11,16)
 kit.drum(1.13,.09,.45,bronze,1.29,16)
 kit.drum(1.3,.046,.51,gold,1.3,16)
 kit.drum(.93,.13,.59,0x156e77,.86,16)
 for(let i=0;i<16;i++){
  const a=i*Math.PI/8
  kit.put(new T.BoxGeometry(.06,.22,.11),bronze,.292,a,1.16,-.47)
  kit.put(new T.OctahedronGeometry(.055),gold,.3,a,1.215)
  for(const j of [0,1]){
   const petal=new T.SphereGeometry(1,8,7)
   const pos=petal.attributes.position
   for(let k=0;k<pos.count;k++){
    const h=pos.getY(k)
    pos.setXYZ(k,pos.getX(k)*.192*(1-h*.57),h*.356,pos.getZ(k)*.061+h*h*.07)
   }
   petal.computeVertexNormals()
   kit.put(petal,j?0xffda8f:0xd98216,j?.85:.77,a+j*Math.PI/16,j?.57:.775,j?.45:1.04)
  }
  if(i%4===2){
   kit.put(new T.CylinderGeometry(.028,.104,.73,6),bronze,.825,a,1.08,.17)
   kit.put(new T.OctahedronGeometry(1).scale(.095,.24,.095),gold,1.22,a,1.13)
  }
 }
 const base=kit.finish(.53)
 const gem=new T.Mesh(cutCrystal(),new T.MeshStandardMaterial({vertexColors:true,metalness:.38,roughness:.12,emissiveIntensity:.095}))
 gem.scale.set(.51,1,.51)
 const wire=new T.LineSegments(new T.EdgesGeometry(gem.geometry),new T.LineBasicMaterial({color:0xc0fff8,toneMapped:false,transparent:true,opacity:.63}))
 gem.add(wire)
 const dome=new T.Mesh(new T.SphereGeometry(1.53,36,20,0,Math.PI*2,0,Math.PI*.5),new T.ShaderMaterial({
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{tint:{value:new T.Color()}},
  vertexShader:`varying float f;void main(){
   vec4 p=modelViewMatrix*vec4(position,1.);
   f=1.-max(0.,dot(normalize(-p.xyz),normalize(normalMatrix*normal)));
   gl_Position=projectionMatrix*p;
  }`,
  fragmentShader:`varying float f;uniform vec3 tint;void main(){gl_FragColor=vec4(tint,.037+.58*f*f*f);}`
 }))
 dome.position.y=.24;dome.scale.y=1.77
 const ringKit=relief()
 for(let i=0;i<32;i++){
  const a=i*Math.PI/16
  ringKit.put(new T.BoxGeometry(.19,.025,.045),0xffffff,0,a,1.486)
  if(i%2===0)ringKit.put(new T.OctahedronGeometry(1).scale(.04,.107,.04),0xffffff,0,a,1.49)
 }
 const halo=ringKit.finish()
 halo.material.emissiveIntensity=1.25
 halo.castShadow=false
 const crowns=[1,2].map(i=>{
  const crest=new T.Mesh(new T.TorusGeometry(.68+i*.13,.023,6,32),new T.MeshStandardMaterial({color:0xfab558,metalness:.6,roughness:.22}))
  crest.position.y=1.84
  root.add(crest)
  return crest
 })
 root.add(base,gem,dome,halo)
 return {root,
  update(art:Formation,level:number,t:number,quiet:boolean){
   const clock=quiet?0:t
   const hue=art==='ward'?0x26ffe2:art==='lotus'?0xff64ac:0x6c96ff
   gem.material.color.setHex(hue)
   gem.material.emissive.setHex(hue)
   gem.rotation.y=clock*.7
   gem.scale.y=.72+.11*level
   gem.position.y=1.73+.084*level+Math.sin(clock*2)*.08
   dome.material.uniforms.tint.value.setHex(hue)
   dome.scale.y=1.59+.131*level
   halo.material.emissive.setHex(hue)
   halo.rotation.y=-clock*.18
   halo.position.y=.16+.09*level
   crowns.forEach((crest,i)=>{
    crest.visible=level>=i+2
    crest.rotation.set(1.08+i*.86,0,clock*.3+i,'ZXY')
   })
  },
  dispose(){
   root.removeFromParent()
   for(const mesh of [base,gem,wire,dome,halo,...crowns]){mesh.geometry.dispose();mesh.material.dispose()}
  }
 }
}
