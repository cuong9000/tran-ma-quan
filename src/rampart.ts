import type * as T from 'three'
import type {Campaign} from './campaigns'

// Foundations are on the transverse walls beside the gate. Even on wide
// screens the roofs stay outside the forward view, without a yaw toggle.
// The fixed sentry position is also the center of the original lookout.
export const ramparts:Record<Campaign,{x:number,y:number,z:number,angle:number,stone:number,cap:number}>={
 coast:{x:21.6,y:13.8,z:-2.48,angle:1.42,stone:0x536071,cap:0x929eab},
 mountain:{x:15.9,y:4.28,z:-3.12,angle:1.28,stone:0x645d5c,cap:0xa19787},
 grove:{x:16.25,y:4.18,z:-3.10,angle:1.28,stone:0x425a55,cap:0x7c9380},
 heaven:{x:17.6,y:4.48,z:-2.7,angle:1.34,stone:0x789aa3,cap:0xc7ddd5},
 abyss:{x:16.2,y:4.22,z:-3.10,angle:1.28,stone:0x433848,cap:0x796169}
}

// The two views share pad order, spacing, stone plinth and building size.
// A straight wing viewed lengthwise from the FPS gate would hide the far
// building. Turn the entire wing towards the courtyard in the combat view.
export const padCenters=[-16,-8,8,16] as const
export const padRise=.41,buildingScale=1.08
export const padSpacing=padCenters[1]-padCenters[0]
export const wingTurn=Math.atan2(.6,-.8)
export const wingScale=(zone:Campaign)=>zone==='coast'?1:.84
// Offset the whole wing behind the firing line to preserve a clear reticle
// even on an ultrawide display. Its outer pad trails the inner pad in Z.
export const wingBack=5.28
export function rampartPosition(zone:Campaign,index:number){
 const {x,y}=ramparts[zone],side=index<2?-1:1
 const depth=(padCenters[3]-Math.abs(padCenters[index]))*wingScale(zone)
 return {x:side*(x-depth*Math.sin(wingTurn)),y,z:wingBack*wingScale(zone)+depth*Math.cos(wingTurn)}
}

// Only clear fragments between an aimed target and the camera. Dithering
// keeps depth testing for the remaining tiles, armour and battlements.
export function sightWindow(group:T.Object3D,sight?:T.Vector3){
 if(!sight)return
 const visited=new Set<T.Material>()
 function mask(material:T.Material){
  if(visited.has(material))return
  visited.add(material)
  material.customProgramCacheKey=()=> 'rampart-sight'
  material.onBeforeCompile=shader=>{
   shader.uniforms.uSight={value:sight}
   shader.fragmentShader='uniform vec3 uSight;\n'+shader.fragmentShader.replace(/void main\s*\(\s*\)\s*\{/, `$&
    if(uSight.z*gl_FragCoord.w>1.){
     vec2 offset=(gl_FragCoord.xy-.5*uSight.xy)/max(uSight.y,1.);
     float visibility=smoothstep(.044,.125,length(offset));
     if(visibility<1. && visibility<=fract(52.982*fract(dot(floor(gl_FragCoord.xy),vec2(.06711,.00584)))))discard;
    }`)
  }
 }
 group.traverse(o=>{
  const mesh=o as T.Mesh
  if(!mesh.isMesh)return
  if(Array.isArray(mesh.material))mesh.material.forEach(mask)
  else mask(mesh.material)
 })
}
