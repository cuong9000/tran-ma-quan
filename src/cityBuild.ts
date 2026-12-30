import * as T from 'three'
import {cityHall} from './cityHalls'
import {cityTower} from './cityTowers'
import {plots} from './cityCourt'
import type {Branch} from './training'
export type Plot=Exclude<Branch,'walls'>

export function building(key:Plot,rank:number,granite:T.Texture,preview=false){
 const model=key==='mana'||key==='haste'?cityTower(key,rank):cityHall(key,rank)
 model.root.position.set(...plots[key])
 const rear=key==='mana'||key==='haste'
 const rise={value:20},floor={value:-1},finish=new Set<T.Material>()
 const delayed:T.Object3D[]=[],shadows:T.Mesh[]=[]
 model.root.traverse(node=>{
  if(node instanceof T.Sprite||node instanceof T.InstancedMesh)delayed.push(node)
  if(!(node instanceof T.Mesh))return
  if(node.castShadow)shadows.push(node)
  if(preview)node.castShadow=false
  if(node instanceof T.InstancedMesh)return
  const body=node.material
  if(finish.has(body)||!(body instanceof T.MeshStandardMaterial||body instanceof T.MeshBasicMaterial))return
  finish.add(body)
  const lit=body instanceof T.MeshBasicMaterial
  if(preview){
   // Show the finished silhouette and working mechanism over the existing site.
   // Depth writes keep the rear roof and interior faces from washing out the front.
   body.transparent=true
   body.opacity=lit?.82:.49
   body.forceSinglePass=true
   body.onBeforeCompile=shader=>{
    shader.vertexShader='varying float altitude;\n'+shader.vertexShader.replace('#include <begin_vertex>',
     '#include <begin_vertex>\n altitude=(modelMatrix*vec4(position,1.)).y;')
    shader.fragmentShader='varying float altitude;\n'+shader.fragmentShader.replace('#include <color_fragment>',
     '#include <color_fragment>\n if(altitude<.28)discard;')
   }
   return
  }
  // A moving horizontal cut exposes real geometry in height order. The
  // installed foundation stays visible while the eaves are being assembled.
  body.onBeforeCompile=shader=>{
   shader.uniforms.weathering={value:granite}
   shader.uniforms.buildHeight=rise
   shader.uniforms.removeBelow=floor
   shader.vertexShader='varying vec3 cityPos;\n'+shader.vertexShader.replace('#include <begin_vertex>',
    '#include <begin_vertex>\n cityPos=(modelMatrix*vec4(position,1.)).xyz;')
   shader.fragmentShader='uniform sampler2D weathering;uniform float buildHeight,removeBelow;varying vec3 cityPos;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    if(cityPos.y>buildHeight||cityPos.y<removeBelow)discard;
    ${lit?'':`
    vec2 grain=vec2(cityPos.x+.63*cityPos.z,cityPos.y-.84*cityPos.z);
    float patina=clamp(texture2D(weathering,grain*.62).g*.8+texture2D(weathering,grain*vec2(2.4,.37)).r*.52,.13,1.);
    diffuseColor.rgb*=.53+patina*.76;`}
   `).replace('#include <opaque_fragment>',`
    outgoingLight+=vec3(1.54,.672,.089)*(1.-smoothstep(.0,.18,buildHeight-cityPos.y));
    #include <opaque_fragment>`)
  }
 })
 const height=(rear?[0,3.69,5.59,7.52]:[0,3.25,4.12,4.57])[rank]
 return {...model,rank,
  // Keep the previous storeys intact above the moving joining seam.
  replaceBelow(y:number){
   floor.value=y
   for(const effect of delayed)effect.visible=false
   for(const mesh of shadows)mesh.castShadow=false
  },
  reveal(phase:number){
  const assembling=phase>=0&&phase<.61
  rise.value=assembling?(rear?.512:.28)+height*T.MathUtils.smoothstep(phase,0,.61):20
  for(const light of delayed)light.visible=!assembling||phase>.34
  for(const mesh of shadows)mesh.castShadow=!preview&&!assembling
  return rise.value
 }}
}

// Build a world-space outline once when the player changes selection.
// Only structural meshes participate. All source geometry remains untouched.
export function cityOutline(nodes:T.Object3D[]){
 const vertices:number[]=[]
 const p=new T.Vector3()
 for(const model of nodes){
  model.updateWorldMatrix(true,true)
  model.traverse(o=>{
   if(!(o instanceof T.Mesh)||o instanceof T.InstancedMesh||o.material instanceof T.ShaderMaterial||o.material instanceof T.MeshBasicMaterial)return
   const edges=new T.EdgesGeometry(o.geometry,54)
   const v=edges.attributes.position
   for(let i=0;i<v.count;i+=2){
    p.fromBufferAttribute(v,i).applyMatrix4(o.matrixWorld)
    const x=p.x,y=p.y,z=p.z
    p.fromBufferAttribute(v,i+1).applyMatrix4(o.matrixWorld)
    const length=(x-p.x)**2+(y-p.y)**2+(z-p.z)**2
    if(length>.033&&(y>.31||p.y>.31||p.z>12))vertices.push(x,y,z,p.x,p.y,p.z)
   }
   edges.dispose()
  })
 }
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 const material=new T.LineBasicMaterial({color:0xffcb62,transparent:true,depthWrite:false,toneMapped:false})
 const root=new T.LineSegments(geometry,material)
 root.name='Next tier outline'
 root.renderOrder=3
 return {root,pose(demo:number,quiet:boolean){
  material.opacity=quiet?.32:.235+.132*Math.sin(Math.max(0,demo)*Math.PI)
 },dispose(){root.removeFromParent();geometry.dispose();material.dispose()}}
}
